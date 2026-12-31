import { describe, expect, it } from "vitest";
import { cardCovers, createBoard, headOf, step, turn, type Board } from "../src/engine/board";

const LIMIT = 4;
const start = createBoard({ cols: 10, rows: 6 }); // head at (5, 3), facing right

function withSnake(...cells: [number, number][]): Board {
  return { ...start, snake: cells.map(([x, y]) => ({ x, y })) };
}

describe("step", () => {
  it("moves the whole snake one cell", () => {
    const result = step(withSnake([4, 3], [5, 3]), LIMIT);
    expect(result.type).toBe("moved");
    expect(result.board.snake).toEqual([
      { x: 5, y: 3 },
      { x: 6, y: 3 },
    ]);
  });

  it("grows after eating and reports the choice", () => {
    const result = step({ ...start, cards: [{ x: 6, y: 3, choice: 2 }] }, LIMIT);
    expect(result).toMatchObject({ type: "ate", choice: 2, forgotAt: null });
    expect(result.board.snake).toHaveLength(2);
    expect(result.board.cards).toEqual([]);
  });

  it("eats a card from any of its cells", () => {
    const card = { x: 2, y: 3, choice: 0 };
    expect(cardCovers(card, { x: 5, y: 3 })).toBe(true);
    expect(cardCovers(card, { x: 6, y: 3 })).toBe(false);
    const fromRight = { ...withSnake([6, 3]), direction: "left" as const, cards: [card] };
    expect(step(fromRight, LIMIT).type).toBe("ate");
  });

  it("drops the tail when the memory is full", () => {
    const full = { ...withSnake([2, 3], [3, 3], [4, 3], [5, 3]), cards: [{ x: 6, y: 3, choice: 0 }] };
    const result = step(full, LIMIT);
    expect(result).toMatchObject({ type: "ate", forgotAt: { x: 2, y: 3 } });
    expect(result.board.snake).toHaveLength(LIMIT);
  });

  it("crashes into walls and into its own body", () => {
    expect(step(withSnake([9, 3]), LIMIT).type).toBe("crashed");
    const curled = withSnake([4, 2], [5, 2], [6, 2], [6, 3], [5, 3]);
    expect(step(turn({ ...curled, direction: "left" }, "up"), 9).type).toBe("crashed");
  });

  it("may follow its own tail, which moves away in the same step", () => {
    const square = withSnake([4, 2], [5, 2], [5, 3], [4, 3]);
    expect(step({ ...square, direction: "up" }, LIMIT).type).toBe("moved");
  });
});

describe("turn", () => {
  it("does not let a snake with a body reverse", () => {
    const snake = withSnake([4, 3], [5, 3]);
    expect(turn(snake, "left").turns).toEqual([]);
    expect(turn(start, "left").turns).toEqual(["left"]);
  });

  it("keeps two quick turns for the next two steps", () => {
    const quick = turn(turn(turn(withSnake([4, 3], [5, 3]), "up"), "left"), "down");
    expect(quick.turns).toEqual(["up", "left"]);
    const first = step(quick, LIMIT).board;
    expect(headOf(first)).toEqual({ x: 5, y: 2 });
    expect(headOf(step(first, LIMIT).board)).toEqual({ x: 4, y: 2 });
  });
});
