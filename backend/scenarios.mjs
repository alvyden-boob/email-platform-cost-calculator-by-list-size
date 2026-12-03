// Saved comparison scenarios (POST/GET/DELETE /api/scenarios).
//
// Every method needs a session first: an unauthenticated call answers
// 401 auth_required, the contract's probe response. Saving is a paid feature
// (the pricing contract gives the free tier zero saved scenarios), so a
// signed-in account with no active order has no subscription reference and
// POST answers 402 payments_not_set_up, per the contract. GET and DELETE work
// for any signed-in account: a free account sees an empty list and a limit 0.

import {
  json,
  errorJson,
  hexId,
  readSession,
  activeTierFor,
  baseTier,
  PAID_TIERS,
  TIER_LIMITS,
  rateLimit,
} from "./util.mjs";

const CONTACTS_MAX = 2000000;
const MAX_JSON_BYTES = 8192;

function compact(value) {
  if (value === undefined || value === null) return null;
  const text = JSON.stringify(value);
  return text && text.length <= MAX_JSON_BYTES ? text : null;
}

async function countScenarios(env, userSub) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM scenarios WHERE user_sub = ?")
    .bind(userSub)
    .first();
  return row?.n ?? 0;
}

export async function handleScenarios(request, env, path, method) {
  const session = await readSession(env, request);
  if (!session) return errorJson(401, "auth_required");

  const tier = baseTier(await activeTierFor(env, session.user_sub));
  const limit = TIER_LIMITS[tier].scenarios_saved;

  if (method === "POST" && path === "/api/scenarios") {
    if (!rateLimit(`w:${session.user_sub}`, 30, 3600 * 1000, "scenarios-write")) {
      return errorJson(429, "rate_limited");
    }
    if (!PAID_TIERS.includes(tier)) {
      return errorJson(402, "payments_not_set_up", "This account has no active subscription.");
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return errorJson(422, "validation_failed", "The request body must be JSON.");
    }
    const contacts = Math.floor(Number(body?.contacts));
    if (!Number.isFinite(contacts) || contacts < 1 || contacts > CONTACTS_MAX) {
      return errorJson(422, "validation_failed", "Enter a contact count between 1 and 2,000,000.");
    }
    const used = await countScenarios(env, session.user_sub);
    if (limit === 0 || used >= limit) {
      return errorJson(403, "quota_exceeded", `Your plan saves up to ${limit} scenarios.`);
    }
    const sends = Math.floor(Number(body?.sends));
    const id = hexId("scn_", 8);
    const createdAt = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO scenarios (id, user_sub, name, platforms, contacts, sends, billing_period, inputs, result, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        session.user_sub,
        typeof body?.name === "string" ? body.name.slice(0, 120) : null,
        compact(Array.isArray(body?.platforms) ? body.platforms : null),
        contacts,
        Number.isFinite(sends) && sends >= 0 ? sends : null,
        typeof body?.billing_period === "string" ? body.billing_period.slice(0, 16) : null,
        compact(body?.inputs),
        compact(body?.result),
        createdAt,
      )
      .run();
    return json({ id, created_at: createdAt, quota: { used: used + 1, limit } }, 201);
  }

  if (method === "GET" && path === "/api/scenarios") {
    const rows = await env.DB.prepare(
      "SELECT id, name, platforms, contacts, sends, billing_period, inputs, result, created_at FROM scenarios WHERE user_sub = ? ORDER BY created_at DESC LIMIT 100",
    )
      .bind(session.user_sub)
      .all();
    const used = await countScenarios(env, session.user_sub);
    return json({
      scenarios: (rows.results ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        platforms: row.platforms ? JSON.parse(row.platforms) : [],
        contacts: row.contacts,
        sends: row.sends,
        billing_period: row.billing_period,
        inputs: row.inputs ? JSON.parse(row.inputs) : null,
        result: row.result ? JSON.parse(row.result) : null,
        created_at: row.created_at,
      })),
      quota: { used, limit },
      plan: tier,
    });
  }

  if (method === "DELETE" && path.startsWith("/api/scenarios/")) {
    const id = decodeURIComponent(path.slice("/api/scenarios/".length));
    const row = await env.DB.prepare("SELECT id FROM scenarios WHERE id = ? AND user_sub = ?")
      .bind(id, session.user_sub)
      .first();
    if (!row) return errorJson(404, "not_found");
    await env.DB.prepare("DELETE FROM scenarios WHERE id = ?").bind(id).run();
    const used = await countScenarios(env, session.user_sub);
    return json({ ok: true, quota: { used, limit } });
  }

  return errorJson(405, "method_not_allowed");
}
