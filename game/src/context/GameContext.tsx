import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createGameSession,
  markGameOver,
  processTokenEaten,
  type EatTokenResult,
} from "../services/gameSimulator";
import {
  createInitialFpsStats,
  updateFpsStats,
  type FpsStats,
} from "../utils/fpsStats";
import type { GameMode, GameSession, TokenFood } from "../types/game";

type GameContextValue = {
  session: GameSession | null;
  fpsStats: FpsStats;
  recordFps: (fps: number) => void;
  startSession: (mode: GameMode) => GameSession;
  eatToken: (food: TokenFood) => EatTokenResult | null;
  triggerGameOver: () => void;
  resetSession: () => void;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [fpsStats, setFpsStats] = useState(createInitialFpsStats);

  const recordFps = useCallback((fps: number) => {
    setFpsStats((current) => updateFpsStats(current, fps));
  }, []);

  const startSession = useCallback(
    (mode: GameMode): GameSession => {
      const next = createGameSession(mode);
      setSession(next);
      return next;
    },
    [],
  );

  const eatToken = useCallback(
    (food: TokenFood): EatTokenResult | null => {
      if (!session || session.status !== "PLAYING") {
        return null;
      }
      const result = processTokenEaten(session, food);
      setSession(result.session);
      return result;
    },
    [session],
  );

  const triggerGameOver = useCallback(() => {
    setSession((current) => (current ? markGameOver(current) : current));
  }, []);

  const resetSession = useCallback(() => {
    setSession(null);
    setFpsStats(createInitialFpsStats());
  }, []);

  const value = useMemo(
    () => ({
      session,
      fpsStats,
      recordFps,
      startSession,
      eatToken,
      triggerGameOver,
      resetSession,
    }),
    [
      session,
      fpsStats,
      recordFps,
      startSession,
      eatToken,
      triggerGameOver,
      resetSession,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within GameProvider");
  }
  return context;
}
