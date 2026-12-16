// First-party routes every Shipsite site carries: the event log
// (POST /api/_site/events) and the contact form (POST /api/_site/contact).
// Rows land in the D1 bound as DB so Studio's data view and inbox read them.

import { json, errorJson, hexId, visitorKey, rateLimit } from "./util.mjs";

// trial_task is the settlement record of a server-side logical job (one row
// per job in shipsite_events, written by the server only, with a
// deterministic INSERT OR IGNORE id). No such job exists on this site — the
// calculator is entirely client-side — and a browser may never write one:
// reserving the name here keeps the events endpoint from accepting a forged
// or spurious trial_task row alongside the server's own settlement records.
const RESERVED_EVENTS = new Set(["purchase", "refund", "checkout_started", "checkout_completed", "trial_task"]);
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;

async function handleEvents(request, env) {
  if (!rateLimit(visitorKey(request), 240, 3600 * 1000, "events")) {
    return errorJson(429, "rate_limited");
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson(400, "invalid_body");
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!EVENT_NAME.test(name)) return errorJson(400, "invalid_name");
  if (RESERVED_EVENTS.has(name)) return errorJson(400, "reserved_event");
  const props = body?.props && typeof body.props === "object" && !Array.isArray(body.props) ? body.props : {};
  const path = typeof body?.path === "string" ? body.path.slice(0, 256) : null;
  const sid = typeof body?.sid === "string" ? body.sid.slice(0, 64) : null;
  const id = hexId("evt_", 8);
  try {
    await insertEvent(env, id, name, path, props, sid);
  } catch {
    // Accept the event even if storing failed: the page's own analytics call
    // must never disagree with the API (a 500 here broke the tool smoke check).
    return json({ ok: true, stored: false }, 202);
  }
  // Housekeeping: events older than 90 days stop counting.
  if (Math.random() < 0.05) {
    const cutoff = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
    try {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(cutoff).run();
    } catch {
      // housekeeping must never fail the event itself
    }
  }
  return json({ ok: true });
}

/** Store one event; a database the migration has not reached yet gets its
 * table created (same shape as migrations/0001_init.sql) and the insert
 * retried once before giving up. */
async function insertEvent(env, id, name, path, props, sid) {
  const row = [id, name, path, JSON.stringify(props), new Date().toISOString(), sid];
  const insert =
    "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)";
  try {
    await env.DB.prepare(insert)
      .bind(...row)
      .run();
    return;
  } catch (err) {
    if (!String(err).includes("no such table")) throw err;
  }
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS shipsite_events (
       id TEXT PRIMARY KEY,
       name TEXT NOT NULL,
       path TEXT NOT NULL,
       props TEXT,
       occurred_at TEXT NOT NULL,
       sid TEXT
     )`,
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_events_occurred ON shipsite_events (occurred_at)",
  ).run();
  await env.DB.prepare(insert)
    .bind(...row)
    .run();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function handleContact(request, env) {
  if (!rateLimit(visitorKey(request), 6, 3600 * 1000, "contact")) {
    return errorJson(429, "rate_limited");
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson(422, "validation_failed", "The request body must be JSON.");
  }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!email || email.length > 320 || !EMAIL_PATTERN.test(email)) {
    return errorJson(422, "validation_failed", "Enter a valid email address so we can reply.");
  }
  if (!message || message.length > 10000) {
    return errorJson(422, "validation_failed", "Write a message (up to 10,000 characters).");
  }
  const referer = request.headers.get("referer");
  let path = "/contact/";
  if (referer) {
    try {
      path = new URL(referer).pathname;
    } catch {
      path = "/contact/";
    }
  }
  const payload = {
    name: typeof body?.name === "string" ? body.name.slice(0, 200) : "",
    email,
    message,
    topic: typeof body?.topic === "string" ? body.topic.slice(0, 120) : undefined,
  };
  const id = hexId("msg_", 8);
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(id, path, JSON.stringify(payload), new Date().toISOString())
    .run();
  return json({ ok: true, message: "Message stored." });
}

export async function handleMisc(request, env, path, method) {
  if (method !== "POST") return errorJson(405, "method_not_allowed");
  if (path === "/api/_site/events") return handleEvents(request, env);
  if (path === "/api/_site/contact") return handleContact(request, env);
  return errorJson(404, "not_found");
}
