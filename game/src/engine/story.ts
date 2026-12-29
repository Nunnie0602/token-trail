import { END_POINTS, nextSpeedLevel, wordPoints } from "@token-trail/shared/scoring";
import type { StoryGraph, StoryNode } from "@token-trail/shared/story-graph";

export type Story = {
  openingId: string;
  /** The node whose choices are on the board. */
  nodeId: string;
  /** Every word of the story, forgotten ones included. */
  words: string[];
  /** The first `forgotten` words have left the snake's memory. */
  forgotten: number;
  /** The index of every choice taken. The score can be computed again from this. */
  picks: number[];
  score: number;
  speedLevel: number;
  ended: boolean;
};

export type Gain = { points: number; speedChange: -1 | 0 | 1 };

export function startStory(graph: StoryGraph, openingId: string): Story {
  const opening = graph.openings.find((candidate) => candidate.id === openingId);
  if (!opening) {
    throw new Error(`Unknown opening ${openingId}`);
  }
  return {
    openingId,
    nodeId: opening.node,
    words: [opening.text],
    forgotten: 0,
    picks: [],
    score: 0,
    speedLevel: 0,
    ended: false,
  };
}

export function currentNode(graph: StoryGraph, story: Story): StoryNode {
  return graph.nodes[story.nodeId];
}

export function eatWord(
  graph: StoryGraph,
  story: Story,
  pick: number,
  memoryLimit: number,
): { story: Story; gain: Gain } {
  const choice = currentNode(graph, story).choices[pick];
  const words = [...story.words, choice.text];
  const next = {
    ...story,
    words,
    forgotten: Math.max(0, words.length - memoryLimit),
    picks: [...story.picks, pick],
  };

  if (choice.kind === "end") {
    return {
      story: { ...next, score: story.score + END_POINTS, ended: true },
      gain: { points: END_POINTS, speedChange: 0 },
    };
  }

  const points = wordPoints(choice.prob);
  const speedLevel = nextSpeedLevel(story.speedLevel, choice.prob);
  return {
    story: { ...next, nodeId: choice.next, score: story.score + points, speedLevel },
    gain: { points, speedChange: Math.sign(speedLevel - story.speedLevel) as Gain["speedChange"] },
  };
}

/** An ending such as "（完）" stands on its own after the last sentence. */
function isLabel(word: string | undefined): boolean {
  return word?.startsWith("（") ?? false;
}

/** Joins the words into sentences of four, split where the model's memory ends. */
export function storyText(story: Story): { forgotten: string; remembered: string } {
  const last = story.words.length - 1;
  const written = story.words.map((word, index) => {
    if (index === last) {
      return isLabel(word) ? word : word + (story.ended ? "。" : "⋯⋯");
    }
    return word + (index % 4 === 3 || isLabel(story.words[index + 1]) ? "。" : "，");
  });
  return {
    forgotten: written.slice(0, story.forgotten).join(""),
    remembered: written.slice(story.forgotten).join(""),
  };
}
