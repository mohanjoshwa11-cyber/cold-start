// Adds tasks to Cold Start from Apple Shortcuts (Siri, Action button, text from a photo).
// Auth: the personal key from the app (Settings > Sync and backup > Shortcuts key),
// sent as the x-cold-start-key header or as "key" in the JSON body. Deployed with verify_jwt = false.
// Body: { "text": "Call mom" }. Each non-empty line becomes one task (max 25).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "POST only", say: "Something went wrong." });
  let body: { text?: unknown; key?: unknown } = {};
  const raw = await req.text();
  try { body = raw ? JSON.parse(raw) : {}; } catch { body = { text: raw }; }
  const key = String(req.headers.get("x-cold-start-key") ?? body.key ?? "").trim();
  if (!key.startsWith("cs_")) return json(401, { error: "Missing key", say: "Cold Start needs your Shortcuts key." });

  const lines = String(body.text ?? "")
    .split(/\r?\n/)
    .map(l => l.replace(/^[\s\-•*\d.)\]]+/, "").trim())
    .filter(l => l.length >= 2)
    .slice(0, 25)
    .map(l => l.slice(0, 200));
  if (!lines.length) return json(400, { error: "No text", say: "I didn't catch a task." });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: owner } = await admin.from("inbox_keys").select("user_id").eq("key_hash", await sha256(key)).maybeSingle();
  if (!owner) return json(401, { error: "Unknown key", say: "That Shortcuts key doesn't work. Make a new one in Cold Start." });

  const now = new Date().toISOString();
  const rows = lines.map(title => {
    const id = uid();
    return { user_id: owner.user_id, kind: "items", id, deleted: false, data: { id, title, kind: "task", duration: 15, done: false, subtasks: [], createdAt: now } };
  });
  const { error } = await admin.from("records").insert(rows);
  if (error) return json(500, { error: error.message, say: "Couldn't save that. Try again." });

  const say = lines.length === 1 ? `Added ${lines[0]} to Cold Start.` : `Added ${lines.length} tasks to Cold Start.`;
  return json(200, { ok: true, added: lines.length, say });
});
