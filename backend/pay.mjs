// Payment routes: /api/pay/plan, /checkout, /return, /webhook, /portal.
//
// The site sells on Waffo ($SHIPSITE_PAYMENT_PROVIDER) through @waffo/pancake-ts.
// The pricing contract sells four paid tiers (Planner $9/mo · $89/yr, Pro
// $19/mo · $189/yr) and the pages state the intro offer: every paid plan starts
// at $1 for the first month, once per customer — baked into each product's
// price as trialAmount "1.00" + trialDays 30, applied at checkout only when
// this buyer has never purchased (withTrial: false otherwise, so a cancelling
// buyer never gets the intro twice).
//
// The Worker picks its key by the environment it runs in ([env.preview] sets
// PAYMENT_MODE=test + PAYMENT_TEST_PRIVATE_KEY, [env.production] sets
// PAYMENT_MODE=live + PAYMENT_PRIVATE_KEY), never by which key it finds, so
// production always charges with the live key. Products live in this site's own
// store (WAFFO_STORE_ID) and the tier → product map is WAFFO_PRODUCTS.

import { WaffoPancake, TaxCategory, BillingPeriod } from "@waffo/pancake-ts";
import {
  json,
  errorJson,
  hexId,
  readSession,
  activeTierFor,
  baseTier,
  TIER_LIMITS,
  PAID_TIERS,
  usageFor,
  wantsBrowser,
} from "./util.mjs";

function payClient(env) {
  // The environment picks the credentials ([env.preview] = test pair,
  // [env.production] = live pair), never a key sniff.
  const merchantId =
    env.PAYMENT_MODE === "test" ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID;
  if (!merchantId) return null;
  const privateKey =
    env.PAYMENT_MODE === "test" ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY;
  if (!privateKey) return null;
  const webhookPublicKey =
    env.PAYMENT_MODE === "test"
      ? env.PAYMENT_TEST_WEBHOOK_PUBLIC_KEY
      : env.PAYMENT_WEBHOOK_PUBLIC_KEY;
  return new WaffoPancake({
    merchantId,
    privateKey,
    ...(webhookPublicKey ? { webhookPublicKey } : {}),
  });
}

function productsMap(env) {
  try {
    const parsed = JSON.parse(env.WAFFO_PRODUCTS ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function payKeysBound(env) {
  return Boolean(env.PAYMENT_PROVIDER && payClient(env));
}

function payMode(env) {
  return env.PAYMENT_MODE === "live" ? "live" : "test";
}

async function writeRevenueEvent(env, name, props, sid) {
  if (!env.DB) return;
  await env.DB.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(hexId("evs_", 8), name, "/api/pay/webhook", JSON.stringify(props), new Date().toISOString(), sid ?? null)
    .run();
}

async function handlePlan(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  if (sessionId) {
    let order = null;
    if (env.DB) {
      order = await env.DB.prepare(
        "SELECT tier_id, status FROM shipsite_orders WHERE provider_ref LIKE ? ORDER BY created_at DESC LIMIT 1",
      )
        .bind(`%${sessionId}%`)
        .first();
    }
    return json({
      status: order?.status ?? "pending",
      plan: order?.tier_id ?? null,
      paid: order?.status === "active",
    });
  }
  const session = await readSession(env, request);
  const tier = session ? baseTier(await activeTierFor(env, session.user_sub)) : "free";
  const used = session ? await usageFor(env, session.user_sub) : { usage_per_month: 0, exports_per_month: 0, scenarios_saved: 0 };
  return json({
    paid: tier !== "free",
    plan: tier === "free" ? null : tier,
    limits: TIER_LIMITS[tier],
    used,
    plans: Object.fromEntries(Object.entries(TIER_LIMITS).map(([id, limits]) => [id, { limits }])),
  });
}

/** True when this signed-in buyer has never completed a purchase here. */
async function firstTimeBuyer(env, userSub) {
  if (!env.DB) return true;
  const row = await env.DB.prepare(
    "SELECT id FROM shipsite_orders WHERE user_sub = ? LIMIT 1",
  )
    .bind(userSub)
    .first();
  return !row;
}

async function handleCheckout(request, env) {
  const origin = new URL(request.url).origin;
  if (!payKeysBound(env)) {
    // Payments are not connected: a browser click goes back to the pricing
    // page with its not-open notice (a human answer, never raw JSON); a
    // script still gets the honest 503.
    const accept = request.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      return Response.redirect(`${origin}/pricing/?checkout=closed`, 302);
    }
    return errorJson(503, "payments_not_set_up");
  }
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan");
  if (!plan || !PAID_TIERS.includes(plan)) return errorJson(400, "unknown_plan");
  const productId = productsMap(env)[plan];
  if (!productId) return errorJson(502, "checkout_failed");
  const session = await readSession(env, request);
  if (!session) {
    // The buyer signs in first; the checkout continues from there.
    if (wantsBrowser(request))
      return Response.redirect(
        `${origin}/api/auth/google/start?next=${encodeURIComponent(`/api/pay/checkout?plan=${plan}`)}`,
        302,
      );
    return errorJson(401, "auth_required");
  }
  const client = payClient(env);
  const ref = hexId("cks_", 8);
  const intro = await firstTimeBuyer(env, session.user_sub);
  let result;
  try {
    result = await client.checkout.authenticated.create({
      productId,
      currency: "USD",
      buyerIdentity: session.user_sub,
      buyerEmail: session.user_email ?? undefined,
      successUrl: `${origin}/api/pay/return?session_id=${ref}`,
      orderMerchantExternalId: ref,
      // The $1 first month, once per customer: the trial only opens for a
      // buyer with no purchase on record yet.
      withTrial: intro,
      metadata: {
        tier_id: plan,
        shipsite_project_id: env.SHIPSITE_PROJECT_ID ?? "",
        shipsite_user_sub: session.user_sub,
        shipsite_sid: url.searchParams.get("sid") ?? "",
        session: ref,
      },
    });
  } catch {
    return errorJson(502, "checkout_failed");
  }
  if (!result?.checkoutUrl) return errorJson(502, "checkout_failed");
  await writeRevenueEvent(env, "checkout_started", { plan, moment: url.searchParams.get("moment") ?? "pricing" }, null);
  return Response.redirect(result.checkoutUrl, 302);
}

async function handleReturn(request, env) {
  const origin = new URL(request.url).origin;
  // The buyer comes back to the tool itself, never to a separate success page.
  // The completed purchase is recorded by the webhook; once per completed
  // return this records checkout_completed here (server-side —
  // /api/_site/events refuses it from a browser as reserved), and the pricing
  // page's poll on /api/pay/plan?session_id flips as soon as the webhook lands.
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (sessionId && payKeysBound(env) && env.DB) {
    try {
      const already = await env.DB.prepare(
        "SELECT id FROM shipsite_events WHERE name = 'checkout_returned' AND props LIKE ? LIMIT 1",
      )
        .bind(`%"session":"${sessionId}"%`)
        .first();
      if (!already) {
        await writeRevenueEvent(env, "checkout_returned", { session: sessionId }, null);
      }
    } catch {
      // analytics must never break the buyer's return to the tool
    }
  }
  return Response.redirect(`${origin}/?checkout=success`, 302);
}

function parseAmount(value) {
  const n = Number.parseFloat(value ?? "");
  return Number.isFinite(n) ? n : null;
}

async function recordPurchase(env, data, mode) {
  if (!env.DB) return;
  const tierId = data.orderMetadata?.tier_id ?? "unknown";
  const id = data.orderId ?? data.subscriptionId ?? hexId("ord_", 8);
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO shipsite_orders (id, provider, provider_ref, user_sub, buyer_email, tier_id, amount_usd, status, created_at, updated_at)
     VALUES (?, 'waffo', ?, ?, ?, ?, ?, 'active', ?, ?)
     ON CONFLICT(id) DO UPDATE SET status = 'active', updated_at = excluded.updated_at`,
  )
    .bind(
      String(id),
      JSON.stringify({
        order_id: data.orderId ?? null,
        subscription_id: data.subscriptionId ?? null,
        session: data.orderMetadata?.session ?? null,
        merchant_external_id: data.orderMerchantExternalId ?? null,
      }),
      data.orderMetadata?.shipsite_user_sub ?? data.merchantProvidedBuyerIdentity ?? null,
      data.buyerEmail ?? null,
      tierId,
      parseAmount(data.chargedAmount ?? data.amount),
      now,
      now,
    )
    .run();
  const props = {
    plan: tierId,
    amount_usd: parseAmount(data.chargedAmount ?? data.amount) ?? 0,
    ...(mode === "test" ? { test: true } : {}),
  };
  await writeRevenueEvent(env, "checkout_completed", { ...props, session: data.orderMetadata?.session ?? data.orderId }, data.orderMetadata?.shipsite_sid || null);
  await writeRevenueEvent(env, "purchase", { ...props, session: data.orderId }, data.orderMetadata?.shipsite_sid || null);
}

async function handleWebhook(request, env) {
  const client = payClient(env);
  if (!env.PAYMENT_PROVIDER || !client) {
    return errorJson(503, "payments_not_set_up");
  }
  const payload = await request.text();
  const signature = request.headers.get("x-waffo-signature") ?? "";
  let event;
  try {
    event = await client.webhooks.verify(payload, signature, {
      environment: payMode(env) === "live" ? "prod" : "test",
    });
  } catch {
    return errorJson(400, "invalid_signature");
  }
  const type = event?.type ?? event?.event_type;
  const data = event?.data ?? {};

  if (type === "subscription.activated" || type === "order.completed" || type === "checkout.completed") {
    await recordPurchase(env, data, payMode(env));
    return json({ received: true });
  }

  if (type === "subscription.canceled" || type === "subscription.canceling") {
    if (env.DB) {
      await env.DB.prepare("UPDATE shipsite_orders SET status = 'canceled', updated_at = ? WHERE id = ?").bind(
        new Date().toISOString(),
        String(data.orderId ?? data.subscriptionId ?? ""),
      ).run();
    }
    return json({ received: true });
  }

  if (type === "refund.succeeded") {
    const refunded = parseAmount(data.refundedAmount ?? data.amount);
    if (env.DB) {
      const updated = await env.DB.prepare(
        "UPDATE shipsite_orders SET status = 'refunded', updated_at = ? WHERE id = ? RETURNING tier_id",
      )
        .bind(new Date().toISOString(), String(data.orderId ?? ""))
        .all();
      const tier = updated?.results?.[0]?.tier_id ?? data.orderMetadata?.tier_id ?? null;
      await writeRevenueEvent(env, "refund", { plan: tier ?? "unknown", amount_usd: refunded ?? 0 }, null);
      return json({ received: true });
    }
    await writeRevenueEvent(env, "refund", { plan: "unknown", amount_usd: refunded ?? 0 }, null);
    return json({ received: true });
  }

  return json({ received: true, ignored: type ?? "unknown" });
}

async function handlePortal(request, env) {
  const origin = new URL(request.url).origin;
  if (!payKeysBound(env)) {
    // Nobody can manage billing while the payment platform is not connected:
    // a browser is sent the way to sign in, a script gets the honest 401.
    if (wantsBrowser(request)) return Response.redirect(`${origin}/api/auth/google/start`, 302);
    return errorJson(401, "auth_required");
  }
  const session = await readSession(env, request);
  if (!session) {
    if (wantsBrowser(request)) return Response.redirect(`${origin}/api/auth/google/start`, 302);
    return errorJson(401, "auth_required");
  }
  const storeId = env.WAFFO_STORE_ID;
  if (!storeId) return errorJson(502, "portal_failed");
  const client = payClient(env);
  try {
    const link = await client.customerPortal.createLink({
      storeId,
      buyerIdentity: session.user_sub,
    });
    const portalUrl = link?.url ?? link?.portalUrl;
    if (!portalUrl) return errorJson(502, "portal_failed");
    return Response.redirect(portalUrl, 302);
  } catch {
    return errorJson(502, "portal_failed");
  }
}

export async function handlePay(request, env, path, method) {
  if (path === "/api/pay/status")
    return Response.json({
      keysBound: payKeysBound(env),
      mode: payMode(env),
      project: env.SHIPSITE_PROJECT_ID ?? null,
      products: productsMap(env),
    });
  if (path === "/api/pay/plan") return handlePlan(request, env);
  if (path === "/api/pay/checkout") return handleCheckout(request, env);
  if (path === "/api/pay/return") return handleReturn(request, env);
  if (path === "/api/pay/webhook") return handleWebhook(request, env);
  if (path === "/api/pay/portal") return handlePortal(request, env);
  return errorJson(404, "not_found");
}
