"""Writes content/story-graph.json with Breeze 2 3B.

python generate.py            grow all stories from scratch
python generate.py --refill   offer new choices where the review removed some
"""

import argparse
import sys
import time

import graph_file
from grow import TEMPERATURE, Model, Shape, end_score, grow, odds, phrase_scores
from story import OPENINGS

REFILL_BELOW = 4


def generate(model: Model, shape: Shape, source: str) -> dict:
    nodes = {}
    for name, opening in OPENINGS:
        for node in grow(model, name, opening, shape):
            nodes[node.id] = node.to_json()
    return {
        "version": 1,
        "source": source,
        "openings": [
            {"id": name, "text": opening, "node": f"{name}-0-0"} for name, opening in OPENINGS
        ],
        "nodes": nodes,
    }


def refill(model: Model, graph: dict, rejected: dict[str, list[str]]) -> int:
    """Links nodes that lost choices to other phrases of the next layer and counts them."""
    paths = graph_file.likely_paths(graph)
    layers: dict[tuple[str, int], list[str]] = {}
    for node_id, path in paths.items():
        layers.setdefault((node_id.split("-")[0], len(path)), []).append(node_id)

    changed = 0
    for node_id, path in paths.items():
        node = graph["nodes"][node_id]
        words = graph_file.word_choices(node)
        taken = {choice["text"] for choice in words} | set(rejected.get(node_id, []))
        spare = {
            paths[other][-1]: other
            for other in layers.get((node_id.split("-")[0], len(path) + 1), [])
            if paths[other][-1] not in taken
        }
        missing = REFILL_BELOW - len(words)
        if not words or missing <= 0 or not spare:
            continue
        ranked = sorted(
            zip(phrase_scores(model, path, list(spare)), spare, strict=True), reverse=True
        )
        words = [
            *words,
            *({"kind": "word", "text": text, "next": spare[text]} for _, text in ranked[:missing]),
        ]
        scores = phrase_scores(model, path, [choice["text"] for choice in words])
        endings = [choice for choice in node["choices"] if choice["kind"] == "end"]
        if endings:
            scores.append(end_score(model, path))
        choices = [
            {**choice, "prob": share}
            for choice, share in zip([*words, *endings], odds(scores), strict=True)
        ]
        node["choices"] = sorted(choices, key=lambda choice: -choice["prob"])
        node["reviewed"] = False
        changed += 1
    return changed


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refill", action="store_true", help="replace removed choices only")
    parser.add_argument("--discard-review", action="store_true", help="replace a reviewed graph")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    graph = graph_file.load()
    reviewed = sum(node["reviewed"] for node in graph["nodes"].values())
    if reviewed and not args.refill and not args.discard_review:
        sys.exit(f"{reviewed} nodes are already reviewed. Pass --discard-review to replace them.")

    # Loaded here, so the tests and the review page run without PyTorch.
    import torch

    from breeze import REPO, REVISION, Breeze

    torch.manual_seed(args.seed)
    started = time.time()
    model = Breeze()
    if args.refill:
        print(f"{refill(model, graph, graph_file.load_rejected())} nodes got new choices")
    else:
        graph = generate(model, Shape(), f"{REPO}@{REVISION[:7]}, temperature {TEMPERATURE:g}")
        graph_file.REJECTED_FILE.unlink(missing_ok=True)
    graph_file.save(graph)
    print(f"{len(graph['nodes'])} nodes in {(time.time() - started) / 60:.1f} minutes")


if __name__ == "__main__":
    main()
