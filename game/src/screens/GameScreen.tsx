import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { MAX_SPEED_LEVEL } from "@token-trail/shared/scoring";
import type { StoryGraph } from "@token-trail/shared/story-graph";
import { BoardCanvas } from "../board/BoardCanvas";
import {
  DESKTOP_GRID,
  MEMORY_LIMIT,
  PHONE_COLS,
  PHONE_EXTRA_MS,
  PHONE_ROWS,
  STEP_MS,
} from "../config";
import type { Direction, Grid } from "../engine/board";
import { roundReducer, startRound, stepMs } from "../engine/round";
import { currentNode, type Gain, type Story } from "../engine/story";
import { useControls } from "../engine/useControls";

const PHONE_QUERY = "(max-width: 600px)";
const TOUCH_QUERY = "(pointer: coarse)";
const STAGE_PADDING = 24;
/** Long enough to see what happened before the result screen takes over. */
const RESULT_DELAY_MS = 700;

type Size = { width: number; height: number };

function chooseGrid({ width, height }: Size, isPhone: boolean): Grid {
  if (!isPhone) {
    return DESKTOP_GRID;
  }
  const rows = Math.floor(height / (width / PHONE_COLS)) || PHONE_ROWS.min;
  return { cols: PHONE_COLS, rows: Math.min(PHONE_ROWS.max, Math.max(PHONE_ROWS.min, rows)) };
}

type GameScreenProps = {
  graph: StoryGraph;
  openingId: string;
  showOdds: boolean;
  onToggleOdds: () => void;
  onHome: () => void;
  onOver: (story: Story) => void;
};

function measure(stage: HTMLElement): Size {
  return {
    width: Math.max(1, stage.clientWidth - STAGE_PADDING),
    height: Math.max(1, stage.clientHeight - STAGE_PADDING),
  };
}

/** Measures the free space first, because the number of rows on a phone depends on it. */
export function GameScreen(props: GameScreenProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);

  useLayoutEffect(() => setSize(measure(stageRef.current!)), []);

  if (size) {
    return <Round {...props} initialSize={size} />;
  }
  return (
    <main className="game">
      <div className="game-head" />
      <div className="stage" ref={stageRef} />
      <div className="memory" />
    </main>
  );
}

function Round({
  graph,
  openingId,
  showOdds,
  onToggleOdds,
  onHome,
  onOver,
  initialSize,
}: GameScreenProps & { initialSize: Size }) {
  const [size, setSize] = useState(initialSize);
  const [isPhone] = useState(() => window.matchMedia(PHONE_QUERY).matches);
  const [round, dispatch] = useReducer(roundReducer, null, () =>
    startRound(graph, openingId, chooseGrid(initialSize, isPhone), MEMORY_LIMIT),
  );
  const { board, story, phase, steps } = round;
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => stageRef.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    const fitStage = () => setSize(measure(stageRef.current!));
    window.addEventListener("resize", fitStage);
    return () => window.removeEventListener("resize", fitStage);
  }, []);

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }
    const baseMs = STEP_MS + (isPhone ? PHONE_EXTRA_MS : 0);
    const timer = setTimeout(
      () => dispatch({ type: "step" }),
      stepMs(baseMs, story.speedLevel),
    );
    return () => clearTimeout(timer);
  }, [phase, steps, story.speedLevel, isPhone]);

  useEffect(() => {
    if (phase !== "over") {
      return;
    }
    const timer = setTimeout(() => onOver(story), RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, story, onOver]);

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) {
        dispatch({ type: "pause" });
      }
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);

  const onTurn = useCallback(
    (direction: Direction) => dispatch({ type: "turn", direction }),
    [],
  );
  const onTogglePause = useCallback(
    () => dispatch({ type: phase === "paused" ? "resume" : "pause" }),
    [phase],
  );
  const swipe = useControls({ onTurn, onTogglePause });

  const cell = Math.min(size.width / board.grid.cols, size.height / board.grid.rows);
  const crashed = phase === "over" && !story.ended;

  return (
    <main className="game">
      <header className="game-head">
        <div className="stats">
          <span>分數 {story.score}</span>
          <span>
            記憶 {board.snake.length}/{MEMORY_LIMIT}
          </span>
          <SpeedMeter level={story.speedLevel} />
          <span className="gain" role="status">
            {statusText(phase, crashed, round.gain)}
          </span>
        </div>
        <div className="tools">
          <button type="button" onClick={onHome}>
            返回首頁
          </button>
          <button type="button" aria-pressed={showOdds} onClick={onToggleOdds}>
            機率：{showOdds ? "開" : "關"}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            disabled={phase === "ready" || phase === "over"}
          >
            {phase === "paused" ? "繼續" : "暫停"}
          </button>
        </div>
      </header>
      <div className="stage" ref={stageRef} tabIndex={-1} {...swipe}>
        <BoardCanvas
          board={board}
          node={currentNode(graph, story)}
          memoryLimit={MEMORY_LIMIT}
          showOdds={showOdds}
          crashed={crashed}
          cell={cell}
          forgottenWords={round.forgottenWords}
        />
      </div>
      {phase === "ready" ? <StartHint opening={story.words[0]} /> : <Memory story={story} />}
    </main>
  );
}

function statusText(phase: string, crashed: boolean, gain: Gain | null): string {
  if (phase === "paused") {
    return "暫停中";
  }
  if (phase === "over") {
    return crashed ? "撞到了" : "故事完成";
  }
  if (!gain) {
    return "";
  }
  const speed = { [-1]: " 回穩", 0: "", 1: " 加速" }[gain.speedChange];
  return `+${gain.points}${speed}`;
}

function SpeedMeter({ level }: { level: number }) {
  const levels = MAX_SPEED_LEVEL + 1;
  return (
    <span className="speed" role="img" aria-label={`速度 ${level + 1}/${levels}`}>
      速度
      {Array.from({ length: levels }, (_, index) => (
        <i key={index} className={index <= level ? "on" : undefined} />
      ))}
    </span>
  );
}

function StartHint({ opening }: { opening: string }) {
  const how = window.matchMedia(TOUCH_QUERY).matches ? "滑動" : "按方向鍵或滑動";
  return (
    <div className="memory start-hint">
      {how}開始：{opening}⋯⋯
    </div>
  );
}

function Memory({ story }: { story: Story }) {
  return (
    <div className="memory">
      <p className="forgot">
        <b>忘了 {story.forgotten} 段</b>
        <span>
          <bdi>{story.words.slice(0, story.forgotten).join("，")}</bdi>
        </span>
      </p>
      <p className="remembers">
        <b>記得</b>
        <span>{story.words.slice(story.forgotten).join("，")}</span>
      </p>
    </div>
  );
}
