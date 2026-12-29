// POST /api/report  { r, q }  ->  a player says a headline is wrong or not okay.
import rounds from "../../src/questions.json";

interface Env { DB: D1Database }

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const b = (await request.json().catch(() => null)) as { r?: number; q?: number } | null;
  if (!b || !Number.isInteger(b.r) || !Number.isInteger(b.q) || !(rounds as unknown[][])[b.r!]?.[b.q!]) return new Response(null, { status: 400 });
  await env.DB.prepare("INSERT INTO reports (round, q, n) VALUES (?, ?, 1) ON CONFLICT (round, q) DO UPDATE SET n = n + 1").bind(b.r!, b.q!).run();
  return new Response(null, { status: 204 });
};
