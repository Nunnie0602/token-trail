import { useEffect, useRef, useState } from "react";
import type { TopFootprint } from "@token-trail/shared/footprint";
import { drawNickname, MAX_REDRAWS } from "@token-trail/shared/nickname";
import type { Story } from "../engine/story";
import { leaveFootprint } from "./leaveFootprint";

export type SavedFootprint = { own: TopFootprint; rank: number; top: TopFootprint[] };

type NicknameCardProps = {
  story: Story;
  onSaved: (saved: SavedFootprint) => void;
};

/** The name can only be drawn, never typed, so nothing on the leaderboard needs moderation. */
export function NicknameCard({ story, onSaved }: NicknameCardProps) {
  const [nickname, setNickname] = useState(drawNickname);
  const [redraws, setRedraws] = useState(MAX_REDRAWS);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const sendRef = useRef<HTMLButtonElement>(null);

  useEffect(() => sendRef.current?.focus(), []);

  function redraw() {
    setNickname(drawNickname());
    setRedraws(redraws - 1);
    if (redraws === 1) {
      // The button is about to be disabled and would lose the focus.
      sendRef.current?.focus();
    }
  }

  async function send() {
    setSending(true);
    setError("");
    const { openingId, picks, score } = story;
    const result = await leaveFootprint({ nickname, openingId, picks, score });
    if (result.ok) {
      const { id, rank, top } = result.footprint;
      onSaved({ own: { id, nickname, score, createdAt: Date.now() }, rank, top });
    } else {
      setSending(false);
      setError(result.message);
    }
  }

  return (
    <section className="nickname-card">
      <h2>你抽到的名字</h2>
      <p className="nickname" aria-live="polite">
        {nickname}
      </p>
      <div className="actions">
        <button type="button" className="primary" ref={sendRef} disabled={sending} onClick={send}>
          {sending ? "送出中" : "用這個名字留下足跡"}
        </button>
        <button type="button" disabled={sending || redraws === 0} onClick={redraw}>
          {redraws > 0 ? `換一個（剩 ${redraws} 次）` : "不能再換了"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="note">會公開名字、分數和日期，下個月重新排名。</p>
    </section>
  );
}
