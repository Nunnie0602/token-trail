import type { StoryGraph, StoryNode } from "@token-trail/shared/story-graph";

/** A straight story: `length` words, each with a safe and a risky choice, then an ending. */
export function straightGraph(length: number): StoryGraph {
  const nodes: Record<string, StoryNode> = {};
  for (let index = 0; index < length; index += 1) {
    const next = index === length - 1 ? "end" : `n${index + 1}`;
    nodes[`n${index}`] = {
      context: [],
      reviewed: true,
      choices: [
        { kind: "word", text: `安全${index}`, prob: 0.95, next },
        { kind: "word", text: `冒險${index}`, prob: 0.05, next },
      ],
    };
  }
  nodes.end = {
    context: [],
    reviewed: true,
    choices: [{ kind: "end", text: "（完）", prob: 1 }],
  };
  return {
    version: 1,
    source: "test",
    openings: ["一", "二", "三"].map((name) => ({
      id: name,
      text: `開頭${name}`,
      node: "n0",
    })),
    nodes,
  };
}
