import { describe, expect, it } from "vitest";
import { storyGraphSchema } from "../src/story-graph-schema.ts";
import { findGraphProblems, type StoryGraph } from "../src/story-graph.ts";

function graph(nodes: StoryGraph["nodes"]): StoryGraph {
  return {
    version: 1,
    source: "test",
    openings: ["a", "b", "c"].map((id) => ({ id, text: id, node: "n1" })),
    nodes,
  };
}

const good = graph({
  n1: {
    context: ["開頭"],
    reviewed: false,
    choices: [
      { kind: "word", text: "往前走", prob: 0.7, next: "n2" },
      { kind: "end", text: "（完）", prob: 0.3 },
    ],
  },
  n2: {
    context: ["開頭", "往前走"],
    reviewed: false,
    choices: [{ kind: "end", text: "（完）", prob: 1 }],
  },
});

describe("story graph format", () => {
  it("accepts a valid graph", () => {
    expect(storyGraphSchema.safeParse(good).success).toBe(true);
    expect(findGraphProblems(good)).toEqual([]);
  });

  it("rejects a word without a next node and an ending with one", () => {
    const word = structuredClone(good) as unknown as { nodes: { n1: { choices: object[] } } };
    word.nodes.n1.choices[0] = { kind: "word", text: "往前走", prob: 0.7 };
    expect(storyGraphSchema.safeParse(word).success).toBe(false);

    const end = structuredClone(good) as unknown as { nodes: { n1: { choices: object[] } } };
    end.nodes.n1.choices[1] = { kind: "end", text: "（完）", prob: 0.3, next: "n2" };
    expect(storyGraphSchema.safeParse(end).success).toBe(false);
  });

  it("finds missing nodes, loops without an ending and unreachable nodes", () => {
    const missing = structuredClone(good);
    delete missing.nodes.n2;
    expect(findGraphProblems(missing).join()).toContain("missing node n2");

    const loop = structuredClone(good);
    loop.nodes.n2!.choices = [{ kind: "word", text: "繞一圈", prob: 1, next: "n2" }];
    expect(findGraphProblems(loop)).toEqual(["n2: no path reaches an ending"]);

    const orphan = structuredClone(good);
    orphan.nodes.n3 = structuredClone(good.nodes.n2!);
    expect(findGraphProblems(orphan)).toEqual(["n3: cannot be reached from any opening"]);
  });

  it("finds probabilities that do not add up", () => {
    const off = structuredClone(good);
    off.nodes.n2!.choices[0]!.prob = 0.5;
    expect(findGraphProblems(off)[0]).toContain("add up to 0.500");
  });
});
