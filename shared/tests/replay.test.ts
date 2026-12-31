import { expect, it } from "vitest";
import { replayScore } from "../src/replay.ts";
import { END_POINTS, wordPoints } from "../src/scoring.ts";
import type { StoryGraph } from "../src/story-graph.ts";

const graph: StoryGraph = {
  version: 1,
  source: "test",
  openings: [{ id: "a", text: "開頭", node: "n1" }],
  nodes: {
    n1: {
      context: [],
      reviewed: true,
      choices: [
        { kind: "word", text: "往前走", prob: 0.7, next: "n2" },
        { kind: "word", text: "回頭看", prob: 0.3, next: "n2" },
      ],
    },
    n2: { context: [], reviewed: true, choices: [{ kind: "end", text: "（完）", prob: 1 }] },
  },
};

it("adds up the same points as the game", () => {
  expect(replayScore(graph, "a", [1, 0])).toBe(wordPoints(0.3) + END_POINTS);
});

it("rejects stories that do not end, go on after the end or leave the graph", () => {
  for (const picks of [[], [0], [0, 0, 0], [2, 0], [-1, 0], [0.5, 0]]) {
    expect(replayScore(graph, "a", picks)).toBeNull();
  }
  expect(replayScore(graph, "unknown", [0, 0])).toBeNull();
});
