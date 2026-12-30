import { useEffect, useRef } from "react";
import type { TopFootprint } from "@token-trail/shared/footprint";
import type { SavedFootprint } from "./NicknameCard";

const dayFormat = new Intl.DateTimeFormat("zh-TW", {
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Taipei",
});

export function Leaderboard({ own, rank, top }: SavedFootprint) {
  const rankRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => rankRef.current?.focus(), []);

  return (
    <section className="leaderboard">
      <p className="rank" ref={rankRef} tabIndex={-1}>
        這一局是本月第 {rank} 名
      </p>
      <h2>本月前 10 名</h2>
      <ol>
        {top.map((footprint, index) => (
          <Row
            key={footprint.id}
            place={index + 1}
            footprint={footprint}
            isOwn={footprint.id === own.id}
          />
        ))}
        {rank > top.length && <Row place={rank} footprint={own} isOwn />}
      </ol>
    </section>
  );
}

type RowProps = { place: number; footprint: TopFootprint; isOwn: boolean };

function Row({ place, footprint, isOwn }: RowProps) {
  return (
    <li className={isOwn ? "own" : undefined}>
      <span>{place}</span>
      <span>{footprint.nickname}</span>
      <b>{footprint.score} 分</b>
      <time dateTime={new Date(footprint.createdAt).toISOString()}>
        {dayFormat.format(footprint.createdAt)}
      </time>
    </li>
  );
}
