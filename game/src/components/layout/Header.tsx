import { Link } from "react-router-dom";
import type { GameMode } from "../../types/game";
import { MAX_SNAKE_LENGTH } from "../../engine/constants";

type HeaderProps = {
  score: number;
  contextLength: number;
  mode: GameMode;
};

const MODE_LABEL: Record<GameMode, string> = {
  classic: "CLASSIC",
};

export function Header({
  score,
  contextLength,
  mode,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-brand">
        <Link to="/" className="brand-mark">
          nc_
        </Link>
        <span className="header-title">TOKEN TRAIL: 準備好開始你的故事了嗎？</span>
      </div>
      <div className="header-stats">
        <span>SCORE: {String(score).padStart(5, "0")}</span>
        <span>
          CONTEXT: {String(contextLength).padStart(2, "0")}/{MAX_SNAKE_LENGTH}
        </span>
        <span>DECODING MODE: {MODE_LABEL[mode]}</span>
      </div>
    </header>
  );
}
