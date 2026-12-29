import { useEffect, useRef } from "react";
import type { ForgottenWord } from "../engine/round";
import { drawBoard, type BoardView } from "./drawBoard";

type BoardCanvasProps = BoardView & {
  cell: number;
  forgottenWord: ForgottenWord | null;
};

export function BoardCanvas({ cell, forgottenWord, ...view }: BoardCanvasProps) {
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
      {forgottenWord && (
        <span
          key={forgottenWord.id}
          className="forgotten-word"
          style={{
            // Keep the label inside the board when the tail is near an edge.
            left: `clamp(6.5em, ${(forgottenWord.at.x + 0.5) * cell}px, calc(100% - 6.5em))`,
            top: Math.max(cell, forgottenWord.at.y * cell),
          }}
        >
          模型忘了「{forgottenWord.text}」
        </span>
      )}
    </div>
  );
}
