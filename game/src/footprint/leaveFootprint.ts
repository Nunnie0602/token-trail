import type { FootprintError, LeftFootprint, NewFootprint } from "@token-trail/shared/footprint";

/** Not set in a build without a leaderboard. The game then hides everything about it. */
export const FOOTPRINTS_URL: string | undefined = import.meta.env.VITE_FOOTPRINTS_URL;

const TIMEOUT_MS = 10_000;

const MESSAGES: Partial<Record<FootprintError, string>> = {
  too_many_footprints: "送得太頻繁了，請稍後再送。每分鐘 1 個，每天最多 10 個。",
  score_mismatch: "故事剛更新過，這一局沒辦法上榜。請重新整理頁面，再玩一局。",
};
const FAILED = "沒有送出，請檢查網路後再試一次。";

export type LeaveResult =
  | { ok: true; footprint: LeftFootprint }
  | { ok: false; message: string };

export async function leaveFootprint(footprint: NewFootprint): Promise<LeaveResult> {
  try {
    const response = await fetch(`${FOOTPRINTS_URL}/footprints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(footprint),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await response.json();
    if (response.ok) {
      return { ok: true, footprint: body as LeftFootprint };
    }
    return { ok: false, message: MESSAGES[(body as { error: FootprintError }).error] ?? FAILED };
  } catch {
    return { ok: false, message: FAILED };
  }
}
