// Shared helpers for the Email Marketing Cost Calculator's Worker routes.

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}

export function errorJson(status, code, detail) {
  return json(detail === undefined ? { error: code } : { error: code, detail }, status);
}

const HEX = "0123456789abcdef";

/** `hexId("evt_", 8)` → "evt_" + 16 lowercase hex characters. */
export function hexId(prefix, bytes = 8) {
  const raw = new Uint8Array(bytes);
  crypto.getRandomValues(raw);
  let id = prefix;
  for (const byte of raw) id += HEX[byte >> 4] + HEX[byte & 15];
  return id;
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function parseCookies(header) {
  const jar = {};
  if (!header) return jar;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    jar[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return jar;
}

/** True when the caller opened this route the way a browser opens a link. */
export function wantsBrowser(request) {
  if (request.headers.get("sec-fetch-mode") === "navigate") return true;
  return (request.headers.get("accept") || "").includes("text/html");
}

export function visitorKey(request) {
  return (
    request.headers.get("x-shipsite-qa-visit") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

export function utcMonth(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

const rateBuckets = new Map();

/** Small in-memory limiter; keyed per visitor so QA's visit header is bounded. */
export function rateLimit(key, limit, windowMs, bucket) {
  const now = Date.now();
  const id = `${bucket}:${key}`;
  const entry = rateBuckets.get(id) ?? { count: 0, reset: now + windowMs };
  if (entry.reset < now) {
    entry.count = 0;
    entry.reset = now + windowMs;
  }
  entry.count += 1;
  rateBuckets.set(id, entry);
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return entry.count <= limit;
}

export async function readSession(env, request) {
  const jar = parseCookies(request.headers.get("cookie"));
  const token = jar["shipsite_session"];
  if (!token || !env.DB) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT id, token_hash, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ?",
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM shipsite_sessions WHERE id = ?").bind(row.id).run();
    return null;
  }
  return row;
}

export async function activeTierFor(env, userSub) {
  if (!userSub || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT tier_id FROM shipsite_orders WHERE user_sub = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
  )
    .bind(userSub)
    .first();
  return row ? row.tier_id : null;
}

// Tier limits, straight from the pricing contract (pricing.md): free plans run
// every calculation with no sign-in; paid plans add saving, exports and alerts.
export const TIER_LIMITS = {
  free: { usage_per_month: 10, scenarios_saved: 0, exports_per_month: 0, price_alerts: 0, platforms: 3 },
  // Paid tiers state no calculation cap in the pricing contract: null here.
  planner: { usage_per_month: null, scenarios_saved: 20, exports_per_month: 30, price_alerts: 3, platforms: 3 },
  "planner-annual": { usage_per_month: null, scenarios_saved: 20, exports_per_month: 30, price_alerts: 3, platforms: 3 },
  pro: { usage_per_month: null, scenarios_saved: 100, exports_per_month: 200, price_alerts: 10, platforms: 10 },
  "pro-annual": { usage_per_month: null, scenarios_saved: 100, exports_per_month: 200, price_alerts: 10, platforms: 10 },
};

export const PAID_TIERS = ["planner", "planner-annual", "pro", "pro-annual"];

/** An annual tier draws on its monthly twin's caps. */
export function baseTier(tier) {
  if (tier === "planner-annual") return "planner";
  if (tier === "pro-annual") return "pro";
  return tier && TIER_LIMITS[tier] ? tier : "free";
}

export async function usageFor(env, userSub) {
  const used = { usage_per_month: 0, exports_per_month: 0, scenarios_saved: 0 };
  if (!userSub || !env.DB) return used;
  const saved = await env.DB.prepare("SELECT COUNT(*) AS n FROM scenarios WHERE user_sub = ?")
    .bind(userSub)
    .first();
  used.scenarios_saved = saved?.n ?? 0;
  const counter = await env.DB.prepare(
    "SELECT calculations, exports FROM usage_counters WHERE user_sub = ? AND month = ?",
  )
    .bind(userSub, utcMonth())
    .first();
  used.usage_per_month = counter?.calculations ?? 0;
  used.exports_per_month = counter?.exports ?? 0;
  return used;
}
