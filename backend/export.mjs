// Paid exports, served by the site's own Worker so the plan gates are real:
//   POST /api/exports/csv — a comparison (current or saved) as CSV. Planner
//     and Pro, counted against the plan's monthly exports cap (30 / 200).
//   POST /api/exports/pdf — the branded PDF report of a comparison. Pro only,
//     same counter.
// A signed-out call answers 401 auth_required; a signed-in account with no
// active order answers 402 payments_not_set_up; Planner asking for a PDF
// answers 403 tier_required; a plan past its cap answers 403 quota_exceeded.
// The bytes only leave the server after those checks — the browser never
// holds an export the visitor's plan doesn't cover.

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  json,
  errorJson,
  readSession,
  activeTierFor,
  baseTier,
  usageFor,
  TIER_LIMITS,
  PAID_TIERS,
  rateLimit,
  utcMonth,
} from "./util.mjs";

const PETROL = rgb(0.055, 0.133, 0.161); // #0e2229 — the site's ground ink
const AMBER = rgb(0.961, 0.702, 0.11); // #f5b31c — the accent rule
const MUTED = rgb(0.33, 0.39, 0.4);

function ascii(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function usd(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : "—";
}

function csvCell(value) {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** One comparison, normalized from a scenarios row or a posted receipt. */
function normalize(row) {
  let result = null;
  try {
    result = row.result ? JSON.parse(row.result) : null;
  } catch {
    result = null;
  }
  const lines = Array.isArray(result?.lines) ? result.lines : [];
  return {
    name: ascii(row.name) || "Comparison",
    savedAt: row.created_at ?? null,
    contacts: row.contacts ?? result?.contacts ?? null,
    sends: row.sends ?? null,
    billing: row.billing_period ?? null,
    lines: lines.map((line) => ({
      vendor: ascii(line.vendor),
      plan: ascii(line.plan),
      monthly: Number(line.monthly) || 0,
      yearly: Number(line.yearly) || 0,
      stamps: Array.isArray(line.stamps) ? line.stamps.map(ascii).join(" · ") : "",
    })),
    totalMonthly: Number(result?.totalMonthly) || null,
    totalYearly: Number(result?.totalYearly) || null,
    method: ascii(result?.method),
    notices: Array.isArray(result?.notices) ? result.notices.map(ascii) : [],
    footnotes: Array.isArray(result?.footnotes) ? result.footnotes.map(ascii) : [],
  };
}

function comparisonsCsv(list) {
  const rows = [
    [
      "scenario",
      "saved_at",
      "contacts",
      "sends",
      "billing",
      "vendor",
      "plan",
      "monthly_usd",
      "yearly_usd",
      "twelve_month_total_usd",
    ],
  ];
  for (const c of list) {
    const meta = [c.name, c.savedAt ?? "", c.contacts ?? "", c.sends ?? "", c.billing ?? ""];
    if (!c.lines.length) {
      rows.push([...meta, "no platform lines stored", "", "", "", ""]);
      continue;
    }
    for (const line of c.lines) {
      rows.push([
        ...meta,
        line.vendor,
        line.plan,
        line.monthly.toFixed(2),
        line.yearly.toFixed(2),
        line.yearly.toFixed(2),
      ]);
    }
    rows.push([
      ...meta,
      "TOTAL",
      "",
      c.totalMonthly === null ? "" : c.totalMonthly.toFixed(2),
      c.totalYearly === null ? "" : c.totalYearly.toFixed(2),
      c.totalYearly === null ? "" : c.totalYearly.toFixed(2),
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

async function comparisonsPdf(list) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);
  const monoBold = await doc.embedFont(StandardFonts.CourierBold);
  const W = 595.28;
  const H = 841.89;
  const M = 56;
  let page = doc.addPage([W, H]);
  let pageNo = 1;
  let y = H - 64;

  const footer = () => {
    page.drawText("Email Marketing Cost Calculator — every figure from dated captures of the vendors' own pricing pages", {
      x: M,
      y: 40,
      size: 7.5,
      font,
      color: MUTED,
    });
    const label = `Page ${pageNo}`;
    page.drawText(label, { x: W - M - font.widthOfTextAtSize(label, 7.5), y: 40, size: 7.5, font, color: MUTED });
  };
  const newPage = () => {
    footer();
    page = doc.addPage([W, H]);
    pageNo += 1;
    y = H - 64;
  };
  const ensure = (needed) => {
    if (y - needed < 64) newPage();
  };
  const right = (text, xRight, size, f) => page.drawText(text, { x: xRight - f.widthOfTextAtSize(text, size), y, size, font: f, color: PETROL });
  const wrap = (text, size, f, width) => {
    const words = ascii(text).split(" ").filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };

  // Branded header, identical on every report.
  page.drawText("Email Marketing Cost Comparison", { x: M, y, size: 18, font: bold, color: PETROL });
  y -= 18;
  page.drawText("Branded report — prepared from dated captures of each vendor's own pricing page.", {
    x: M,
    y,
    size: 9.5,
    font,
    color: MUTED,
  });
  y -= 10;
  page.drawRectangle({ x: M, y, width: 210, height: 3, color: AMBER });
  y -= 26;

  for (const c of list) {
    ensure(120);
    page.drawText(c.name, { x: M, y, size: 13, font: bold, color: PETROL });
    y -= 15;
    const meta = [
      c.contacts ? `${Number(c.contacts).toLocaleString("en-US")} contacts` : null,
      c.sends !== null && c.sends !== undefined ? `${Number(c.sends).toLocaleString("en-US")} sends` : null,
      c.billing ? `${c.billing} billing` : null,
      c.savedAt ? `saved ${String(c.savedAt).slice(0, 10)}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    if (meta) {
      page.drawText(meta, { x: M, y, size: 8.5, font, color: MUTED });
      y -= 18;
    }
    ensure(60);
    page.drawText("VENDOR", { x: M, y, size: 8, font: bold, color: MUTED });
    page.drawText("PLAN", { x: 236, y, size: 8, font: bold, color: MUTED });
    page.drawText("MONTHLY", { x: 372, y, size: 8, font: bold, color: MUTED });
    page.drawText("YEARLY", { x: 468, y, size: 8, font: bold, color: MUTED });
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: AMBER });
    y -= 14;
    if (!c.lines.length) {
      page.drawText("No platform lines are stored for this comparison.", { x: M, y, size: 9, font, color: MUTED });
      y -= 16;
    }
    for (const line of c.lines) {
      ensure(34);
      page.drawText(line.vendor, { x: M, y, size: 10, font: bold, color: PETROL });
      page.drawText(line.plan, { x: 236, y, size: 8.5, font, color: MUTED });
      right(usd(line.monthly), 430, 10, mono);
      right(usd(line.yearly), 539.28 - 12, 10, mono);
      y -= 12;
      if (line.stamps) {
        page.drawText(ascii(line.stamps).slice(0, 110), { x: M, y, size: 7.5, font, color: MUTED });
        y -= 11;
      }
      y -= 4;
    }
    ensure(30);
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: AMBER });
    y -= 14;
    if (c.totalMonthly !== null) {
      page.drawText("Total", { x: M, y, size: 10.5, font: bold, color: PETROL });
      right(usd(c.totalMonthly), 430, 10.5, monoBold);
      right(usd(c.totalYearly), 539.28 - 12, 10.5, monoBold);
      y -= 20;
    }

    // Side-by-side 12-month projection: running totals per platform, straight
    // from the receipt's own monthly figures.
    if (c.lines.length) {
      ensure(200);
      page.drawText("12-month projection — running total per platform", { x: M, y, size: 11, font: bold, color: PETROL });
      y -= 16;
      page.drawText("MONTH", { x: M, y, size: 7.5, font: bold, color: MUTED });
      const columns = c.lines.map((line, index) => ({
        vendor: line.vendor,
        xRight: 330 + index * 70,
      }));
      for (const col of columns) page.drawText(col.vendor.toUpperCase().slice(0, 10), { x: col.xRight - 62, y, size: 7.5, font: bold, color: MUTED });
      y -= 5;
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: AMBER });
      y -= 13;
      const running = new Map(c.lines.map((line) => [line.vendor, 0]));
      for (let month = 1; month <= 12; month += 1) {
        ensure(16);
        page.drawText(String(month), { x: M, y, size: 9, font: mono, color: PETROL });
        for (const col of columns) {
          const line = c.lines.find((l) => l.vendor === col.vendor);
          const next = (running.get(col.vendor) ?? 0) + (line?.monthly ?? 0);
          running.set(col.vendor, next);
          right(`$${next.toFixed(2)}`, col.xRight, 9, mono);
        }
        y -= 13;
      }
      y -= 8;
    }
    if (c.method) {
      ensure(30);
      for (const lineText of wrap(`Method: ${c.method}`, 8, font, W - 2 * M)) {
        page.drawText(lineText, { x: M, y, size: 8, font, color: MUTED });
        y -= 11;
      }
      y -= 2;
    }
    for (const note of c.notices) {
      ensure(24);
      for (const lineText of wrap(note, 8, font, W - 2 * M)) {
        page.drawText(lineText, { x: M, y, size: 8, font, color: MUTED });
        y -= 11;
      }
      y -= 2;
    }
    for (const note of c.footnotes) {
      ensure(24);
      for (const lineText of wrap(note, 7.5, font, W - 2 * M)) {
        page.drawText(lineText, { x: M, y, size: 7.5, font, color: MUTED });
        y -= 10;
      }
      y -= 4;
    }
    y -= 14;
  }
  footer();
  return doc.save();
}

async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

export async function handleExports(request, env, pathname, method) {
  if (method !== "POST") return errorJson(405, "method_not_allowed");
  const kind = pathname === "/api/exports/csv" ? "csv" : pathname === "/api/exports/pdf" ? "pdf" : null;
  if (!kind) return errorJson(404, "not_found");
  const session = await readSession(env, request);
  if (!session) return errorJson(401, "auth_required");
  if (!rateLimit(`w:${session.user_sub}`, 20, 3600 * 1000, "exports")) return errorJson(429, "rate_limited");
  const tier = baseTier(await activeTierFor(env, session.user_sub));
  if (!PAID_TIERS.includes(tier)) {
    return errorJson(402, "payments_not_set_up", "This account has no active subscription.");
  }
  if (kind === "pdf" && tier !== "pro") {
    return errorJson(403, "tier_required", "Branded PDF reports are part of Pro.");
  }
  const body = await readBody(request);
  if (!body) return errorJson(422, "validation_failed", "The request body must be JSON.");

  const limit = TIER_LIMITS[tier].exports_per_month;
  const used = (await usageFor(env, session.user_sub)).exports_per_month;
  if (typeof limit === "number" && used >= limit) {
    return errorJson(403, "quota_exceeded", `Your plan allows ${limit} exports a month.`);
  }

  const comparisons = [];
  if (typeof body.scenario_id === "string" && body.scenario_id) {
    const row = await env.DB.prepare(
      "SELECT id, name, contacts, sends, billing_period, result, created_at FROM scenarios WHERE id = ? AND user_sub = ?",
    )
      .bind(body.scenario_id, session.user_sub)
      .first();
    if (!row) return errorJson(404, "not_found");
    comparisons.push(normalize(row));
  } else if (body.all === true) {
    const found = await env.DB.prepare(
      "SELECT id, name, contacts, sends, billing_period, result, created_at FROM scenarios WHERE user_sub = ? ORDER BY created_at DESC LIMIT 100",
    )
      .bind(session.user_sub)
      .all();
    for (const row of found.results ?? []) comparisons.push(normalize(row));
    if (!comparisons.length) return errorJson(422, "validation_failed", "No saved comparisons to export yet.");
  } else if (body.comparison && typeof body.comparison === "object") {
    const c = body.comparison;
    comparisons.push(
      normalize({
        name: c.name ?? "Current comparison",
        contacts: c.contacts,
        sends: c.sends,
        billing_period: c.billing,
        created_at: new Date().toISOString(),
        result: c.result,
      }),
    );
  } else {
    return errorJson(422, "validation_failed", "Send a comparison, a scenario_id, or all: true.");
  }

  // One export action, one tick against the plan's monthly cap.
  const month = utcMonth();
  const existing = await env.DB.prepare(
    "SELECT exports FROM usage_counters WHERE user_sub = ? AND month = ?",
  )
    .bind(session.user_sub, month)
    .first();
  const nextUsed = (existing?.exports ?? 0) + 1;
  if (existing) {
    await env.DB.prepare("UPDATE usage_counters SET exports = ? WHERE user_sub = ? AND month = ?")
      .bind(nextUsed, session.user_sub, month)
      .run();
  } else {
    await env.DB.prepare(
      "INSERT INTO usage_counters (user_sub, month, calculations, exports) VALUES (?, ?, 0, 1)",
    )
      .bind(session.user_sub, month)
      .run();
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const counted = {
    "x-exports-used": String(nextUsed),
    "x-exports-limit": limit === null || limit === undefined ? "" : String(limit),
  };
  if (kind === "csv") {
    return new Response(comparisonsCsv(comparisons), {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="comparisons-${stamp}.csv"`,
        "cache-control": "no-store",
        ...counted,
      },
    });
  }
  const bytes = await comparisonsPdf(comparisons);
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="comparison-${stamp}.pdf"`,
      "cache-control": "no-store",
      ...counted,
    },
  });
}
