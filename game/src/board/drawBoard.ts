import type { StoryNode } from "@token-trail/shared/story-graph";
import { CARD_CELLS } from "../config";
import type { Board, Direction } from "../engine/board";

const INK = "#1a1a1a";
const CRASHED = "#c2255c";
const FONT = '"Segoe UI","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

const FACING: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export type BoardView = {
  board: Board;
  node: StoryNode;
  memoryLimit: number;
  showOdds: boolean;
  crashed: boolean;
};

/** The older the word, the paler its segment, until it is forgotten. The newest has age 0. */
export function segmentColor(age: number, memoryLimit: number): string {
  return `hsl(60 4% ${28 + (age / Math.max(1, memoryLimit - 1)) * 48}%)`;
}

function setFont(ctx: CanvasRenderingContext2D, size: number, bold = false): void {
  ctx.font = `${bold ? "600 " : ""}${size}px ${FONT}`;
}

function drawGrid(ctx: CanvasRenderingContext2D, { grid }: Board, cell: number): void {
  const width = grid.cols * cell;
  const height = grid.rows * cell;
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#e8e8e3";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < grid.cols; x += 1) {
    ctx.moveTo(x * cell, 0);
    ctx.lineTo(x * cell, height);
  }
  for (let y = 1; y < grid.rows; y += 1) {
    ctx.moveTo(0, y * cell);
    ctx.lineTo(width, y * cell);
  }
  ctx.stroke();
}

function drawCards(ctx: CanvasRenderingContext2D, view: BoardView, cell: number): void {
  for (const card of view.board.cards) {
    const { text, prob } = view.node.choices[card.choice];
    const x = card.x * cell + 1.5;
    const y = card.y * cell + 1.5;
    const width = CARD_CELLS * cell - 3;
    const height = cell - 3;
    const odds = `${Math.max(1, Math.round(prob * 100))}%`;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, width, height);
    if (view.showOdds) {
      ctx.fillStyle = "#dcdcd4";
      ctx.fillRect(x, y, width * prob, height);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, width, height);

    // The largest size at which the word and its percentage fit on the card.
    let size = Math.min(19, cell * 0.5);
    for (; size > 8; size -= 0.5) {
      setFont(ctx, size * 0.82, true);
      const oddsWidth = view.showOdds ? ctx.measureText(odds).width + 5 : 0;
      setFont(ctx, size);
      if (ctx.measureText(text).width + oddsWidth <= width - 9) {
        break;
      }
    }
    const middle = y + height / 2 + 0.5;
    ctx.fillStyle = INK;
    ctx.textAlign = view.showOdds ? "left" : "center";
    ctx.fillText(text, view.showOdds ? x + 4 : x + width / 2, middle);
    if (view.showOdds) {
      setFont(ctx, size * 0.82, true);
      ctx.textAlign = "right";
      ctx.fillText(odds, x + width - 4, middle);
    }
  }
}

function drawSnake(ctx: CanvasRenderingContext2D, view: BoardView, cell: number): void {
  const { snake, direction } = view.board;
  snake.forEach((segment, index) => {
    const isHead = index === snake.length - 1;
    ctx.fillStyle = segmentColor(snake.length - 1 - index, view.memoryLimit);
    if (isHead) {
      ctx.fillStyle = view.crashed ? CRASHED : INK;
    }
    ctx.fillRect(segment.x * cell + 1, segment.y * cell + 1, cell - 2, cell - 2);
    if (!isHead) {
      return;
    }
    const [dx, dy] = FACING[direction];
    const centerX = (segment.x + 0.5) * cell;
    const centerY = (segment.y + 0.5) * cell;
    ctx.fillStyle = "#ffffff";
    for (const side of [-0.2, 0.2]) {
      ctx.beginPath();
      ctx.arc(
        centerX + (dx * 0.2 + dy * side) * cell,
        centerY + (dy * 0.2 + dx * side) * cell,
        cell * 0.09,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  });
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  view: BoardView,
  cell: number,
  pixelRatio: number,
): void {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.textBaseline = "middle";
  drawGrid(ctx, view.board, cell);
  drawCards(ctx, view, cell);
  drawSnake(ctx, view, cell);
}
