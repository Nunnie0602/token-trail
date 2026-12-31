import { useEffect, useRef, useState } from "react";
import { storyText, type Story } from "../engine/story";
import { Leaderboard } from "../footprint/Leaderboard";
import { FOOTPRINTS_URL } from "../footprint/leaveFootprint";
import { NicknameCard, type SavedFootprint } from "../footprint/NicknameCard";

type ResultScreenProps = {
  story: Story;
  onReplay: () => void;
  onHome: () => void;
};

export function ResultScreen({ story, onReplay, onHome }: ResultScreenProps) {
  const replayRef = useRef<HTMLButtonElement>(null);
  const [isNaming, setIsNaming] = useState(false);
  const [saved, setSaved] = useState<SavedFootprint | null>(null);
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
        {!story.ended && FOOTPRINTS_URL && "吃到結尾的詞才能留下足跡。"}
      </p>
      <div className="actions">
        <button
          type="button"
          className={isNaming && !saved ? undefined : "primary"}
          ref={replayRef}
          onClick={onReplay}
        >
          再玩一局
        </button>
        <button type="button" onClick={onHome}>
          換個開頭
        </button>
        {story.ended && FOOTPRINTS_URL && !isNaming && (
          <button type="button" onClick={() => setIsNaming(true)}>
            留下足跡
          </button>
        )}
      </div>
      {isNaming && !saved && <NicknameCard story={story} onSaved={setSaved} />}
      {saved && <Leaderboard {...saved} />}
    </main>
  );
}
