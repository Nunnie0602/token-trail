"""Breeze 2 3B as a plain language model.

The published checkpoint is a vision model that asks for remote code. Only its
language half is needed, and that half is a standard Llama, so the weights are
loaded straight into transformers' own class and no downloaded code ever runs.
"""

import json
from pathlib import Path

import torch
from accelerate import init_empty_weights
from accelerate.utils import set_module_tensor_to_device
from safetensors import safe_open
from transformers import AutoTokenizer, DynamicCache, LlamaConfig, LlamaForCausalLM

REPO = "MediaTek-Research/Llama-Breeze2-3B-Instruct"
REVISION = "4676939e7acd0ba1546413ed590d259b730238ff"
MODEL_DIR = Path(__file__).parent / ".cache" / "breeze2-3b"

PREFIX = "language_model."
EMBEDDING = "model.embed_tokens.weight"


class Breeze:
    def __init__(self, model_dir: Path = MODEL_DIR):
        self.tokenizer = AutoTokenizer.from_pretrained(model_dir)
        self.model = _load_language_model(model_dir)
        self.cache = DynamicCache()
        self.cached: list[int] = []

    def encode(self, text: str) -> list[int]:
        return self.tokenizer.encode(text, add_special_tokens=False)

    def decode(self, ids: list[int]) -> str:
        return self.tokenizer.decode(ids, skip_special_tokens=True)

    def _hidden(
        self, ids: list[int], positions: list[int] | None = None, sees: torch.Tensor | None = None
    ) -> torch.Tensor:
        """Runs one row of tokens on top of the cache. `sees` limits what each token attends to."""
        # The embedding table stays in main memory: it saves 0.8 GB on an 8 GB card.
        embeds = self.model.model.embed_tokens(torch.tensor([ids])).to("cuda")
        output = self.model.model(
            inputs_embeds=embeds,
            position_ids=None if positions is None else torch.tensor([positions], device="cuda"),
            attention_mask=None if sees is None else sees[None, None].to("cuda"),
            past_key_values=self.cache,
            use_cache=True,
        )
        return output.last_hidden_state[0]

    def _log_softmax(self, hidden: torch.Tensor) -> torch.Tensor:
        return self.model.lm_head(hidden).float().log_softmax(-1)

    def _read(self, prompt: str) -> torch.Tensor:
        """Puts the prompt in the cache and returns the log probabilities of the next token.

        Prompts share a long beginning, so only the part that changed is computed.
        """
        ids = self.encode(prompt)
        same = 0
        while same < min(len(ids) - 1, len(self.cached)) and ids[same] == self.cached[same]:
            same += 1
        self.cache.crop(same)
        hidden = self._hidden(ids[same:])
        self.cached = ids
        return self._log_softmax(hidden[-1:])[0]

    @torch.inference_mode()
    def log_probs(self, prompt: str, continuations: list[str]) -> list[float]:
        """The log probability of each whole continuation right after the prompt.

        All continuations lie in one row. The mask keeps them from seeing each other,
        which needs far less memory than one copy of the prompt for each of them.
        """
        first = self._read(prompt)
        start = len(self.cached)
        tails = [self.encode(text) for text in continuations]
        # The last token of a tail predicts nothing that is needed.
        owner = [row for row, tail in enumerate(tails) for _ in tail[:-1]]
        totals = [first[tail[0]].item() for tail in tails]
        if owner:
            ids = [token for tail in tails for token in tail[:-1]]
            targets = [token for tail in tails for token in tail[1:]]
            offsets = [step for tail in tails for step in range(len(tail) - 1)]
            owners = torch.tensor(owner)
            own = (owners[:, None] == owners[None, :]).tril()
            sees = torch.cat([torch.ones(len(ids), start, dtype=torch.bool), own], dim=1)
            hidden = self._hidden(ids, [start + step for step in offsets], sees)
            self.cache.crop(start)
            scores = self._log_softmax(hidden)
            chosen = scores.gather(1, torch.tensor(targets, device="cuda")[:, None])[:, 0]
            for row, value in zip(owner, chosen.tolist(), strict=True):
                totals[row] += value
        return totals

    @torch.inference_mode()
    def sample(
        self, prompt: str, count: int, max_tokens: int, temperature: float, stop: str
    ) -> list[str]:
        """Independent continuations of the prompt, each cut before the first `stop` character."""
        scores = self._read(prompt).expand(count, -1)
        start = len(self.cached)
        rows: list[list[int]] = [[] for _ in range(count)]
        done = [False] * count
        for step in range(max_tokens):
            ids = torch.multinomial((scores / temperature).softmax(-1), 1)[:, 0].tolist()
            for row, token in enumerate(ids):
                if not done[row]:
                    rows[row].append(token)
                    done[row] = any(mark in self.decode(rows[row]) for mark in stop)
            if all(done):
                break
            own = torch.eye(count, dtype=torch.bool).repeat(1, step + 1)
            sees = torch.cat([torch.ones(count, start, dtype=torch.bool), own], dim=1)
            scores = self._log_softmax(self._hidden(ids, [start + step] * count, sees))
        self.cache.crop(start)
        return [_cut(self.decode(row), stop) for row in rows]


def _cut(text: str, stop: str) -> str:
    ends = [text.index(mark) for mark in stop if mark in text]
    return text[: min(ends)] if ends else text


def _load_language_model(model_dir: Path) -> LlamaForCausalLM:
    settings = json.loads((model_dir / "config.json").read_text(encoding="utf-8"))
    config = LlamaConfig(**settings["llm_config"])
    config._attn_implementation = "sdpa"
    with init_empty_weights():
        model = LlamaForCausalLM(config)

    index = json.loads((model_dir / "model.safetensors.index.json").read_text(encoding="utf-8"))
    for shard in sorted(set(index["weight_map"].values())):
        with safe_open(model_dir / shard, framework="pt") as weights:
            for name in weights.keys():
                if name.startswith(PREFIX):
                    target = name.removeprefix(PREFIX)
                    device = "cpu" if target == EMBEDDING else "cuda"
                    set_module_tensor_to_device(
                        model, target, device, weights.get_tensor(name), dtype=torch.float16
                    )
    # Rotary frequencies are computed, not stored, so they are still empty here.
    rotary = type(model.model.rotary_emb)(config=config)
    model.model.rotary_emb = rotary.to("cuda")
    return model.eval()
