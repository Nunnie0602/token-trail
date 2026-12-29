import { describe, expect, it } from "vitest";
import { MAX_SNAKE_LENGTH } from "../src/engine/constants";
import {
  createGameSession,
  processTokenEaten,
} from "../src/services/gameSimulator";
import { buildStoryText } from "../src/utils/storyBuilder";
import type { GameSession, TokenFood } from "../src/types/game";

function pickToken(tokens: TokenFood[], preferEos = false): TokenFood {
  if (preferEos) {
    const eos = tokens.find((token) => token.is_eos);
    if (eos) {
      return eos;
    }
  }
  const nonEos = tokens.filter((token) => !token.is_eos);
  if (nonEos.length === 0) {
    return tokens[0];
  }
  return nonEos.reduce((best, token) => (token.prob > best.prob ? token : best));
}

function playUntilEos(): GameSession {
  let session = createGameSession("classic");
  let guard = 0;

  while (session.status === "PLAYING" && guard < 60) {
    guard += 1;
    const token = pickToken(session.nextTokens, guard > 8);
    session = processTokenEaten(session, token).session;
  }

  return session;
}

function eatSyntheticTokens(count: number): GameSession {
  let session = createGameSession("classic");

  for (let index = 0; index < count; index += 1) {
    expect(session.contextTokens.length).toBeLessThanOrEqual(MAX_SNAKE_LENGTH);
    const token: TokenFood = {
      token_id: `SYN_${index}`,
      text: `片段${index}`,
      prob: 0.5,
    };
    session = processTokenEaten(session, token).session;
  }

  return session;
}

describe("E2E regression (simulated)", () => {
  it("P1-T14: classic mode plays to EOS with PRD narrative", () => {
    const session = playUntilEos();
    expect(session.status).toBe("ENDED");
    expect(session.storyPath.length).toBeGreaterThan(1);
    expect(session.chosenProbs.length).toBeGreaterThan(0);

    const story = buildStoryText(session.storyPath);
    expect(story).toMatch(/^[^，]+，.+?\.\.\.\.\.\.。$/);
    expect(story).not.toMatch(/在『/);
  });

  it("P1-T16: sliding window keeps context at 20 after eating 25 tokens", () => {
    const session = eatSyntheticTokens(25);
    expect(session.contextTokens).toHaveLength(MAX_SNAKE_LENGTH);
    expect(session.storyPath.length).toBeLessThanOrEqual(MAX_SNAKE_LENGTH + 1);
  });
});
