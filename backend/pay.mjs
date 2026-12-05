// Payment routes: /api/pay/plan, /checkout, /return, /webhook, /portal.
//
// The pricing contract sells four paid tiers (Planner $9/mo · $89/yr, Pro
// $19/mo · $189/yr, $1 first month for new customers). The owner's payment
// keys are not connected yet, so this site sells nothing for now: /api/pay/plan
// still answers honestly with every tier's limits (the numbers the Worker will
// enforce), checkout and the webhook answer payments_not_set_up, and no page
// carries a buy control while sign_in_ready is also false.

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
  utcMonth,
} from "./util.mjs";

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

async function handleCheckout(request, env) {
  const origin = new URL(request.url).origin;
  if (!env.PAYMENT_PROVIDER || !env.PAYMENT_SECRET_KEY) {
    // Payments are not connected: a browser click goes back to the pricing
    // page with its not-open notice (a human answer, never raw JSON); a
    // script still gets the honest 503.
    const accept = request.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      return Response.redirect(`${new URL(request.url).origin}/pricing/?checkout=closed`, 302);
    }
    return errorJson(503, "payments_not_set_up");
  }
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan");
  if (!plan || !PAID_TIERS.includes(plan)) return errorJson(400, "unknown_plan");
  const session = await readSession(env, request);
  if (!session) {
    // The buyer signs in first; the checkout continues from there.
    if (wantsBrowser(request)) return Response.redirect(`${origin}/api/auth/google/start?next=${encodeURIComponent(`/api/pay/checkout?plan=${plan}`)}`, 302);
    return errorJson(401, "auth_required");
  }
  const tierLimits = TIER_LIMITS[plan];
  const interval = plan.endsWith("-annual") ? "year" : "month";
  const name = plan.startsWith("pro") ? "Pro" : "Planner";
  const amountCents = Math.round((plan.endsWith("-annual") ? (plan.startsWith("pro") ? 189 : 89) : plan.startsWith("pro") ? 19 : 9) * 100);
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("success_url", `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin}/pricing/`);
  params.set("client_reference_id", session.user_sub);
  params.set("customer_email", session.user_email ?? "");
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(amountCents));
  params.set("line_items[0][price_data][recurring][interval]", interval);
  params.set("line_items[0][price_data][product_data][name]", `${name} — Email Marketing Cost Calculator (${interval === "year" ? "yearly" : "monthly"} billing)`);
  params.set("subscription_data[metadata][tier_id]", plan);
  params.set("subscription_data[metadata][shipsite_project_id]", env.SHIPSITE_PROJECT_ID ?? "");
  // First-time-customer intro price: the coupon is created once, at go-live,
  // with restrictions.first_time_transaction so a cancelling buyer never
  // receives it twice.
  if (env.PAYMENT_INTRO_COUPON_ID && plan === "planner") {
    params.set("discounts[0][coupon]", env.PAYMENT_INTRO_COUPON_ID);
  }
  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.PAYMENT_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const created = await stripeResponse.json().catch(() => ({}));
  if (!stripeResponse.ok || !created.url) return errorJson(502, "checkout_failed");
  await writeRevenueEvent(env, "checkout_started", { plan, moment: url.searchParams.get("moment") ?? "pricing" }, null);
  return Response.redirect(created.url, 302);
}

async function handleReturn(request, env) {
  const origin = new URL(request.url).origin;
  // The buyer comes back to the tool itself, never to a separate success page.
  // The checkout URL carries {CHECKOUT_SESSION_ID}: verify the session with
  // Stripe, and once per completed checkout record checkout_completed here
  // (server-side — /api/_site/events refuses it from a browser as reserved).
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (sessionId && env.PAYMENT_PROVIDER && env.PAYMENT_SECRET_KEY && env.DB) {
    try {
      const sessionResponse = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: { authorization: `Bearer ${env.PAYMENT_SECRET_KEY}` },
      });
      const session = await sessionResponse.json().catch(() => ({}));
      if (sessionResponse.ok && session.status === "complete" && session.payment_status === "paid") {
        const already = await env.DB.prepare(
          "SELECT id FROM shipsite_events WHERE name = 'checkout_completed' AND props LIKE ? LIMIT 1",
        )
          .bind(`%"session":"${sessionId}"%`)
          .first();
        if (!already) {
          await writeRevenueEvent(
            env,
            "checkout_completed",
            {
              plan: session.metadata?.tier_id ?? session.client_reference_id ?? "unknown",
              session: sessionId,
              ...(env.PAYMENT_MODE === "test" ? { test: true } : {}),
            },
            session.metadata?.shipsite_sid ?? null,
          );
        }
      }
    } catch {
      // analytics must never break the buyer's return to the tool
    }
  }
  return Response.redirect(`${origin}/`, 302);
}

async function handleWebhook(request, env) {
  if (!env.PAYMENT_PROVIDER || !env.PAYMENT_WEBHOOK_SECRET) {
    return errorJson(503, "payments_not_set_up");
  }
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";
  const parts = Object.fromEntries(signature.split(",").map((piece) => piece.split("=")));
  const timestamp = parts["t"];
  const provided = parts["v1"];
  if (!timestamp || !provided) return errorJson(400, "invalid_signature");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.PAYMENT_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected !== provided) return errorJson(400, "invalid_signature");

  let event;
  try {
    event = JSON.parse(payload);
  } catch {
    return errorJson(400, "invalid_payload");
  }
  const type = event?.type;
  const object = event?.data?.object ?? {};

  if (type === "checkout.session.completed") {
    const tierId = object.metadata?.tier_id ?? object.client_reference_id ?? null;
    const id = object.subscription ?? object.id;
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO shipsite_orders (id, provider, provider_ref, user_sub, buyer_email, tier_id, amount_usd, status, created_at, updated_at)
       VALUES (?, 'stripe', ?, ?, ?, ?, ?, 'active', ?, ?)
       ON CONFLICT(id) DO UPDATE SET status = 'active', updated_at = excluded.updated_at`,
    )
      .bind(
        String(id),
        JSON.stringify({ session_id: object.id, subscription: object.subscription ?? null, customer: object.customer ?? null }),
        object.metadata?.shipsite_user_sub ?? object.client_reference_id ?? null,
        object.customer_details?.email ?? object.customer_email ?? null,
        tierId ?? "unknown",
        typeof object.amount_total === "number" ? object.amount_total / 100 : null,
        now,
        now,
      )
      .run();
    const props = {
      plan: tierId ?? "unknown",
      amount_usd: typeof object.amount_total === "number" ? object.amount_total / 100 : 0,
      ...(env.PAYMENT_MODE === "test" ? { test: true } : {}),
    };
    await writeRevenueEvent(env, "checkout_completed", { ...props, session: object.id }, object.metadata?.shipsite_sid ?? null);
      await writeRevenueEvent(env, "purchase", { ...props, session: object.id }, object.metadata?.shipsite_sid ?? null);
    return json({ received: true });
  }

  if (type === "customer.subscription.deleted") {
    await env.DB.prepare("UPDATE shipsite_orders SET status = 'canceled', updated_at = ? WHERE id = ?").bind(
      new Date().toISOString(),
      String(object.id),
    ).run();
    return json({ received: true });
  }

  if (type === "charge.refunded") {
    const refunded = typeof object.amount_refunded === "number" ? object.amount_refunded / 100 : null;
    const updated = await env.DB.prepare(
      "UPDATE shipsite_orders SET status = 'refunded', updated_at = ? WHERE provider_ref LIKE ? RETURNING tier_id",
    )
      .bind(new Date().toISOString(), `%${object.payment_intent ?? object.id ?? ""}%`)
      .all();
    const tier = updated?.results?.[0]?.tier_id ?? null;
    await writeRevenueEvent(env, "refund", { plan: tier ?? "unknown", amount_usd: refunded ?? 0 }, null);
    return json({ received: true });
  }

  return json({ received: true, ignored: type ?? "unknown" });
}

async function handlePortal(request, env) {
  const origin = new URL(request.url).origin;
  if (!env.PAYMENT_PROVIDER || !env.PAYMENT_SECRET_KEY) {
    // Nobody can manage billing while the payment platform is not connected:
    // a browser is sent the way to sign in (which lands on an explanatory
    // page of the site), a script gets the honest 401.
    if (wantsBrowser(request)) return Response.redirect(`${origin}/api/auth/google/start`, 302);
    return errorJson(401, "auth_required");
  }
  const session = await readSession(env, request);
  if (!session) {
    if (wantsBrowser(request)) return Response.redirect(`${origin}/api/auth/google/start`, 302);
    return errorJson(401, "auth_required");
  }
  const order = await env.DB.prepare(
    "SELECT provider_ref FROM shipsite_orders WHERE user_sub = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
  )
    .bind(session.user_sub)
    .first();
  let customer = null;
  try {
    customer = order ? JSON.parse(order.provider_ref)?.customer : null;
  } catch {
    customer = null;
  }
  if (!customer) return Response.redirect(`${origin}/pricing/`, 302);
  const params = new URLSearchParams({ customer, return_url: `${origin}/pricing/` });
  const portalResponse = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.PAYMENT_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const portal = await portalResponse.json().catch(() => ({}));
  if (!portalResponse.ok || !portal.url) return errorJson(502, "portal_failed");
  return Response.redirect(portal.url, 302);
}

export async function handlePay(request, env, path, method) {
  if (path === "/api/pay/status")
    return Response.json({
      keysBound: Boolean(env.PAYMENT_PROVIDER && env.PAYMENT_SECRET_KEY),
      mode: (env.PAYMENT_SECRET_KEY ?? "").startsWith("sk_live_") || (env.PAYMENT_SECRET_KEY ?? "").startsWith("rk_live_") ? "live" : "test",
    });
  if (path === "/api/pay/plan") return handlePlan(request, env);
  if (path === "/api/pay/checkout") return handleCheckout(request, env);
  if (path === "/api/pay/return") return handleReturn(request, env);
  if (path === "/api/pay/webhook") return handleWebhook(request, env);
  if (path === "/api/pay/portal") return handlePortal(request, env);
  return errorJson(404, "not_found");
}
