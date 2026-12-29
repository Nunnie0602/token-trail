import { applyD1Migrations, SELF } from "cloudflare:test";
import { env as workerEnv } from "cloudflare:workers";
import { replayScore } from "@token-trail/shared/replay";
import type { Choice, StoryGraph } from "@token-trail/shared/story-graph";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import storyGraph from "../../content/story-graph.json";
import type { Env } from "../src/index.ts";
import { startOfMonth } from "../src/month.ts";
import { topFootprints } from "../src/store.ts";

const env = workerEnv as unknown as Env & { MIGRATIONS: Parameters<typeof applyD1Migrations>[1] };
const graph = storyGraph as unknown as StoryGraph;
const URL = "https://api.test/footprints";
const NOW = Date.parse("2026-12-29T12:00:00Z");
const MINUTE = 60_000;

/** A real finished story: always the given choice, or the last one there is. */
function finishedStory(preferred: number) {
  const opening = graph.openings[0]!;
  const picks: number[] = [];
  for (let nodeId: string | null = opening.node; nodeId; ) {
    const choices: Choice[] = graph.nodes[nodeId]!.choices;
    const pick = Math.min(preferred, choices.length - 1);
    const choice: Choice = choices[pick]!;
    picks.push(pick);
    nodeId = choice.kind === "word" ? choice.next : null;
  }
  return {
    nickname: "三義淺山的石虎",
    openingId: opening.id,
    picks,
    score: replayScore(graph, opening.id, picks)!,
  };
}

const story = finishedStory(0);

function post(body: unknown, address = "192.0.2.1") {
  return SELF.fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": address },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function count() {
  const row = await env.FOOTPRINTS.prepare("SELECT COUNT(*) AS n FROM footprints").first<{ n: number }>();
  return row!.n;
}

function save(score: number, createdAt: number) {
  return env.FOOTPRINTS.prepare(
    "INSERT INTO footprints (nickname, score, path, created_at, source) VALUES ('x', ?, '{}', ?, 'x')",
  )
    .bind(score, createdAt)
    .run();
}

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  await applyD1Migrations(env.FOOTPRINTS, env.MIGRATIONS);
  await env.FOOTPRINTS.prepare("DELETE FROM footprints").run();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("leaving a footprint", () => {
  it("saves it and returns its rank and this month's top", async () => {
    await save(story.score + 1, NOW - MINUTE);
    const response = await post(story);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      rank: 2,
      top: [{ score: story.score + 1 }, { nickname: story.nickname, score: story.score, createdAt: NOW }],
    });
  });

  it("stores no address, only a hash of it", async () => {
    await post(story, "192.0.2.77");
    const row = await env.FOOTPRINTS.prepare("SELECT * FROM footprints").first();
    expect(Object.keys(row!).sort()).toEqual(["created_at", "id", "nickname", "path", "score", "source"]);
    expect(row!.source).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain("192.0.2.77");
  });

  it("rejects a changed score", async () => {
    const response = await post({ ...story, score: story.score + 1000 });
    expect(response.status).toBe(409);
    expect(await count()).toBe(0);
  });

  it("rejects changed paths, typed names and anything malformed", async () => {
    for (const body of [
      { ...story, picks: story.picks.slice(0, -1) },
      { ...story, picks: [...story.picks, 0] },
      { ...story, picks: [] },
      { ...story, openingId: "nowhere" },
      { ...story, nickname: "我是第一名" },
      { ...story, extra: true },
      "not json",
      `"${"x".repeat(5000)}"`,
    ]) {
      expect((await post(body)).status).toBe(400);
    }
    expect(await count()).toBe(0);
  });
});

describe("rate limit", () => {
  it("allows one per minute from one address", async () => {
    expect((await post(story)).status).toBe(201);
    expect((await post(story)).status).toBe(429);
    expect((await post(story, "192.0.2.2")).status).toBe(201);
    vi.setSystemTime(NOW + MINUTE);
    expect((await post(story)).status).toBe(201);
  });

  it("allows ten per day from one address", async () => {
    for (let index = 0; index < 10; index += 1) {
      vi.setSystemTime(NOW + index * MINUTE);
      expect((await post(story)).status).toBe(201);
    }
    vi.setSystemTime(NOW + 60 * MINUTE);
    expect((await post(story)).status).toBe(429);
    vi.setSystemTime(NOW + 24 * 60 * MINUTE);
    expect((await post(story)).status).toBe(201);
  });

  it("holds when requests arrive at the same moment", async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => post(story)));
    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
  });
});

describe("the top ten", () => {
  it("only counts this month in Taiwan", async () => {
    const start = Date.parse("2026-12-01T00:00:00+08:00");
    expect(startOfMonth(NOW)).toBe(start);
    expect(startOfMonth(Date.parse("2026-12-31T16:00:00Z"))).toBe(Date.parse("2027-01-01T00:00:00+08:00"));
    await save(500, start - 1);
    await save(100, start);
    expect((await topFootprints(env.FOOTPRINTS, NOW)).map((row) => row.score)).toEqual([100]);
  });

  it("returns ten, best first, and only public fields", async () => {
    for (let score = 1; score <= 12; score += 1) {
      await save(score, NOW - score);
    }
    const response = await SELF.fetch(URL);
    const { top } = await response.json<{ top: { score: number }[] }>();
    expect(top.map((row) => row.score)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(Object.keys(top[0]!).sort()).toEqual(["createdAt", "id", "nickname", "score"]);
  });
});

describe("taking a footprint down", () => {
  const remove = (id: number, token?: string) =>
    SELF.fetch(`${URL}/${id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

  it("needs the admin token", async () => {
    const { id } = await (await post(story)).json<{ id: number }>();
    expect((await remove(id)).status).toBe(403);
    expect((await remove(id, "wrong")).status).toBe(403);
    expect(await count()).toBe(1);
    expect((await remove(id, "test-token")).status).toBe(204);
    expect(await count()).toBe(0);
    expect((await remove(id, "test-token")).status).toBe(404);
  });
});

it("only names the allowed site for other origins", async () => {
  const response = await SELF.fetch(URL, { headers: { Origin: "https://elsewhere.test" } });
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(env.ALLOWED_ORIGIN);
});
