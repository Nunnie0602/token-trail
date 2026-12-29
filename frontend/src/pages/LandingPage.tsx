import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { GameMode, ModelProfile } from "../types/game";

const MODE: GameMode = "classic";

export function LandingPage() {
  const navigate = useNavigate();
  const [model, setModel] = useState<ModelProfile>("qwen");

  return (
    <div className="landing-page">
      <header className="landing-header">
        <p className="brand-mark">nc_</p>
        <h1>Token Trail</h1>
        <p className="landing-subtitle">
          Visualizing LLM Decoding Through Interactive Gameplay
        </p>
      </header>

      <section className="model-select">
        <h2>解碼引擎（靜態模擬）</h2>
        <div className="model-grid">
          <button
            type="button"
            className={model === "qwen" ? "active" : ""}
            onClick={() => setModel("qwen")}
          >
            Qwen Mode
          </button>
          <button
            type="button"
            className={model === "gemini" ? "active" : ""}
            onClick={() => setModel("gemini")}
          >
            Gemini Mode
          </button>
        </div>
      </section>

      <button
        type="button"
        className="start-button"
        onClick={() => navigate("/game", { state: { mode: MODE, model } })}
      >
        Start Game
      </button>
    </div>
  );
}
