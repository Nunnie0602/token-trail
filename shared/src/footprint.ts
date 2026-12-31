/** What the leaderboard API and the game say to each other. */

export type NewFootprint = {
  nickname: string;
  openingId: string;
  /** The index of every choice taken, so the score can be computed again. */
  picks: number[];
  score: number;
};

export type TopFootprint = {
  id: number;
  nickname: string;
  score: number;
  /** Milliseconds since 1970, UTC. */
  createdAt: number;
};

export type LeftFootprint = {
  id: number;
  /** The place among all footprints of this month. */
  rank: number;
  /** This month's best, at most ten. */
  top: TopFootprint[];
};

export type FootprintError =
  | "not_found"
  | "forbidden"
  | "invalid_footprint"
  | "score_mismatch"
  | "too_many_footprints";
