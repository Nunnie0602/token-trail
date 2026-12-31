import type { FootprintError, LeftFootprint, NewFootprint } from "@token-trail/shared/footprint";
import { isNickname } from "@token-trail/shared/nickname";
import { MAX_PICKS, replayScore } from "@token-trail/shared/replay";
import type { StoryGraph } from "@token-trail/shared/story-graph";
import { MAX_CHOICES } from "@token-trail/shared/story-graph-schema";
import { z } from "zod";
import storyGraph from "../../content/story-graph.json";
import { hashSource, isAdmin } from "./secrets.ts";
import { addFootprint, rankOf, removeFootprint, topFootprints } from "./store.ts";

export type Env = {
  FOOTPRINTS: D1Database;
  ALLOWED_ORIGIN: string;
  SOURCE_SALT: string;
  ADMIN_TOKEN: string;
};

const graph = storyGraph as unknown as StoryGraph;

const MAX_BODY_BYTES = 4096;

const footprintSchema = z.strictObject({
  nickname: z.string().refine(isNickname),
  openingId: z.string(),
  picks: z.array(z.int().min(0).max(MAX_CHOICES - 1)).min(1).max(MAX_PICKS),
  /** What the player saw. It must match the score computed here. */
  score: z.int(),
}) satisfies z.ZodType<NewFootprint>;

function fail(status: number, error: FootprintError): Response {
  return Response.json({ error }, { status });
}

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function leaveFootprint(request: Request, env: Env): Promise<Response> {
  const { success, data } = footprintSchema.safeParse(await readBody(request));
  if (!success) {
    return fail(400, "invalid_footprint");
  }
  const { nickname, openingId, picks } = data;
  const score = replayScore(graph, openingId, picks);
  if (score === null) {
    return fail(400, "invalid_footprint");
  }
  if (score !== data.score) {
    return fail(409, "score_mismatch");
  }

  const address = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const source = await hashSource(address, env.SOURCE_SALT);
  const path = JSON.stringify({ openingId, picks });
  const now = Date.now();
  const id = await addFootprint(env.FOOTPRINTS, { nickname, score, path, source }, now);
  if (id === null) {
    return fail(429, "too_many_footprints");
  }
  const [rank, top] = await Promise.all([
    rankOf(env.FOOTPRINTS, score, now),
    topFootprints(env.FOOTPRINTS, now),
  ]);
  return Response.json({ id, rank, top } satisfies LeftFootprint, { status: 201 });
}

async function takeDown(id: number, request: Request, env: Env): Promise<Response> {
  if (!(await isAdmin(request.headers.get("Authorization"), env.ADMIN_TOKEN))) {
    return fail(403, "forbidden");
  }
  const removed = await removeFootprint(env.FOOTPRINTS, id);
  return removed ? new Response(null, { status: 204 }) : fail(404, "not_found");
}

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === "/footprints") {
    switch (request.method) {
      case "GET":
        return Response.json({ top: await topFootprints(env.FOOTPRINTS, Date.now()) });
      case "POST":
        return leaveFootprint(request, env);
      case "OPTIONS":
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Methods": "GET, POST",
            "Access-Control-Allow-Headers": "Content-Type",
          },
        });
    }
  }
  const id = /^\/footprints\/(\d+)$/.exec(pathname)?.[1];
  if (id && request.method === "DELETE") {
    return takeDown(Number(id), request, env);
  }
  return fail(404, "not_found");
}

export default {
  async fetch(request, env) {
    const response = await route(request, env);
    response.headers.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN);
    response.headers.set("Vary", "Origin");
    return response;
  },
} satisfies ExportedHandler<Env>;
