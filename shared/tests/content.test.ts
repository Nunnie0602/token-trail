import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { storyGraphSchema } from "../src/story-graph-schema.ts";
import { findGraphProblems } from "../src/story-graph.ts";

function loadGraph() {
  const file = new URL("../../content/story-graph.json", import.meta.url);
  return storyGraphSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

it("content/story-graph.json is valid and every story can end", () => {
  expect(findGraphProblems(loadGraph())).toEqual([]);
});

// Only in CI: the game can be tried with new stories, but not merged before they are reviewed.
it.runIf(process.env.CI)("every node of content/story-graph.json is reviewed", () => {
  const nodes = Object.values(loadGraph().nodes);
  expect(nodes.filter((node) => !node.reviewed)).toHaveLength(0);
});
