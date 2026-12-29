import { startOfMonth } from "./month.ts";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MAX_PER_MINUTE = 1;
const MAX_PER_DAY = 10;
const TOP_SIZE = 10;

export type NewFootprint = {
  nickname: string;
  score: number;
  path: string;
  source: string;
};

export type TopFootprint = { id: number; nickname: string; score: number; createdAt: number };

/** Saves a footprint and returns its id, or null when the sender has reached the rate limit. */
export async function addFootprint(
  db: D1Database,
  footprint: NewFootprint,
  now: number,
): Promise<number | null> {
  // Counting and saving in one statement leaves no gap for two requests at once.
  const row = await db
    .prepare(
      `INSERT INTO footprints (nickname, score, path, created_at, source)
       SELECT ?1, ?2, ?3, ?4, ?5
       WHERE (SELECT COUNT(*) FROM footprints WHERE source = ?5 AND created_at > ?6) < ?7
         AND (SELECT COUNT(*) FROM footprints WHERE source = ?5 AND created_at > ?8) < ?9
       RETURNING id`,
    )
    .bind(
      footprint.nickname,
      footprint.score,
      footprint.path,
      now,
      footprint.source,
      now - MINUTE_MS,
      MAX_PER_MINUTE,
      now - DAY_MS,
      MAX_PER_DAY,
    )
    .first<{ id: number }>();
  return row?.id ?? null;
}

/** This month's best footprints. Of two equal scores the earlier one comes first. */
export async function topFootprints(db: D1Database, now: number): Promise<TopFootprint[]> {
  const { results } = await db
    .prepare(
      `SELECT id, nickname, score, created_at AS createdAt FROM footprints
       WHERE created_at >= ?1 ORDER BY score DESC, id LIMIT ?2`,
    )
    .bind(startOfMonth(now), TOP_SIZE)
    .all<TopFootprint>();
  return results;
}

/** The place of a new footprint among all of this month, in the order of topFootprints. */
export async function rankOf(db: D1Database, score: number, now: number): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS ahead FROM footprints WHERE created_at >= ?1 AND score >= ?2")
    .bind(startOfMonth(now), score)
    .first<{ ahead: number }>();
  return row!.ahead;
}

/** Returns whether there was such a footprint. */
export async function removeFootprint(db: D1Database, id: number): Promise<boolean> {
  const { meta } = await db.prepare("DELETE FROM footprints WHERE id = ?1").bind(id).run();
  return meta.changes > 0;
}
