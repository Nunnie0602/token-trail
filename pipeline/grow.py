"""Grows one story graph per opening, layer by layer.

Every node is one phrase. Its context is the most likely path that leads to it, and
the model judges the next phrases after that path. All nodes of a layer share the
same next phrases, which is what lets a story of 20 to 33 phrases fit into a graph
small enough for a person to review.
"""

import math
from dataclasses import dataclass, field
from itertools import chain
from typing import Protocol

from story import END, is_similar, is_usable, prompt

MAX_CHOICES = 5  # The board has room for five cards.
# Whole phrases differ so much in probability that one of them would always take
# 99%. A higher temperature keeps the model's order and brings the odds closer.
TEMPERATURE = 5.0
# Below this a choice would be shown as 1% or less.
MIN_PROB = 0.02
# Two characters in a row may come back in this many phrases of one opening.
MAX_REPEATS = 6
# How many more nodes than an even share may offer the same phrase. Fewer means less
# repetition for the player, but also more unlikely words that speed the snake up.
EXTRA_OFFERS = 3

# Attempts per node, and tokens per attempt: enough for eight characters and a comma.
SAMPLES = 12
MAX_TOKENS = 12
PHRASE_STOPS = "，。（）！？：；、「」\n"


class Model(Protocol):
    def sample(
        self, prompt: str, count: int, max_tokens: int, temperature: float, stop: str
    ) -> list[str]: ...

    def log_probs(self, prompt: str, continuations: list[str]) -> list[float]: ...


@dataclass(frozen=True)
class Shape:
    layers: int = 33
    # Twice as many phrases halve how often a player meets the same one again, and
    # double the nodes to review.
    width: int = 16
    """From this layer on the story may end where the model finds that likely."""
    may_end: int = 19
    """From this layer on it can always end."""
    can_always_end: int = 27


@dataclass
class Node:
    id: str
    path: list[str]
    choices: list[dict] = field(default_factory=list)

    def to_json(self) -> dict:
        return {"context": self.path[-3:], "choices": self.choices, "reviewed": False}


def odds(scores: list[float]) -> list[float]:
    """Log probabilities to shares that add up to 1, none of them below MIN_PROB."""
    best = max(scores)
    weights = [math.exp((score - best) / TEMPERATURE) for score in scores]
    shares = [weight / sum(weights) for weight in weights]
    raised = [max(share, MIN_PROB) for share in shares]
    # Whatever the raised shares gained is taken from the largest one.
    raised[raised.index(max(raised))] -= sum(raised) - 1
    return [round(share, 4) for share in raised]


def phrase_scores(model: Model, path: list[str], phrases: list[str]) -> list[float]:
    return model.log_probs(prompt(path), [f"，{phrase}，" for phrase in phrases])


def end_score(model: Model, path: list[str]) -> float:
    return model.log_probs(prompt(path), [f"。{END}"])[0]


def is_worn_out(phrase: str, used: set[str]) -> bool:
    """Whether the stories already lean on two characters of this phrase, such as 壞了."""
    pairs = {phrase[index : index + 2] for index in range(len(phrase) - 1)}
    return any(sum(pair in other for other in used) >= MAX_REPEATS for pair in pairs)


def collect_phrases(model: Model, layer: list[Node], used: set[str], width: int) -> list[str]:
    """Usable new phrases the model writes after the nodes of the layer, in turns."""
    phrases: list[str] = []
    # More rounds make up for a layer where most phrases were filtered out.
    for _ in range(4):
        written = [
            model.sample(prompt(node.path) + "，", SAMPLES, MAX_TOKENS, 1.0, PHRASE_STOPS)
            for node in layer
        ]
        for phrase in chain.from_iterable(zip(*written, strict=True)):
            if (
                is_usable(phrase)
                and phrase not in phrases
                and not is_worn_out(phrase, used)
                and not any(is_similar(phrase, word) for word in used)
            ):
                phrases.append(phrase)
        if len(phrases) >= width * 3:
            break
    return phrases[: width * 3]


def pick_phrases(phrases: list[str], scores: list[list[float]], width: int) -> list[int]:
    """Phrases that read well, without two that say the same thing.

    `scores[row][column]` is how well phrase `column` follows node `row`. The third that
    fits worst is dropped. The rest stays in the order it was written: always taking the
    most likely phrases ends in a loop where one thing after another breaks down.
    """

    def fit(column: int) -> float:
        # Per character, or short and empty phrases would always win.
        return max(row[column] for row in scores) / (len(phrases[column]) + 1)

    columns = range(len(phrases))
    enough = max(width, len(phrases) * 2 // 3)
    readable = set(sorted(columns, key=fit, reverse=True)[:enough])
    picked: list[int] = []
    for column in columns:
        others = {phrases[other] for other in picked}
        if column in readable and not any(is_similar(phrases[column], word) for word in others):
            picked.append(column)
        if len(picked) == width:
            break
    return picked


def link(scores: list[list[float]], limit: int) -> list[list[int]]:
    """Which phrases each node offers: every phrase at least once, then each node's best.

    The nodes share the phrases fairly evenly. Left alone they would nearly all offer the same
    few that read best, and a player would keep meeting those.
    """
    rows, columns = range(len(scores)), range(len(scores[0]))
    links: list[list[int]] = [[] for _ in rows]
    offers = [0] * len(columns)
    share = math.ceil(min(limit, len(columns)) * len(rows) / len(columns))
    enough = share + EXTRA_OFFERS

    def offer(row: int, column: int) -> None:
        links[row].append(column)
        offers[column] += 1

    for column in columns:
        for row in sorted(rows, key=lambda row: scores[row][column], reverse=True):
            if len(links[row]) < limit:
                offer(row, column)
                break
    # In turns, so that no node is left with only what the others did not want.
    for _ in range(limit):
        for row in rows:
            left = [column for column in columns if column not in links[row]]
            if left and len(links[row]) < limit:
                offer(
                    row,
                    max(left, key=lambda column: (offers[column] < enough, scores[row][column])),
                )
    return links


def grow(model: Model, name: str, opening: str, shape: Shape, log=print) -> list[Node]:
    nodes: list[Node] = []
    used = {opening}
    layer = [Node(f"{name}-0-0", [opening])]
    for depth in range(1, shape.layers):
        phrases = collect_phrases(model, layer, used, shape.width)
        scores = [phrase_scores(model, node.path, phrases) for node in layer]
        # The first node has room for only so many choices.
        width = min(shape.width, len(layer) * MAX_CHOICES)
        picked = pick_phrases(phrases, scores, width)
        scores = [[row[column] for column in picked] for row in scores]
        words = [phrases[column] for column in picked]
        used.update(words)

        next_layer = []
        for column, word in enumerate(words):
            parent = max(range(len(layer)), key=lambda row: scores[row][column])
            next_layer.append(Node(f"{name}-{depth}-{column}", [*layer[parent].path, word]))
        # An ending takes up one of the five cards.
        limit = MAX_CHOICES - (depth >= shape.may_end)
        for row, columns in enumerate(link(scores, limit)):
            layer[row].choices = _choices(
                model, layer[row], [(next_layer[c], scores[row][c]) for c in columns], depth, shape
            )
        nodes += layer
        layer = next_layer
        log(f"{name} {depth}/{shape.layers - 1}: {' / '.join(words)}")

    for node in layer:
        node.choices = [{"kind": "end", "text": END, "prob": 1.0}]
    return nodes + layer


def _choices(
    model: Model, node: Node, links: list[tuple[Node, float]], depth: int, shape: Shape
) -> list[dict]:
    links = sorted(links, key=lambda item: item[1], reverse=True)
    scores = [score for _, score in links]
    if depth >= shape.may_end:
        ending = end_score(model, node.path)
        if depth >= shape.can_always_end or odds([*scores, ending])[-1] > MIN_PROB:
            scores.append(ending)
    shares = odds(scores)
    choices = [
        {"kind": "word", "text": target.path[-1], "prob": share, "next": target.id}
        for (target, _), share in zip(links, shares[: len(links)], strict=True)
    ]
    if len(shares) > len(links):
        choices.append({"kind": "end", "text": END, "prob": shares[-1]})
    return choices
