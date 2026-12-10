// Google sign-in for the Email Marketing Cost Calculator.
//
// The owner's Google client (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) lives on
// the preview and production Workers as a secret. While it is absent the site
// is honest about it: /api/auth/config answers sign_in_ready:false, the start
// route sends a browser to the page with an explanatory parameter and answers
// a script with 409 google_auth_not_configured.

import { json, errorJson, hexId, sha256Hex, parseCookies, wantsBrowser, readSession } from "./util.mjs";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

function signInReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

// A checkout link (or any deep action) may send its buyer through sign-in with
// ?next=: after Google answers, the buyer continues where they started instead
// of always landing on the tool. Only same-origin paths are allowed.
function safeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if (/[\r\n]/.test(value)) return null;
  return value;
}

function sessionCookie(token, maxAgeSeconds) {
  return `shipsite_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

function decodeIdToken(idToken) {
  const part = idToken.split(".")[1];
  if (!part) throw new Error("malformed id_token");
  const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
  return payload;
}

async function handleStart(request, env) {
  const origin = new URL(request.url).origin;
  if (!signInReady(env)) {
    if (wantsBrowser(request)) {
      return Response.redirect(`${origin}/?sign_in=google_auth_not_configured`, 302);
    }
    return errorJson(409, "google_auth_not_configured");
  }
  const state = hexId("", 16);
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  const redirectUri = `${origin}/api/auth/google/callback`;
  const target = new URL(GOOGLE_AUTH_URL);
  target.searchParams.set("response_type", "code");
  target.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  target.searchParams.set("redirect_uri", redirectUri);
  target.searchParams.set("scope", "openid email profile");
  target.searchParams.set("state", state);
  const headers = new Headers({ location: target.toString() });
  headers.append(
    "set-cookie",
    `shipsite_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  );
  if (next) {
    headers.append(
      "set-cookie",
      `shipsite_oauth_next=${encodeURIComponent(next)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    );
  }
  return new Response(null, { status: 302, headers });
}

async function handleCallback(request, env) {
  const origin = new URL(request.url).origin;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = parseCookies(request.headers.get("cookie"));
  if (!signInReady(env)) {
    return Response.redirect(`${origin}/?sign_in=google_auth_not_configured`, 302);
  }
  if (!code || !state || !jar["shipsite_oauth_state"] || jar["shipsite_oauth_state"] !== state) {
    return Response.redirect(`${origin}/?sign_in=state_mismatch`, 302);
  }
  let claims;
  try {
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return Response.redirect(`${origin}/?sign_in=token_error`, 302);
    const tokens = await tokenResponse.json();
    claims = decodeIdToken(tokens.id_token);
  } catch {
    return Response.redirect(`${origin}/?sign_in=token_error`, 302);
  }
  if (!claims.sub || !claims.email) {
    return Response.redirect(`${origin}/?sign_in=no_account`, 302);
  }
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO shipsite_users (sub, email, name, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(sub) DO UPDATE SET email = excluded.email, name = excluded.name`,
  )
    .bind(claims.sub, claims.email, claims.name ?? null, now)
    .run();
  const token = hexId("", 32);
  const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await env.DB.prepare(
    "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(hexId("ses_", 8), await sha256Hex(token), claims.sub, claims.email, expires)
    .run();
  // Clear the one-use state cookies. A deep action (a checkout link) that sent
  // the buyer through sign-in with ?next= continues where they started;
  // without one the buyer lands on the home page (the tool).
  const nextCookie = `shipsite_oauth_next=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  const next = safeNext(jar["shipsite_oauth_next"]
    ? decodeURIComponent(jar["shipsite_oauth_next"])
    : null);
  return new Response(null, {
    status: 302,
    headers: {
      location: next ? `${origin}${next}` : `${origin}/`,
      "set-cookie": [
        `shipsite_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 24 * 3600}`,
        `shipsite_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        nextCookie,
      ],
    },
  });
}

export async function handleAuth(request, env, path) {
  const origin = new URL(request.url).origin;
  if (path === "/api/auth/config") {
    return json({ sign_in_ready: signInReady(env) });
  }
  if (path === "/api/auth/google/start") return handleStart(request, env);
  if (path === "/api/auth/google/callback") return handleCallback(request, env);
  if (path === "/api/auth/signout") {
    const session = await readSession(env, request);
    if (session && env.DB) {
      await env.DB.prepare("DELETE FROM shipsite_sessions WHERE id = ?").bind(session.id).run();
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "set-cookie": "shipsite_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      },
    });
  }
  if (path === "/api/auth/me") {
    const session = await readSession(env, request);
    if (!session) return json({ signed_in: false });
    return json({ signed_in: true, user: { sub: session.user_sub, email: session.user_email } });
  }
  return errorJson(404, "not_found");
}
