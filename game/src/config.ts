/** How many words the snake can hold. Words beyond this are forgotten from the tail. */
export const MEMORY_LIMIT = 12;

/** Time per step at speed level 0. Phones get more time because the board is narrower. */
export const STEP_MS = 210;
export const PHONE_EXTRA_MS = 40;

/** Each speed level shortens the step to this share of the previous level. */
export const SPEED_UP = 0.87;

/** A word card covers this many cells, and touching any of them eats it. */
export const CARD_CELLS = 4;

export const DESKTOP_GRID = { cols: 24, rows: 13 };
export const PHONE_COLS = 11;
export const PHONE_ROWS = { min: 12, max: 18 };
