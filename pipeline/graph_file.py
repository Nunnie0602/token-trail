"""Reading and changing content/story-graph.json after it has been generated."""

import json
from collections import deque
from pathlib import Path

GRAPH_FILE = Path(__file__).parent.parent / "content" / "story-graph.json"
# Phrases the reviewer removed, by node. A refill must not bring them back.
REJECTED_FILE = Path(__file__).parent / "rejected.json"


def load(file: Path = GRAPH_FILE) -> dict:
    return json.loads(file.read_text(encoding="utf-8"))


def save(data: dict, file: Path = GRAPH_FILE) -> None:
    # Written next to the target first, so a crash never leaves half a file.
    draft = file.with_suffix(".tmp")
    text = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    draft.write_text(text, encoding="utf-8", newline="\n")
    draft.replace(file)


def load_rejected(file: Path = REJECTED_FILE) -> dict[str, list[str]]:
    return json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}


def add_rejected(node_id: str, phrases: list[str], file: Path = REJECTED_FILE) -> None:
    if phrases:
        rejected = load_rejected(file)
        rejected[node_id] = sorted({*rejected.get(node_id, []), *phrases})
        save(rejected, file)


def likely_paths(graph: dict) -> dict[str, list[str]]:
    """The most likely way to reach each node, as the phrases from the opening on."""
    paths: dict[str, list[str]] = {}
    chance: dict[str, float] = {}
    for opening in graph["openings"]:
        paths[opening["node"]] = [opening["text"]]
        chance[opening["node"]] = 1.0
        layer = [opening["node"]]
        while layer:
            following: dict[str, None] = {}
            for node_id in layer:
                for choice in word_choices(graph["nodes"][node_id]):
                    reached = chance[node_id] * choice["prob"]
                    if choice["next"] in paths and choice["next"] not in following:
                        continue
                    if reached > chance.get(choice["next"], 0):
                        chance[choice["next"]] = reached
                        paths[choice["next"]] = [*paths[node_id], choice["text"]]
                    following[choice["next"]] = None
            layer = list(following)
    return paths


def word_choices(node: dict) -> list[dict]:
    return [choice for choice in node["choices"] if choice["kind"] == "word"]


def apply_review(graph: dict, node_id: str, keep: list[str]) -> list[str]:
    """Marks a node as reviewed with only the choices in `keep`. Returns the rejected phrases."""
    node = graph["nodes"][node_id]
    kept = [choice for choice in node["choices"] if choice["text"] in keep]
    if not kept:
        raise ValueError("A node needs at least one choice")
    rejected = [choice["text"] for choice in node["choices"] if choice not in kept]
    if rejected:
        total = sum(choice["prob"] for choice in kept)
        for choice in kept:
            choice["prob"] = round(choice["prob"] / total, 4)
        node["choices"] = kept
        drop_unreachable(graph)
    node["reviewed"] = True
    return rejected


def drop_unreachable(graph: dict) -> None:
    queue = deque(opening["node"] for opening in graph["openings"])
    reached = set(queue)
    while queue:
        for choice in word_choices(graph["nodes"][queue.popleft()]):
            if choice["next"] not in reached:
                reached.add(choice["next"])
                queue.append(choice["next"])
    graph["nodes"] = {key: node for key, node in graph["nodes"].items() if key in reached}
