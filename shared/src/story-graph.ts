import type { z } from "zod";
import type {
  choiceSchema,
  nodeSchema,
  storyGraphSchema,
} from "./story-graph-schema.ts";

// Types only at the top, so the game can use this file without shipping zod.
export type Choice = z.infer<typeof choiceSchema>;
export type StoryNode = z.infer<typeof nodeSchema>;
export type StoryGraph = z.infer<typeof storyGraphSchema>;

const SUM_TOLERANCE = 0.02;

/** Problems the format alone cannot catch. An empty list means every story can be played to its end. */
export function findGraphProblems(graph: StoryGraph): string[] {
  const problems: string[] = [];
  const parents = new Map<string, string[]>();
  const canEnd = new Set<string>();

  for (const [id, node] of Object.entries(graph.nodes)) {
    const sum = node.choices.reduce((total, choice) => total + choice.prob, 0);
    if (Math.abs(sum - 1) > SUM_TOLERANCE) {
      problems.push(`${id}: probabilities add up to ${sum.toFixed(3)}`);
    }
    if (new Set(node.choices.map((choice) => choice.text)).size < node.choices.length) {
      problems.push(`${id}: the same word appears twice`);
    }
    for (const choice of node.choices) {
      if (choice.kind === "end") {
        canEnd.add(id);
      } else if (graph.nodes[choice.next]) {
        parents.set(choice.next, [...(parents.get(choice.next) ?? []), id]);
      } else {
        problems.push(`${id}: "${choice.text}" leads to missing node ${choice.next}`);
      }
    }
  }

  for (const queue = [...canEnd]; queue.length > 0; ) {
    for (const parent of parents.get(queue.pop()!) ?? []) {
      if (!canEnd.has(parent)) {
        canEnd.add(parent);
        queue.push(parent);
      }
    }
  }
  for (const id of Object.keys(graph.nodes)) {
    if (!canEnd.has(id)) {
      problems.push(`${id}: no path reaches an ending`);
    }
  }

  const reached = new Set<string>();
  for (const opening of graph.openings) {
    if (!graph.nodes[opening.node]) {
      problems.push(`opening ${opening.id}: missing node ${opening.node}`);
    }
  }
  for (const queue = graph.openings.map((opening) => opening.node); queue.length > 0; ) {
    const id = queue.pop()!;
    if (reached.has(id) || !graph.nodes[id]) {
      continue;
    }
    reached.add(id);
    for (const choice of graph.nodes[id].choices) {
      if (choice.kind === "word") {
        queue.push(choice.next);
      }
    }
  }
  for (const id of Object.keys(graph.nodes)) {
    if (!reached.has(id)) {
      problems.push(`${id}: cannot be reached from any opening`);
    }
  }
  return problems;
}
