const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000;

/** The first moment of the current month in Taiwan, which has no daylight saving time. */
export function startOfMonth(now: number): number {
  const local = new Date(now + TAIWAN_OFFSET_MS);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth()) - TAIWAN_OFFSET_MS;
}
