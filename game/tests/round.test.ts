import { describe, expect, it } from "vitest";
import { cardCovers, headOf, type Direction } from "../src/engine/board";
import { roundReducer, startRound, stepMs, type Round } from "../src/engine/round";
import { straightGraph } from "./testGraph";

const GRID = { cols: 24, rows: 13 };

/** Puts one card right in front of the head and steps onto it. */
function eat(round: Round, choice: number): Round {
  const head = headOf(round.board);
  const direction: Direction = head.x < GRID.cols - 5 && round.board.direction !== "left" ? "right" : "down";
  const front = direction === "right" ? { x: head.x + 1, y: head.y } : { x: head.x, y: head.y + 1 };
  const board = { ...round.board, cards: [{ ...front, choice }] };
  expect(cardCovers(board.cards[0], front)).toBe(true);
  return roundReducer(roundReducer({ ...round, board }, { type: "turn", direction }), { type: "step" });
}

describe("round", () => {
  it("waits for the first turn and stops while paused", () => {
    const ready = startRound(straightGraph(5), "一", GRID, 12);
    expect(roundReducer(ready, { type: "step" })).toBe(ready);
    const playing = roundReducer(ready, { type: "turn", direction: "up" });
    const paused = roundReducer(playing, { type: "pause" });
    expect(roundReducer(paused, { type: "step" })).toBe(paused);
    expect(roundReducer(paused, { type: "resume" }).phase).toBe("playing");
  });

  it("forgets the oldest word when the memory is full", () => {
    let round = startRound(straightGraph(20), "一", GRID, 3);
    for (let count = 0; count < 4; count += 1) {
      round = eat(round, 0);
    }
    expect(round.board.snake).toHaveLength(3);
    expect(round.story.forgotten).toBe(2);
    expect(round.forgottenWords.map((word) => word.text)).toEqual(["開頭一", "安全0"]);
  });

  it("is over after an ending word and after a crash", () => {
    const ended = eat(eat(startRound(straightGraph(1), "一", GRID, 12), 0), 0);
    expect(ended).toMatchObject({ phase: "over", story: { ended: true } });

    let crashed = roundReducer(startRound(straightGraph(5), "一", GRID, 12), { type: "turn", direction: "up" });
    for (let count = 0; count < GRID.rows; count += 1) {
      crashed = roundReducer({ ...crashed, board: { ...crashed.board, cards: [] } }, { type: "step" });
    }
    expect(crashed).toMatchObject({ phase: "over", story: { ended: false } });
  });

  it("steps faster at higher speed levels", () => {
    expect(stepMs(200, 0)).toBe(200);
    expect(stepMs(200, 4)).toBeLessThan(stepMs(200, 1));
  });
});
