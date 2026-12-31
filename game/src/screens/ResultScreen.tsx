import { useEffect, useRef } from "react";
import { storyText, type Story } from "../engine/story";

type ResultScreenProps = {
  story: Story;
  onReplay: () => void;
  onHome: () => void;
};

export function ResultScreen({ story, onReplay, onHome }: ResultScreenProps) {
  const replayRef = useRef<HTMLButtonElement>(null);
  const { forgotten, remembered } = storyText(story);

  useEffect(() => replayRef.current?.focus({ preventScroll: true }), []);

  return (
    <main className="result">
      <h1>{story.ended ? "故事完成" : "撞到了，故事停在這裡"}</h1>
      <p className="score">
        {story.score}
        <small>分</small>
      </p>
      <p className="story" tabIndex={0}>
        {forgotten && <s>{forgotten}</s>}
        {remembered}
      </p>
      <p className="note">
        {forgotten && "劃掉的灰字是模型已經忘掉的段落。"}
        {!story.ended && "吃到結尾的詞才能留下足跡。"}
      </p>
      <div className="actions">
        <button type="button" className="primary" ref={replayRef} onClick={onReplay}>
          再玩一局
        </button>
        <button type="button" onClick={onHome}>
          換個開頭
        </button>
        {story.ended && (
          <button type="button" disabled>
            留下足跡（即將開放）
          </button>
        )}
      </div>
    </main>
  );
}
