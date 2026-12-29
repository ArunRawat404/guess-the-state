// POST /api/score  { pid, r, a, st }  ->  works out the score itself and counts it once per player per day.
import rounds from "../../src/questions.json";
import { indiaDay, isPlay, type Question } from "../../src/logic.ts";

interface Env { DB: D1Database }
const ROUNDS = rounds as Question[][];

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (Number(request.headers.get("content-length") ?? 0) > 1000) return new Response("Too large", { status: 413 });
  const body: unknown = await request.json().catch(() => null);
  if (!isPlay(body, ROUNDS)) return Response.json({ error: "bad request" }, { status: 400 });

  const right = ROUNDS[body.r].map((q, i): number => (q.o[body.a[i]] === q.s ? 1 : 0));
  const score = right.reduce((a, b) => a + b, 0);
  const saved = await env.DB.prepare("INSERT INTO plays (day, pid, state, round, score) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING")
    .bind(indiaDay(Date.now()), body.pid, body.st, body.r, score).run();
  const counted = saved.meta.changes > 0;
  if (counted) {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO states (state, plays, points) VALUES (?1, 1, ?2) ON CONFLICT (state) DO UPDATE SET plays = plays + 1, points = points + ?2")
        .bind(body.st, score),
      env.DB.prepare(`INSERT INTO rounds (round, plays, q0, q1, q2, q3, q4, s${score}) VALUES (?1, 1, ?2, ?3, ?4, ?5, ?6, 1) ON CONFLICT (round) DO UPDATE SET
        plays = plays + 1, q0 = q0 + ?2, q1 = q1 + ?3, q2 = q2 + ?4, q3 = q3 + ?5, q4 = q4 + ?6, s${score} = s${score} + 1`).bind(body.r, ...right),
    ]);
  }
  const table = await env.DB.prepare("SELECT state, plays, points FROM states").all();
  return Response.json({ counted, score, table: table.results }, { headers: { "cache-control": "no-store" } });
};
