import copy
import itertools

import pytest

import graph_file
from generate import apply_review, generate
from grow import (
    EXTRA_OFFERS,
    MAX_CHOICES,
    MIN_PROB,
    Node,
    Shape,
    collect_phrases,
    is_worn_out,
    link,
    odds,
    pick_phrases,
)
from story import is_usable

SHAPE = Shape(layers=9, width=7, may_end=5, can_always_end=7)
CHARS = "山水火木金土日月星風雨雲花草鳥魚蟲石田禾竹米豆瓜果衣食住行走跑跳坐立看聽說讀寫唱"


class FakeModel:
    """Writes endless different phrases and likes them in a fixed, made-up order."""

    def __init__(self):
        self.words = ("".join(chars) for chars in itertools.permutations(CHARS, 4))

    def sample(self, prompt, count, max_tokens, temperature, stop):
        return [next(itertools.islice(self.words, 997, None)) for _ in range(count)]

    def log_probs(self, prompt, continuations):
        return [-20.0 - sum(map(ord, prompt[-5:] + text)) % 13 for text in continuations]


@pytest.fixture(scope="module")
def grown():
    return generate(FakeModel(), SHAPE, "test")


@pytest.fixture
def graph(grown):
    return copy.deepcopy(grown)


def check_playable(graph):
    nodes = graph["nodes"]
    assert set(graph_file.likely_paths(graph)) == set(nodes), "every node can be reached"
    for node_id, node in nodes.items():
        assert 1 <= len(node["choices"]) <= MAX_CHOICES
        assert sum(choice["prob"] for choice in node["choices"]) == pytest.approx(1, abs=0.01)
        for choice in graph_file.word_choices(node):
            # Every step goes one layer deeper and the last layer ends, so no story can loop.
            assert int(choice["next"].split("-")[1]) == int(node_id.split("-")[1]) + 1
        if not graph_file.word_choices(node):
            assert node["choices"][0]["kind"] == "end"


def test_generated_graph_is_playable_and_unreviewed(graph):
    check_playable(graph)
    assert not any(node["reviewed"] for node in graph["nodes"].values())


def test_stories_end_neither_early_nor_never(graph):
    for node_id, node in graph["nodes"].items():
        length = int(node_id.split("-")[1]) + 1
        can_end = any(choice["kind"] == "end" for choice in node["choices"])
        assert not (can_end and length < SHAPE.may_end)
        assert can_end or length < SHAPE.can_always_end


def test_odds_keep_the_order_and_show_at_least_two_percent():
    shares = odds([-10, -14, -60])
    assert shares[0] > shares[1] > shares[2] == MIN_PROB
    assert sum(shares) == pytest.approx(1)


def test_every_phrase_is_offered_somewhere():
    scores = [[-1, -2, -9, -9, -9], [-1, -2, -9, -9, -9]]
    links = link(scores, 3)
    assert set(itertools.chain(*links)) == {0, 1, 2, 3, 4}
    assert all(len(columns) == 3 for columns in links)


def test_popular_phrases_are_shared_evenly():
    # Every node likes the first phrases best.
    links = link([[-column for column in range(12)] for _ in range(12)], 3)
    offers = [sum(column in columns for columns in links) for column in range(12)]
    assert max(offers) <= 3 + EXTRA_OFFERS
    assert all(len(set(columns)) == 3 for columns in links)


def test_similar_phrases_are_not_picked_together():
    assert pick_phrases(["牠打開了門", "牠打開門", "天亮了"], [[-9, -9, -1]], 2) == [0, 2]


@pytest.mark.parametrize(
    "phrase", ["他", "這句話實在是太長了", "OK好", "他说没关系", "的時候", "我走向", "他自殺了"]
)
def test_unusable_phrases(phrase):
    assert not is_usable(phrase)


def test_usable_phrase():
    assert is_usable("牠幫我盛了一碗湯")


def test_worn_out_phrases():
    used = {f"{thing}壞了" for thing in ("冰箱", "空調", "電話", "電燈", "電視", "時鐘")}
    assert is_worn_out("馬桶壞了", used)
    assert not is_worn_out("馬桶在唱歌", used)


def test_phrases_already_told_are_not_collected():
    class Repeating(FakeModel):
        def sample(self, *args):
            return ["天亮了", "雨停了", "雨停了"]

    assert collect_phrases(Repeating(), [Node("a", ["開頭"])], {"天亮了"}, 5) == ["雨停了"]


def test_phrases_are_listed_once_without_openings_and_endings(graph):
    phrases = graph_file.phrases(graph)
    offered = {
        choice["text"]
        for node in graph["nodes"].values()
        for choice in graph_file.word_choices(node)
    }
    assert len(phrases) == len(set(phrases))
    assert set(phrases) == offered


def test_a_new_decision_replaces_the_old_one(tmp_path):
    file = tmp_path / "phrase-review.json"
    review = graph_file.decide(graph_file.load_review(file), ["一", "二"], keep=True)
    review = graph_file.decide(review, ["二"], keep=False)
    graph_file.save(review, file)
    assert graph_file.load_review(file) == {"kept": ["一"], "removed": ["二"]}


def test_removed_phrases_are_gone_and_replaced(graph):
    phrases = graph_file.phrases(graph)
    removed, kept = phrases[::6], [phrase for phrase in phrases if phrase not in phrases[::6]]
    sizes = {node_id: len(node["choices"]) for node_id, node in graph["nodes"].items()}
    assert apply_review(FakeModel(), graph, {"kept": kept, "removed": removed}) > 0
    check_playable(graph)
    assert set(graph_file.phrases(graph)) == set(kept), "no other phrase is lost"
    for node_id, node in graph["nodes"].items():
        # Nodes that are not in `sizes` were added to fill up the choices after an opening.
        assert len(node["choices"]) == sizes.get(node_id, MAX_CHOICES)
        assert not set(node["context"]) & set(removed)
        assert node["reviewed"]


def test_nodes_with_unread_phrases_are_not_reviewed(graph):
    before = copy.deepcopy(graph["nodes"])
    first, *others = graph_file.phrases(graph)
    assert apply_review(FakeModel(), graph, {"kept": others, "removed": []}) == 0
    for node_id, node in graph["nodes"].items():
        assert node["choices"] == before[node_id]["choices"]
        assert node["reviewed"] == all(choice["text"] != first for choice in node["choices"])


def test_a_whole_layer_cannot_be_removed(graph):
    start = graph["nodes"][graph["openings"][0]["node"]]
    removed = [choice["text"] for choice in start["choices"]]
    with pytest.raises(ValueError):
        apply_review(FakeModel(), graph, {"kept": [], "removed": removed})
