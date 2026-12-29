const NAME_PREFIXES = ["不願具名", "低調", "隱姓埋名"] as const;

// 暫時的名單：之後會換成「鄉鎮市區 + 棲地 + 台灣原生動物」暱稱產生器
const NATIVE_ANIMALS = [
  "台灣藍鵲",
  "石虎",
  "穿山甲",
  "台灣獼猴",
  "黃喉貂",
  "帝雉",
  "台灣黑熊",
  "櫻花鉤吻鮭",
] as const;

export const PLAYER_NAME_MAX_LENGTH = 15;

export function generateDefaultPlayerName(): string {
  const prefix =
    NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
  const animal =
    NATIVE_ANIMALS[Math.floor(Math.random() * NATIVE_ANIMALS.length)];
  return sanitizePlayerName(`${prefix}的${animal}`);
}

export function sanitizePlayerName(raw: string): string {
  const stripped = raw
    .replace(/[<>"'&]/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();

  return stripped.slice(0, PLAYER_NAME_MAX_LENGTH);
}
