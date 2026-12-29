// POST /api/count  { e, t, link }  ->  counts one start, finish, share or switch for a theme. Nothing about the person is kept.
import { indiaDay } from "../../src/logic.ts";

interface Env { DB: D1Database }
const EVENTS = ["start", "finish", "share", "switch"], THEMES = ["comic", "family"];

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (Number(request.headers.get("content-length") ?? 0) > 200) return new Response(null, { status: 413 });
  const b = (await request.json().catch(() => null)) as { e?: unknown; t?: unknown; link?: unknown } | null;
  if (!b || !EVENTS.includes(b.e as string) || !THEMES.includes(b.t as string)) return new Response(null, { status: 400 });
  await env.DB.prepare("INSERT INTO events (day, event, theme, link, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1")
    .bind(indiaDay(Date.now()), b.e as string, b.t as string, b.link === true ? 1 : 0).run();
  return new Response(null, { status: 204 });
};
