import { useCallback, useEffect, useState } from "react";
import type { StoryGraph } from "@token-trail/shared/story-graph";
import type { Story } from "./engine/story";
import { loadStoryGraph } from "./loadStoryGraph";
import { GameScreen } from "./screens/GameScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { ResultScreen } from "./screens/ResultScreen";

type Screen =
  | { name: "home" }
  | { name: "game"; openingId: string; round: number }
  | { name: "result"; story: Story };

export default function App() {
  const [graph, setGraph] = useState<StoryGraph | null>(null);
  const [failed, setFailed] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [showOdds, setShowOdds] = useState(true);

  useEffect(() => {
    loadStoryGraph().then(setGraph, () => setFailed(true));
  }, []);

  /** The only way into a round. A new key gives the game screen fresh state every time. */
  const startRound = useCallback((openingId: string) => {
    setScreen((current) => ({
      name: "game",
      openingId,
      round: current.name === "game" ? current.round + 1 : 0,
    }));
  }, []);
  const goHome = useCallback(() => setScreen({ name: "home" }), []);
  const showResult = useCallback((story: Story) => setScreen({ name: "result", story }), []);
  const toggleOdds = useCallback(() => setShowOdds((shown) => !shown), []);

  if (failed) {
    return <p className="message">故事載入失敗，請重新整理頁面。</p>;
  }
  if (!graph) {
    return <p className="message">故事載入中⋯⋯</p>;
  }
  switch (screen.name) {
    case "home":
      return <HomeScreen openings={graph.openings} onStart={startRound} />;
    case "game":
      return (
        <GameScreen
          key={screen.round}
          graph={graph}
          openingId={screen.openingId}
          showOdds={showOdds}
          onToggleOdds={toggleOdds}
          onHome={goHome}
          onOver={showResult}
        />
      );
    case "result":
      return (
        <ResultScreen
          story={screen.story}
          onReplay={() => startRound(screen.story.openingId)}
          onHome={goHome}
        />
      );
  }
}
