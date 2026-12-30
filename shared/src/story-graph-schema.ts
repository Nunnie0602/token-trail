import { z } from "zod";

const nodeId = z.string().min(1);
const text = z.string().min(1).max(12);
/** The board has room for five cards, also on a phone. */
export const MAX_CHOICES = 5;

const prob = z.number().gt(0).max(1);

const wordChoice = z.strictObject({
  kind: z.literal("word"),
  text,
  prob,
  next: nodeId,
});

const endChoice = z.strictObject({
  kind: z.literal("end"),
  text,
  prob,
});

export const choiceSchema = z.discriminatedUnion("kind", [wordChoice, endChoice]);

export const nodeSchema = z.strictObject({
  /** The most recent words before this node, oldest first. Shown when the node is reviewed. */
  context: z.array(z.string()).max(3),
  choices: z.array(choiceSchema).min(1).max(MAX_CHOICES),
  /** Set by a person in the review tool. */
  reviewed: z.boolean(),
});

export const storyGraphSchema = z.strictObject({
  version: z.literal(1),
  /** Where the probabilities come from. */
  source: z.string().min(1),
  openings: z
    .array(z.strictObject({ id: nodeId, text, node: nodeId }))
    .min(3),
  nodes: z.record(nodeId, nodeSchema),
});
