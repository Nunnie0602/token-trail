import type { StoryGraph } from "@token-trail/shared/story-graph";
import { SPEED_UP } from "../config";
import { createBoard, step, turn, type Board, type Direction, type Grid, type Point } from "./board";
import { placeCards } from "./spawn";
import { currentNode, eatWord, startStory, type Gain, type Story } from "./story";

export type Phase = "ready" | "playing" | "paused" | "over";

/** A word that just left the snake's memory, shown for a moment where the tail was. */
export type ForgottenWord = { id: number; text: string; at: Point };

export type Round = {
  graph: StoryGraph;
  memoryLimit: number;
  board: Board;
  story: Story;
  phase: Phase;
  /** Counts steps, so the timer restarts after a step and not after a key press. */
  steps: number;
  gain: Gain | null;
  forgottenWords: ForgottenWord[];
};

export type RoundAction =
  | { type: "turn"; direction: Direction }
  | { type: "step" }
  | { type: "pause" }
  | { type: "resume" };

const SHOWN_FORGOTTEN_WORDS = 3;

function dealCards(graph: StoryGraph, story: Story, board: Board): Board {
  return placeCards(board, currentNode(graph, story).choices.length);
}

export function startRound(
  graph: StoryGraph,
  openingId: string,
  grid: Grid,
  memoryLimit: number,
): Round {
  const story = startStory(graph, openingId);
  return {
    graph,
    memoryLimit,
    story,
    board: dealCards(graph, story, createBoard(grid)),
    phase: "ready",
    steps: 0,
    gain: null,
    forgottenWords: [],
  };
}

export function roundReducer(round: Round, action: RoundAction): Round {
  switch (action.type) {
    case "turn":
      if (round.phase === "over") {
        return round;
      }
      return { ...round, phase: "playing", board: turn(round.board, action.direction) };
    case "pause":
      return round.phase === "playing" ? { ...round, phase: "paused" } : round;
    case "resume":
      return round.phase === "paused" ? { ...round, phase: "playing" } : round;
    case "step":
      return round.phase === "playing" ? advance(round) : round;
  }
}

function advance(round: Round): Round {
  const result = step(round.board, round.memoryLimit);
  const steps = round.steps + 1;
  if (result.type === "crashed") {
    return { ...round, steps, board: result.board, phase: "over" };
  }
  if (result.type === "moved") {
    return { ...round, steps, board: result.board };
  }

  const { story, gain } = eatWord(round.graph, round.story, result.choice, round.memoryLimit);
  const forgottenWords = result.forgotAt
    ? [
        ...round.forgottenWords,
        { id: story.forgotten, text: story.words[story.forgotten - 1], at: result.forgotAt },
      ].slice(-SHOWN_FORGOTTEN_WORDS)
    : round.forgottenWords;
  return {
    ...round,
    steps,
    story,
    gain,
    forgottenWords,
    phase: story.ended ? "over" : "playing",
    board: story.ended ? result.board : dealCards(round.graph, story, result.board),
  };
}

export function stepMs(baseMs: number, speedLevel: number): number {
  return baseMs * SPEED_UP ** speedLevel;
}
