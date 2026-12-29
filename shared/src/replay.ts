import { END_POINTS, wordPoints } from "./scoring.ts";
import type { StoryGraph } from "./story-graph.ts";

/** No story is longer than this, whatever the graph looks like. */
export const MAX_PICKS = 200;

/** The score of a finished story, or null when these picks do not lead to an ending. */
export function replayScore(
  graph: StoryGraph,
  openingId: string,
  picks: number[],
): number | null {
  let nodeId = graph.openings.find((opening) => opening.id === openingId)?.node;
  let score = 0;
  for (const [step, pick] of picks.entries()) {
    const choice = nodeId === undefined ? undefined : graph.nodes[nodeId]?.choices[pick];
    if (!choice) {
      return null;
    }
    if (choice.kind === "end") {
      return step === picks.length - 1 ? score + END_POINTS : null;
    }
    score += wordPoints(choice.prob);
    nodeId = choice.next;
  }
  return null;
}
