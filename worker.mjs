// Email Marketing Cost Calculator — the site's own Worker.
//
// Transport + security headers below were written with the platform's starter
// and must stay behavior-identical (QA's check_transport probe measures them):
//   - https_redirect: http → https once, 301 for GET/HEAD, 308 otherwise.
//   - slash_redirect: a page without its trailing slash → 308 to the slash
//     form (the assets layer answers 307; permanentRedirectStatus upgrades it).
//   - hashed_asset_cache: /_next/static/ and /__shipsite/static/ are immutable.
//   - preview_noindex: every preview page and redirect carries
//     X-Robots-Tag: noindex, nofollow (production says neither).
//   - security_headers: HSTS, nosniff, frame refusal in production, a CSP
//     that never blocks what the site itself uses.
//   - canonical_host: in production the retired workers.dev address 301s to
//     NEXT_PUBLIC_SITE_URL (same path and query, every path — the platform
//     transport rule); the canonical host's own www/apex alias 301s on
//     static public pages only (publicHostRedirect, placed after the /api/
//     dispatch) — API, payment, auth and the preview never host-redirect.
//   - retained_style: a production 404 for a public hashed stylesheet is
//     answered with the exact CSS cached from an earlier deploy
//     (retainedStyle), so a propagation gap never strips a page's styling.
//     Every response keeps the full security-header set below.
//
// The /api/* routes are the site's backend (backend/*.mjs): first-party
// events and the contact form. They run before the asset layer and are never
// redirected. Sign-in and the pay routes are dismantled at the dispatch
// level: /api/auth/* and /api/pay/* answer 404 JSON — nothing to sign in to
// and nothing to buy (owner decision 2026-12-09: all-free site, affiliate
// commissions only). Their handlers stay on disk as unreferenced dead code.

// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
import { handleMisc } from "./backend/misc.mjs";
import { errorJson } from "./backend/util.mjs";

const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Once the site has its own domain, the production Worker reached on its
//   old workers.dev address answers with a permanent redirect to the same
//   path and query on NEXT_PUBLIC_SITE_URL, so the domain takes the visitors
//   and the search ranking (owner request: launch on
//   emailmarketingcostcalculator.com, 2026-12-08). The preview never
//   redirects, a host already on the canonical origin never redirects, and
//   local hosts are left alone. GET/HEAD move with 301, anything else with
//   308 so a webhook or form POST keeps its method and body.
//   Only the workers.dev address redirects here: that is the host the
//   platform transport rule names. Every other non-canonical host (the
//   canonical host's own www/apex alias, or a domain that is not ours) is an
//   uncertain rule — the alias moves through publicHostRedirect below,
//   static public pages only, and an unrelated host is served, not guessed
//   at.
export function canonicalHostRedirectFor(requestUrl, env) {
  if (env?.SHIPSITE_ENVIRONMENT !== "production") return null;
  const target = String(env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (!target) return null;
  let url;
  let targetUrl;
  try {
    url = new URL(requestUrl);
    targetUrl = new URL(target);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const targetHost = targetUrl.hostname.toLowerCase();
  if (!targetHost || host === targetHost) return null;
  if (host !== "workers.dev" && !host.endsWith(".workers.dev")) return null;
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  return `${targetUrl.origin}${url.pathname}${url.search}`;
}

// - The configured canonical host's own alias (www. of the apex, or the
//   apex behind a www. canonical URL) moves to the canonical origin — but
//   only what a visitor reads: static public pages and the two search files.
//   It runs after the /api/ dispatch, so an API, payment, auth, checkout,
//   account or webhook path is answered in place and never host-redirected;
//   GET/HEAD only, production only, https only, and no redirect when the
//   request carries an auth code, token, state or session id. Anything the
//   rule cannot verify — a port, a non-https scheme, a bare hostname with no
//   dot, another platform's host, the preview — returns null and the request
//   is served where it arrived. Must stay behavior-identical to nothing: it
//   is this Worker's own rule, layered under canonicalHostRedirectFor.
export function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try { site = new URL(env.NEXT_PUBLIC_SITE_URL); } catch { return null; }
  if (site.protocol !== "https:" || site.port || site.pathname !== "/" || url.port || url.protocol !== "https:" ||
      !site.hostname.includes(".") || /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)) return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : "www." + site.hostname;
  if (url.hostname !== twin || !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
      /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
      /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)) return null;
  url.hostname = site.hostname;
  return url.href;
}

// - A hashed public stylesheet never changes under its name, so if a fresh
//   deploy's asset manifest has not propagated and the asset layer answers
//   404 for one, the exact CSS cached from an earlier deploy is served in
//   its place (production GET, no query, no Authorization or Range). The
//   cached copy is only ever restored, never guessed: it must have been
//   stored here by this Worker, marked X-Shipsite-Style: 1 and text/css.
//   A 200 stylesheet is put into that cache in the background (ctx), so the
//   visitor's response is never delayed. Cache availability never blocks
//   asset delivery, and every returned response keeps the full
//   security-header set applied afterwards.
export async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

async function handleApi(request, env, pathname, method) {
  // The commerce surface stays dismantled at the dispatch level: /api/auth/*
  // and /api/pay/* (and the server-backed scenarios/exports routes) answer
  // 404 JSON — no redirect to Google sign-in, no checkout to enable. Only
  // the first-party event and contact-form routes run.
  if (pathname.startsWith("/api/_site/")) return handleMisc(request, env, pathname, method);
  // The auth config endpoint answers truthfully (no sign-in ready on an
  // all-free site) so the header's AccountArea probe does not surface a 404:
  // the header renders "Sign-in coming soon" from the same false flag.
  if (pathname === "/api/auth/config" && method === "GET") {
    return new Response(JSON.stringify({ sign_in_ready: false, email_link_ready: false }), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return errorJson(404, "not_found");
}

// The headers every response carries, pages and API routes alike.
function applySecurityHeaders(headers, env, request) {
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";
  headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  if (!preview) headers.set("X-Frame-Options", "DENY");
  else headers.delete("X-Frame-Options");
  headers.set("Referrer-Policy", referrerPolicyFor(request.url));
  headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
  if (preview) headers.set("X-Robots-Tag", "noindex, nofollow");
  if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
}

export default {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) {
      const redirectHeaders = new Headers({ Location: secureUrl, "Cache-Control": "public, max-age=3600" });
      if (env.SHIPSITE_ENVIRONMENT === "preview") redirectHeaders.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(null, { status: httpsRedirectStatus(request.method), headers: redirectHeaders });
    }
    // Production reached on a non-canonical host (the old workers.dev
    // address) moves permanently to NEXT_PUBLIC_SITE_URL: same path, same
    // query, API routes included, so every worker.dev link and any search
    // ranking lands on the canonical domain (owner request, 2026-12-08).
    const canonicalUrl = canonicalHostRedirectFor(request.url, env);
    if (canonicalUrl) {
      const redirectHeaders = new Headers({ Location: canonicalUrl, "Cache-Control": "public, max-age=3600" });
      return new Response(null, { status: httpsRedirectStatus(request.method), headers: redirectHeaders });
    }
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      let apiResponse;
      try {
        apiResponse = await handleApi(request, env, url.pathname, request.method);
      } catch (error) {
        console.error(`api-error:${url.pathname}: ${error?.message ?? error}`);
        apiResponse = errorJson(500, "internal_error");
      }
      const apiHeaders = new Headers(apiResponse.headers);
      applySecurityHeaders(apiHeaders, env, request);
      return new Response(apiResponse.body, {
        status: apiResponse.status,
        statusText: apiResponse.statusText,
        headers: apiHeaders,
      });
    }
    // The canonical host's own alias (www/apex) moves to the canonical
    // origin here — after the /api/ dispatch, so API, payment, auth and
    // webhook paths are answered in place and never host-redirected, and
    // only for the static public pages publicHostRedirect verifies. The
    // preview and the workers.dev address never reach this rule.
    const aliasRedirect = publicHostRedirect(request, env);
    if (aliasRedirect) {
      const redirectHeaders = new Headers({ Location: aliasRedirect, "Cache-Control": "public, max-age=3600" });
      return new Response(null, { status: 301, headers: redirectHeaders });
    }
    // Await retainedStyle before any header work: it may substitute the
    // exact cached stylesheet for a production 404, and every header below
    // (cache control, CSP, security set) must land on the response that is
    // actually delivered.
    const response = await retainedStyle(request, await env.ASSETS.fetch(request), env, ctx);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    applySecurityHeaders(headers, env, request);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};
