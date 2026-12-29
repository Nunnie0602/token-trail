import { Navigate, useNavigate } from "react-router-dom";
import { useGame } from "../context/GameContext";
import { ResultOverlay } from "../components/result/ResultOverlay";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { MAX_SNAKE_LENGTH } from "../engine/constants";
import { decodePersonality } from "../utils/personalityDecoder";
import type { GameSession } from "../types/game";

function isTerminalStatus(status: GameSession["status"]): boolean {
  return status === "ENDED" || status === "COLLISION_FAILED";
}

export function ResultPage() {
  const navigate = useNavigate();
  const { session, fpsStats, resetSession, startSession } = useGame();

  if (!session || !isTerminalStatus(session.status)) {
    return <Navigate to="/" replace />;
  }

  const personality = decodePersonality(session.chosenProbs);
  const completionType = session.status === "ENDED" ? "eos" : "collision";

  return (
    <div className="game-layout">
      <Header
        score={session.score}
        contextLength={Math.min(session.contextTokens.length, MAX_SNAKE_LENGTH)}
        mode={session.mode}
        model={session.model}
      />
      <main className="result-page-main">
        <ResultOverlay
          session={session}
          completionType={completionType}
          personalityType={personality.type}
          personalityDescription={personality.description}
          onRetry={() => {
            const { mode, model } = session;
            resetSession();
            startSession(mode, model);
            navigate("/game", { state: { mode, model }, replace: true });
          }}
        />
      </main>
      <Footer fpsStats={fpsStats} model={session.model} />
    </div>
  );
}
