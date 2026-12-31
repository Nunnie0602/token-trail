import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { storyGraphSchema } from "../src/story-graph-schema.ts";
import { findGraphProblems } from "../src/story-graph.ts";

it("content/story-graph.json is valid and every story can end", () => {
  const file = new URL("../../content/story-graph.json", import.meta.url);
  const graph = storyGraphSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  expect(findGraphProblems(graph)).toEqual([]);
});
