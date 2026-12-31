"""Reading and changing content/story-graph.json after it has been generated."""

import json
from collections import deque
from pathlib import Path

GRAPH_FILE = Path(__file__).parent.parent / "content" / "story-graph.json"
# What the reviewer decided about each phrase. The graph itself only changes when
# `generate.py --apply-review` runs, so every decision can still be taken back.
REVIEW_FILE = Path(__file__).parent / "phrase-review.json"


def load(file: Path = GRAPH_FILE) -> dict:
    return json.loads(file.read_text(encoding="utf-8"))


def save(data: dict, file: Path = GRAPH_FILE) -> None:
    # Written next to the target first, so a crash never leaves half a file.
    draft = file.with_suffix(".tmp")
    text = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    draft.write_text(text, encoding="utf-8", newline="\n")
    draft.replace(file)


def load_review(file: Path = REVIEW_FILE) -> dict[str, list[str]]:
    if not file.exists():
        return {"kept": [], "removed": []}
    return json.loads(file.read_text(encoding="utf-8"))


def decide(review: dict[str, list[str]], phrases: list[str], keep: bool) -> dict[str, list[str]]:
    """The review with a new decision for these phrases, which replaces an earlier one."""
    kept = set(review["kept"]).difference(phrases)
    removed = set(review["removed"]).difference(phrases)
    (kept if keep else removed).update(phrases)
    return {"kept": sorted(kept), "removed": sorted(removed)}


def phrases(graph: dict) -> list[str]:
    """Every phrase a player can eat, once, in story order. Openings and endings are fixed."""
    openings = {opening["text"] for opening in graph["openings"]}
    found = {path[-1]: None for path in likely_paths(graph).values()}
    return [phrase for phrase in found if phrase not in openings]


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


def drop_unreachable(graph: dict) -> None:
    queue = deque(opening["node"] for opening in graph["openings"])
    reached = set(queue)
    while queue:
        for choice in word_choices(graph["nodes"][queue.popleft()]):
            if choice["next"] not in reached:
                reached.add(choice["next"])
                queue.append(choice["next"])
    graph["nodes"] = {key: node for key, node in graph["nodes"].items() if key in reached}
