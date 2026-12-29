import { CARD_CELLS } from "../config";

export type Point = { x: number; y: number };
export type Direction = "up" | "down" | "left" | "right";
export type Grid = { cols: number; rows: number };

/** A word lying on the board. `x` is its leftmost cell; `choice` is its index in the story node. */
export type Card = Point & { choice: number };

export type Board = {
  grid: Grid;
  /** Oldest word first, head last. */
  snake: Point[];
  direction: Direction;
  /** Turns waiting for the next steps, so two quick key presses both count. */
  turns: Direction[];
  cards: Card[];
};

export type StepResult =
  | { type: "moved"; board: Board }
  | { type: "ate"; board: Board; choice: number; forgotAt: Point | null }
  | { type: "crashed"; board: Board };

const DELTA: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const MAX_WAITING_TURNS = 2;

export function createBoard(grid: Grid): Board {
  return {
    grid,
    snake: [{ x: Math.floor(grid.cols / 2), y: Math.floor(grid.rows / 2) }],
    direction: "right",
    turns: [],
    cards: [],
  };
}

export function headOf(board: Board): Point {
  return board.snake[board.snake.length - 1];
}

export function cardCovers(card: Point, point: Point): boolean {
  return point.y === card.y && point.x >= card.x && point.x < card.x + CARD_CELLS;
}

/** Queues a turn. A snake with a body cannot turn straight back into itself. */
export function turn(board: Board, direction: Direction): Board {
  const last = board.turns[board.turns.length - 1] ?? board.direction;
  const backwards = board.snake.length > 1 && OPPOSITE[last] === direction;
  if (backwards || direction === last || board.turns.length >= MAX_WAITING_TURNS) {
    return board;
  }
  return { ...board, turns: [...board.turns, direction] };
}

/** Moves the snake one cell. Eating a card adds one segment, up to `memoryLimit`. */
export function step(board: Board, memoryLimit: number): StepResult {
  const [direction = board.direction, ...turns] = board.turns;
  const moving = { ...board, direction, turns };
  const head = headOf(board);
  const next = { x: head.x + DELTA[direction].x, y: head.y + DELTA[direction].y };
  const card = board.cards.find((candidate) => cardCovers(candidate, next));

  const tailMoves = !card || board.snake.length >= memoryLimit;
  const body = tailMoves ? board.snake.slice(1) : board.snake;
  const hitsWall =
    next.x < 0 || next.y < 0 || next.x >= board.grid.cols || next.y >= board.grid.rows;
  if (hitsWall || body.some((cell) => cell.x === next.x && cell.y === next.y)) {
    return { type: "crashed", board: moving };
  }

  const snake = [...body, next];
  if (!card) {
    return { type: "moved", board: { ...moving, snake } };
  }
  return {
    type: "ate",
    board: { ...moving, snake, cards: [] },
    choice: card.choice,
    forgotAt: tailMoves ? board.snake[0] : null,
  };
}
