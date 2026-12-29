/** Points for eating the word that ends the story. It is not a rare word, so it earns no surprise. */
export const END_POINTS = 50;

/** The snake has speed levels 0 (calm) to 4 (fastest). */
export const MAX_SPEED_LEVEL = 4;

const BASE_POINTS = 10;
const RISKY_BELOW = 0.15;
const SAFE_FROM = 0.5;

/** The less likely the word, the more points: 78% is 14 points, 5% is 53. */
export function wordPoints(prob: number): number {
  return Math.round(BASE_POINTS - 10 * Math.log2(prob));
}

/** A risky word speeds the snake up one level, a safe word calms it down one level. */
export function nextSpeedLevel(level: number, prob: number): number {
  if (prob < RISKY_BELOW) {
    return Math.min(MAX_SPEED_LEVEL, level + 1);
  }
  if (prob >= SAFE_FROM) {
    return Math.max(0, level - 1);
  }
  return level;
}
