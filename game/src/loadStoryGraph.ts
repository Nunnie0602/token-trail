import type { StoryGraph } from "@token-trail/shared/story-graph";

/** Loaded apart from the code, so the page appears before the stories arrive. */
export async function loadStoryGraph(): Promise<StoryGraph> {
  const file = await import("../../content/story-graph.json");
  // CI checks the file against the schema, so the game does not need to ship zod.
  return file.default as unknown as StoryGraph;
}
