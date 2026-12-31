"""Writes content/story-graph.json with Breeze 2 3B.

python generate.py                  grow all stories from scratch
python generate.py --apply-review   take out the phrases the review removed
"""

import argparse
import math
import sys
import time
from collections import Counter

import graph_file
from grow import (
    EXTRA_OFFERS,
    MAX_CHOICES,
    TEMPERATURE,
    Model,
    Shape,
    end_score,
    grow,
    odds,
    phrase_scores,
)
from story import MEMORY, OPENINGS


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


def apply_review(model: Model, graph: dict, review: dict[str, list[str]]) -> int:
    """Takes the removed phrases out of the graph and counts the nodes that got new choices.

    A node that lost choices offers other phrases of the next layer instead. Its odds are
    computed again, as are those of nodes whose likely path led through a removed phrase.
    """
    before = graph_file.likely_paths(graph)
    nodes = graph["nodes"]
    wanted = {node_id: len(graph_file.word_choices(node)) for node_id, node in nodes.items()}
    for node_id in before:
        if before[node_id][-1] in review["removed"]:
            del nodes[node_id]
    layers: dict[tuple[str, int], list[str]] = {}
    for node_id, node in nodes.items():
        node["choices"] = [
            choice for choice in node["choices"] if choice["text"] not in review["removed"]
        ]
        name, depth, _ = node_id.split("-")
        layers.setdefault((name, int(depth)), []).append(node_id)

    left = {node_id: before[node_id] for node_id in nodes}
    changed = 0
    # From the opening on, because the likely path to a node depends on the layers before it.
    for (name, depth), layer in sorted(layers.items()):
        paths = graph_file.likely_paths(graph)
        following = {before[node_id][-1]: node_id for node_id in layers.get((name, depth + 1), [])}
        offers = Counter(
            choice["text"]
            for node_id in layer
            for choice in graph_file.word_choices(nodes[node_id])
        )
        if not following and any(wanted[node_id] for node_id in layer):
            raise ValueError(f"The review removed every phrase of layer {depth + 1} of {name}")
        for node_id in layer:
            if node_id not in paths:
                continue
            path = paths[node_id]
            words = [choice["text"] for choice in graph_file.word_choices(nodes[node_id])]
            missing = wanted[node_id] - len(words)
            if not missing and path[-MEMORY:] == before[node_id][-MEMORY:]:
                continue
            spare = [phrase for phrase in following if phrase not in words]
            if missing and spare:
                enough = math.ceil(wanted[node_id] * len(layer) / len(following)) + EXTRA_OFFERS
                scores = dict(zip(spare, phrase_scores(model, path, spare), strict=True))

                # A phrase nobody offers any more would be lost, so those come first.
                fits = {
                    phrase: (offers[phrase] == 0, offers[phrase] < enough, scores[phrase])
                    for phrase in spare
                }
                added = sorted(spare, key=fits.__getitem__, reverse=True)[:missing]
                offers.update(added)
                words += added
            for phrase in _borrow(model, path, left, name, depth, wanted[node_id] - len(words)):
                # The new node starts without choices and gets them with the rest of its layer.
                new_id = f"{name}-{depth + 1}-b{len(nodes)}"
                nodes[new_id] = {"context": [], "choices": [], "reviewed": False}
                before[new_id] = [*path, phrase]
                wanted[new_id] = MAX_CHOICES
                layers[name, depth + 1].append(new_id)
                following[phrase] = new_id
                words.append(phrase)
            nodes[node_id]["choices"] = _choices(model, path, words, following, nodes[node_id])
            changed += missing > 0

    graph_file.drop_unreachable(graph)
    for node_id, path in graph_file.likely_paths(graph).items():
        node = graph["nodes"][node_id]
        node["context"] = path[-3:]
        node["reviewed"] = all(
            choice["text"] in review["kept"] for choice in graph_file.word_choices(node)
        )
    return changed


def _borrow(
    model: Model, path: list[str], paths: dict[str, list[str]], name: str, depth: int, count: int
) -> list[str]:
    """Phrases from the start of the other stories, for a layer without any to spare.

    That is the case after an opening, which already offers every phrase of the first layer.
    """
    if count <= 0:
        return []
    own = {path[-1] for node_id, path in paths.items() if node_id.startswith(f"{name}-")}
    others = {
        path[-1]: None
        for node_id, path in paths.items()
        if not node_id.startswith(f"{name}-") and depth + 1 < len(path) <= depth + 3
    }
    phrases = [phrase for phrase in others if phrase not in own]
    scores = phrase_scores(model, path, phrases)
    # Per character, or the short phrases would always win.
    fits = {
        phrase: score / (len(phrase) + 1) for phrase, score in zip(phrases, scores, strict=True)
    }
    return sorted(phrases, key=fits.__getitem__, reverse=True)[:count]


def _choices(
    model: Model, path: list[str], words: list[str], targets: dict[str, str], node: dict
) -> list[dict]:
    endings = [choice for choice in node["choices"] if choice["kind"] == "end"]
    if not words:
        return endings
    scores = phrase_scores(model, path, words)
    if endings:
        scores.append(end_score(model, path))
    choices = [{"kind": "word", "text": word, "next": targets[word]} for word in words] + endings
    shares = odds(scores)
    return sorted(
        ({**choice, "prob": share} for choice, share in zip(choices, shares, strict=True)),
        key=lambda choice: -choice["prob"],
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--apply-review", action="store_true", help="take out removed phrases")
    parser.add_argument("--discard-review", action="store_true", help="replace a reviewed graph")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    graph = graph_file.load()
    reviewed = sum(node["reviewed"] for node in graph["nodes"].values())
    if reviewed and not args.apply_review and not args.discard_review:
        sys.exit(f"{reviewed} nodes are already reviewed. Pass --discard-review to replace them.")

    # Loaded here, so the tests and the review page run without PyTorch.
    import torch

    from breeze import REPO, REVISION, Breeze

    torch.manual_seed(args.seed)
    started = time.time()
    model = Breeze()
    if args.apply_review:
        review = graph_file.load_review()
        print(f"{apply_review(model, graph, review)} nodes got new choices")
        unread = set(graph_file.phrases(graph)).difference(review["kept"])
        print(f"{len(unread)} phrases are not reviewed yet")
    else:
        graph = generate(model, Shape(), f"{REPO}@{REVISION[:7]}, temperature {TEMPERATURE:g}")
    graph_file.save(graph)
    print(f"{len(graph['nodes'])} nodes in {(time.time() - started) / 60:.1f} minutes")


if __name__ == "__main__":
    main()
