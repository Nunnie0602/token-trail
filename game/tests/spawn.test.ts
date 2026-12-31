import { MAX_CHOICES } from "@token-trail/shared/story-graph-schema";
import { describe, expect, it } from "vitest";
import { CARD_CELLS } from "../src/config";
import { cardCovers, createBoard, type Board } from "../src/engine/board";
import { placeCards } from "../src/engine/spawn";

function expectValid(board: Board, count: number) {
  expect(board.cards.map((card) => card.choice)).toEqual([...Array(count).keys()]);
  for (const card of board.cards) {
    expect(card.x).toBeGreaterThanOrEqual(0);
    expect(card.x + CARD_CELLS).toBeLessThanOrEqual(board.grid.cols);
    expect(board.snake.some((cell) => cardCovers(card, cell))).toBe(false);
    for (const other of board.cards) {
      const overlaps = other.y === card.y && Math.abs(other.x - card.x) < CARD_CELLS;
      expect(other !== card && overlaps).toBe(false);
    }
  }
}

describe("placeCards", () => {
  it("places every card inside the board, off the snake and apart", () => {
    for (let run = 0; run < 200; run += 1) {
      expectValid(placeCards(createBoard({ cols: 24, rows: 13 }), MAX_CHOICES), MAX_CHOICES);
    }
  });

  it("still fits five cards on the smallest phone board with a long snake", () => {
    const board = createBoard({ cols: 11, rows: 12 });
    const snake = Array.from({ length: 20 }, (_, index) => ({
      x: index < 11 ? index : 21 - index,
      y: index < 11 ? 5 : 6,
    }));
    for (let run = 0; run < 200; run += 1) {
      expectValid(placeCards({ ...board, snake }, MAX_CHOICES), MAX_CHOICES);
    }
  });
});
