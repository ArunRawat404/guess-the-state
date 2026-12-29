// GET /api/start?r=3  ->  the visitor's likely state, how others did in the round, and the state table.
import { stateFromRegion } from "../../src/states.ts";

interface Env { DB: D1Database }

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const round = Number(new URL(request.url).searchParams.get("r"));
  const cf = request.cf as IncomingRequestCfProperties | undefined;
  const [table, stats] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare("SELECT state, plays, points FROM states"),
    env.DB.prepare("SELECT plays, q0, q1, q2, q3, q4, s0, s1, s2, s3, s4, s5 FROM rounds WHERE round = ?").bind(Number.isInteger(round) ? round : -1),
  ]);
  return Response.json(
    { region: stateFromRegion(cf?.country, cf?.regionCode), table: table.results, stats: stats.results[0] ?? null },
    { headers: { "cache-control": "no-store" } },
  );
};
