import { describe, expect, it } from "vitest";
import { eatWord, startStory, storyText } from "../src/engine/story";
import { straightGraph } from "./testGraph";

const SAFE = 0;
const RISKY = 1;

function play(picks: number[], memoryLimit: number, length = 30) {
  const graph = straightGraph(length);
  return picks.reduce(
    (story, pick) => eatWord(graph, story, pick, memoryLimit).story,
    startStory(graph, "一"),
  );
}

describe("eatWord", () => {
  it("rewards the risky word with more points and more speed", () => {
    const safe = play([SAFE], 12);
    const risky = play([RISKY], 12);
    expect(risky.score).toBeGreaterThan(safe.score);
    expect(risky.speedLevel).toBe(1);
    expect(play([RISKY, SAFE], 12).speedLevel).toBe(0);
  });

  it("keeps forgotten words in the story and counts them", () => {
    const story = play(Array(14).fill(SAFE), 12);
    expect(story.words).toHaveLength(15);
    expect(story.forgotten).toBe(3);
    const { forgotten, remembered } = storyText(story);
    expect(forgotten).toBe("開頭一，安全0，安全1，");
    expect(remembered.startsWith("安全2。安全3，")).toBe(true);
  });

  it("ends the story on an ending word", () => {
    const story = play([SAFE, SAFE, 0], 12, 2);
    expect(story).toMatchObject({ ended: true, picks: [0, 0, 0] });
    expect(storyText(story).remembered).toBe("開頭一，安全0，安全1。（完）");
  });

  it("shows that an unfinished story stops midway", () => {
    expect(storyText(play([SAFE], 12)).remembered).toBe("開頭一，安全0⋯⋯");
  });
});
