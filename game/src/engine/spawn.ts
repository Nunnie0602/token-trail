import { CARD_CELLS } from "../config";
import { cardCovers, headOf, type Board, type Card, type Point } from "./board";

/** From the ideal spot to anything that fits, for boards that are getting full. */
const RULES = [
  { rowGap: 2, keepFromHead: true },
  { rowGap: 1, keepFromHead: true },
  { rowGap: 1, keepFromHead: false },
];

function nearHead(spot: Point, head: Point): boolean {
  return (
    Math.abs(spot.y - head.y) < 2 &&
    spot.x < head.x + CARD_CELLS &&
    spot.x + CARD_CELLS > head.x - 3
  );
}

/** Places `count` cards on free cells, never on the snake and never touching each other. */
export function placeCards(board: Board, count: number, random = Math.random): Board {
  const free: Point[] = [];
  for (let y = 0; y < board.grid.rows; y += 1) {
    for (let x = 0; x <= board.grid.cols - CARD_CELLS; x += 1) {
      if (!board.snake.some((cell) => cardCovers({ x, y }, cell))) {
        free.push({ x, y });
      }
    }
  }

  const cards: Card[] = [];
  for (let choice = 0; choice < count; choice += 1) {
    for (const rule of RULES) {
      const spots = free.filter(
        (spot) =>
          !(rule.keepFromHead && nearHead(spot, headOf(board))) &&
          !cards.some(
            (card) =>
              Math.abs(card.y - spot.y) < rule.rowGap &&
              Math.abs(card.x - spot.x) <= CARD_CELLS,
          ),
      );
      if (spots.length > 0) {
        cards.push({ ...spots[Math.floor(random() * spots.length)], choice });
        break;
      }
    }
  }
  return { ...board, cards };
}
