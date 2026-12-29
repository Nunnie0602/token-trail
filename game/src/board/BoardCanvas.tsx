import { useEffect, useRef } from "react";
import type { ForgottenWord } from "../engine/round";
import { drawBoard, type BoardView } from "./drawBoard";

type BoardCanvasProps = BoardView & {
  cell: number;
  forgottenWords: ForgottenWord[];
};

export function BoardCanvas({ cell, forgottenWords, ...view }: BoardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { cols, rows } = view.board.grid;
  const width = cols * cell;
  const height = rows * cell;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }
    const pixelRatio = Math.max(2, window.devicePixelRatio);
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    drawBoard(ctx, view, cell, pixelRatio);
  });

  return (
    <div className="board" style={{ width, height }}>
      <canvas ref={canvasRef} style={{ width, height }} role="img" aria-label="遊戲地圖" />
      {forgottenWords.map((word) => (
        <span
          key={word.id}
          className="forgotten-word"
          style={{
            // Keep the label inside the board when the tail is near an edge.
            left: `clamp(6.5em, ${(word.at.x + 0.5) * cell}px, calc(100% - 6.5em))`,
            top: Math.max(cell, word.at.y * cell),
          }}
        >
          模型忘了「{word.text}」
        </span>
      ))}
    </div>
  );
}
