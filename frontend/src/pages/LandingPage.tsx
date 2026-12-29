import { useNavigate } from "react-router-dom";
import type { GameMode } from "../types/game";

const MODE: GameMode = "classic";

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-page">
      <header className="landing-header">
        <p className="brand-mark">nc_</p>
        <h1>Token Trail</h1>
        <p className="landing-subtitle">
          Visualizing LLM Decoding Through Interactive Gameplay
        </p>
      </header>

      <button
        type="button"
        className="start-button"
        onClick={() => navigate("/game", { state: { mode: MODE } })}
      >
        Start Game
      </button>
    </div>
  );
}
