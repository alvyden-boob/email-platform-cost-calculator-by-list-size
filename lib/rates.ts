// Dated pricing model for the five covered platforms. Every figure traces to
// the vendor's own published pricing page:
// - Mailchimp: mailchimp.com/pricing/ captured 2 December 2026; the free
//   limit was re-checked against the live page on 3 December 2026 and
//   corrected from 500 to 250 contacts (logged at /updates/).
// - Brevo: brevo.com/pricing.md, Brevo's own machine-readable catalog
//   (generated 29 September 2026), fetched 3 December 2026 — brevo-catalog.ts.
// - Klaviyo: klaviyo.com/pricing, checked 3 December 2026. Its $1 first
//   month is a limited-time promotion and is always labeled as one.
// - MailerLite: mailerlite.com/pricing.md, MailerLite's own machine-readable
//   catalog (updated 8 September 2026), checked 9 December 2026 —
//   mailerlite-catalog.ts. Plans were renamed 16 June 2026 (Growing
//   Business → Comfort, Advanced → Power).
// - Kit: kit.com/pricing, checked 9 December 2026 — kit-catalog.ts. Kit's
//   page renders tier prices in a JavaScript slider, so its dollar figures
//   are anchored to two independent August-2026 reviews and every Kit paid
//   quote carries the estimate stamp.
import { brevoPick, type BrevoQuoteData } from "./brevo-catalog";
import { mailerlitePick, MAILERLITE_FREE, type MailerLiteQuoteData } from "./mailerlite-catalog";
import { kitPick, KIT_FREE, type KitQuoteData } from "./kit-catalog";

export const MAILCHIMP = "Mailchimp";
export const BREVO = "Brevo";
export const KLAVIYO = "Klaviyo";
export const MAILERLITE = "MailerLite";
export const KIT = "Kit";

/** The capture sweep the capture table cites (baseline 2 Dec, re-checked). */
export const CAPTURED_AT = "2026-12-03";
/** The second capture sweep: MailerLite and Kit, checked 9 Dec 2026. */
export const CAPTURED_AT_SECOND = "2026-12-09";
/** The date the receipt head prints. */
export const CAPTURED_ON_LABEL = "3 Dec 2026";
export const CAPTURED_ON_LABEL_SECOND = "9 Dec 2026";
/** The receipt head covers both sweeps. */
export const CAPTURED_ON_HEAD_LABEL = "3 & 9 Dec 2026";
const CHECKED_STAMP = "checked 3 Dec";
const CHECKED_STAMP_SECOND = "checked 9 Dec";

export const CONTACTS_MAX = 2_000_000;
export const SENDS_MAX = 500_000;

export type QuoteLine = {
  vendor: string;
  plan: string;
  monthly: number;
  yearly: number;
  annualCaptured: boolean;
  approximate: boolean;
  beyondCapture: boolean;
  stamps: string[];
  warning?: string;
  notes: string[];
  capturedOn: string;
  basis: string;
  /** Published subscriber/contact cap when this line is a free tier (drives the free-fit tip). */
  freeContactCap?: number;
};

export type Receipt = {
  lines: QuoteLine[];
  totalMonthly: number;
  totalYearly: number;
  footnotes: string[];
  method: string;
  notices: string[];
};

/* ---------- Mailchimp ---------- */

const MC_FREE_CONTACTS = 250;
const MC_FREE_SENDS = 500;
const MC_SMS_NOTE =
  "Mailchimp sells SMS as in-app credit blocks and requires an application; no price is published, so this figure stays email-only.";

export function mailchimpQuote(contacts: number, sends: number, sms: boolean): QuoteLine {
  const smsNotes = sms ? [MC_SMS_NOTE] : [];
  if (contacts <= MC_FREE_CONTACTS && sends <= MC_FREE_SENDS) {
    const contactHeadroom = MC_FREE_CONTACTS - contacts;
    const sendHeadroom = MC_FREE_SENDS - sends;
    return {
      vendor: MAILCHIMP,
      freeContactCap: MC_FREE_CONTACTS,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      annualCaptured: true,
      approximate: false,
      beyondCapture: false,
      stamps: ["free tier", CHECKED_STAMP],
      warning:
        contactHeadroom > 0 && contactHeadroom <= 50
          ? `Only ${contactHeadroom} contact${contactHeadroom === 1 ? "" : "s"} of headroom before Mailchimp's paid entry plan.`
          : sendHeadroom >= 0 && sendHeadroom <= 100
            ? "Your monthly volume is near Free's 500-email cap; past it Mailchimp pauses sending until you upgrade."
            : undefined,
      notes: [
        `Mailchimp's live pricing page (3 December 2026): Free includes one audience with a maximum of ${MC_FREE_CONTACTS} contacts and up to ${MC_FREE_SENDS} sends a month (250 a day). Sending pauses if a limit is exceeded.`,
        ...smsNotes,
      ],
      capturedOn: CAPTURED_ON_LABEL,
      basis: "contacts and sends",
    };
  }
  const cutoffWarning =
    contacts > MC_FREE_CONTACTS
      ? `You are past Mailchimp's ${MC_FREE_CONTACTS}-contact Free cutoff, so its paid entry plan applies.`
      : "Free covers only 500 emails a month; your volume needs a paid plan.";
  const overageNote = "Paid plans bill overage fees if a contact or email limit is exceeded.";
  if (contacts <= 500) {
    return {
      vendor: MAILCHIMP,
      plan: "Essentials",
      monthly: 13,
      yearly: 156,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      stamps: ["estimate", CHECKED_STAMP],
      warning: cutoffWarning,
      notes: [
        "Essentials runs $13.00 a month for the first 12 months at the 500-contact step, sending up to 6,000 emails a month.",
        overageNote,
        ...smsNotes,
      ],
      capturedOn: CAPTURED_ON_LABEL,
      basis: "contacts",
    };
  }
  if (contacts <= 1_500) {
    const sendNote =
      sends > 6_000
        ? " Your monthly volume is past the captured 6,000-email step; send limits rise with contact steps, so confirm at checkout."
        : "";
    return {
      vendor: MAILCHIMP,
      plan: "Standard",
      monthly: 20,
      yearly: 240,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      stamps: ["estimate", CHECKED_STAMP],
      warning: cutoffWarning,
      notes: [
        `Standard runs $20.00 a month for the first 12 months at the entry contact step, sending up to 6,000 emails a month.${sendNote}`,
        "Mailchimp's Standard price rises in contact steps above the entry; the exact step is confirmed at checkout.",
        overageNote,
        ...smsNotes,
      ],
      capturedOn: CAPTURED_ON_LABEL,
      basis: "contacts",
    };
  }
  const discounted = contacts >= 10_000;
  return {
    vendor: MAILCHIMP,
    plan: discounted ? "Standard — 15% off, first 12 months" : "Standard — from",
    monthly: discounted ? 17 : 20,
    yearly: discounted ? 204 : 240,
    annualCaptured: false,
    approximate: true,
    beyondCapture: true,
    stamps: ["confirm at checkout", CHECKED_STAMP],
    warning:
      "Your list sits above the captured entry step; Mailchimp prices Standard in contact steps, so treat this as the floor.",
    notes: [
      discounted
        ? "The 15% discount applies to Standard from 10,000 contacts for the first 12 months; the figure applies it to the entry step, so it is the floor."
        : "Mailchimp publishes the Standard entry step ($20.00 a month for 12 months) and the 15% discount from 10,000 contacts; the step for your exact list size is confirmed at checkout.",
      overageNote,
      ...smsNotes,
    ],
    capturedOn: CAPTURED_ON_LABEL,
    basis: "contacts",
  };
}

/* ---------- Brevo ---------- */

function brevoLine(data: BrevoQuoteData, sms: boolean, sends: number): QuoteLine {
  const notes: string[] = sms
    ? [
        "Brevo's catalog publishes no SMS rates — SMS is a paid add-on priced per message and country, so this figure stays email-only.",
      ]
    : [];
  if (data.free) {
    return {
      vendor: BREVO,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      annualCaptured: true,
      approximate: false,
      beyondCapture: false,
      stamps: ["free tier", CHECKED_STAMP],
      notes,
      capturedOn: CAPTURED_ON_LABEL,
      basis: "monthly emails",
      warning: data.nearDailyCeiling
        ? "Your monthly volume is near Brevo's 300-a-day ceiling; past about 9,000 a month the Starter entry applies."
        : undefined,
    };
  }
  return {
    vendor: BREVO,
    plan: data.plan,
    monthly: data.monthly,
    yearly: data.yearly,
    annualCaptured: true,
    approximate: false,
    beyondCapture: data.beyondCapture,
    stamps: data.beyondCapture ? ["confirm at checkout", CHECKED_STAMP] : [CHECKED_STAMP],
    warning: data.beyondCapture
      ? "Past the captured email ceilings; Brevo prices bigger volumes by custom quote — this entry figure is the floor."
      : undefined,
    notes: [...notes, `${data.detail} Catalog checked 3 December 2026.`],
    capturedOn: CAPTURED_ON_LABEL,
    basis: "monthly email volume (contact caps per tier)",
  };
}

/* ---------- Klaviyo ---------- */

const KV_FREE_PROFILES = 250;
const KV_FREE_SENDS = 500;
const KV_ANCHOR_10K = 150;
export const KV_PROMO_NOTE =
  "Klaviyo is advertising a limited-time $1 first month on an eligible plan (checked 3 December 2026) — a promotion, not the regular price. The figures here are regular prices.";
const KV_SMS_NOTE =
  "SMS is usage-based on Klaviyo: US from $0.011 per SMS and $0.02 per MMS (toll-free), beyond the $5 of mobile messages every plan includes.";

export function klaviyoQuote(contacts: number, sends: number, sms: boolean): QuoteLine {
  const notes: string[] = sms ? [KV_SMS_NOTE] : [];
  if (contacts <= KV_FREE_PROFILES && sends <= KV_FREE_SENDS) {
    const headroom = KV_FREE_PROFILES - contacts;
    return {
      vendor: KLAVIYO,
      plan: "Free",
      freeContactCap: KV_FREE_PROFILES,
      monthly: 0,
      yearly: 0,
      annualCaptured: true,
      approximate: false,
      beyondCapture: false,
      stamps: ["free tier", CHECKED_STAMP],
      warning:
        headroom > 0 && headroom <= 50
          ? `Only ${headroom} active profile${headroom === 1 ? "" : "s"} of headroom before Klaviyo's first paid step.`
          : undefined,
      notes: [
        ...notes,
        "Klaviyo Free holds 250 active profiles and sends up to 500 emails a month; every plan includes $5 of mobile messages a month.",
      ],
      capturedOn: CAPTURED_ON_LABEL,
      basis: "active profiles",
    };
  }
  if (contacts <= 500) {
    const entry = sms ? 25 : 20;
    return {
      vendor: KLAVIYO,
      plan: sms ? "Marketing (SMS-capable)" : "Email — first paid step",
      monthly: entry,
      yearly: entry * 12,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      stamps: ["estimate", CHECKED_STAMP],
      notes: [
        ...notes,
        sms
          ? "With SMS in the estimate, the Marketing plan is the entry that carries it: $25 a month at 500 active profiles ($25 struck to $1 first month on the vendor's page — limited time)."
          : "Klaviyo's Email plan starts at $20 a month at 500 active profiles (5,000 emails).",
      ],
      capturedOn: CAPTURED_ON_LABEL,
      basis: "active profiles",
    };
  }
  const entry = sms ? 25 : 20;
  const slope = (KV_ANCHOR_10K - 20) / (10_000 - 500);
  const monthly = Math.round(entry + (contacts - 500) * slope);
  const beyond = contacts > 10_000;
  return {
    vendor: KLAVIYO,
    plan: sms ? "Marketing (SMS-capable)" : "Email — next steps",
    monthly,
    yearly: monthly * 12,
    annualCaptured: false,
    approximate: true,
    beyondCapture: beyond,
    stamps: beyond ? ["confirm at checkout", CHECKED_STAMP] : ["estimate", CHECKED_STAMP],
    warning: beyond
      ? "Past the captured 10,000-profile anchor; Klaviyo's steps rise above it, so this straight-line figure is a floor."
      : undefined,
    notes: [
      ...notes,
      `Klaviyo publishes step prices, not a formula; this is a straight line between the captured points — $${entry} at 500 profiles, about $${KV_ANCHOR_10K} at 10,000.`,
    ],
    capturedOn: CAPTURED_ON_LABEL,
    basis: "active profiles",
  };
}

/* ---------- MailerLite ---------- */

function mailerliteLine(data: MailerLiteQuoteData): QuoteLine {
  if (data.free) {
    return {
      vendor: MAILERLITE,
      plan: data.plan,
      monthly: 0,
      yearly: 0,
      annualCaptured: true,
      approximate: false,
      beyondCapture: false,
      freeContactCap: MAILERLITE_FREE.maxSubscribers,
      stamps: ["free tier", CHECKED_STAMP_SECOND],
      notes: [`${data.detail} Catalog checked 9 December 2026.`],
      capturedOn: CAPTURED_ON_LABEL_SECOND,
      basis: "contacts and sends",
    };
  }
  const comfort = data.plan.startsWith("Comfort");
  return {
    vendor: MAILERLITE,
    plan: data.plan,
    monthly: data.monthly,
    yearly: data.yearly,
    annualCaptured: comfort,
    approximate: false,
    beyondCapture: data.beyondCapture,
    stamps: data.beyondCapture ? ["confirm at checkout", CHECKED_STAMP_SECOND] : [CHECKED_STAMP_SECOND],
    warning: data.beyondCapture
      ? "Past the catalog's 100,000-contact ceiling; MailerLite prices bigger tiers at checkout — this captured figure is the floor."
      : undefined,
    notes: [`${data.detail} Catalog checked 9 December 2026.`],
    capturedOn: CAPTURED_ON_LABEL_SECOND,
    basis: "contacts and sends",
  };
}

/* ---------- Kit ---------- */

function kitLine(data: KitQuoteData): QuoteLine {
  const yearlyNote =
    "Kit advertises about two months free on annual billing, so the yearly figure printed is the no-discount floor (monthly × 12).";
  return {
    vendor: KIT,
    plan: data.plan,
    monthly: data.monthly,
    yearly: data.yearly,
    annualCaptured: false,
    approximate: !data.free,
    beyondCapture: data.beyondCapture,
    freeContactCap: data.free ? KIT_FREE.maxSubscribers : undefined,
    stamps: data.free
      ? ["free tier", CHECKED_STAMP_SECOND]
      : data.beyondCapture
        ? ["estimate", "confirm at checkout", CHECKED_STAMP_SECOND]
        : ["estimate", CHECKED_STAMP_SECOND],
    warning: data.beyondCapture
      ? "Past the captured 25,000-subscriber step; Kit prices bigger steps at checkout — this captured figure is the floor."
      : undefined,
    notes: data.free
      ? [`${data.detail} Pricing page checked 9 December 2026.`]
      : [`${data.detail} Pricing page checked 9 December 2026. ${yearlyNote}`],
    capturedOn: CAPTURED_ON_LABEL_SECOND,
    basis: "contacts (sends never capped)",
  };
}

/* ---------- the receipt ---------- */

export function buildQuotes(contacts: number | null, sends: number | null, options?: { sms?: boolean }): Receipt {
  const sms = options?.sms ?? false;
  const c = Math.max(0, Math.floor(contacts ?? 0));
  const s = Math.max(0, Math.floor(sends ?? 0));
  const lines: QuoteLine[] = [
    mailchimpQuote(c, s, sms),
    brevoLine(brevoPick(c, s), sms, s),
    klaviyoQuote(c, s, sms),
    mailerliteLine(mailerlitePick(c, s)),
    kitLine(kitPick(c, s)),
  ];
  const totalMonthly = lines.reduce((sum, line) => sum + line.monthly, 0);
  const totalYearly = lines.reduce((sum, line) => sum + line.yearly, 0);
  const notices: string[] = [];
  const headroom = 250 - c;
  if (headroom > 0 && headroom <= 50) {
    notices.push(
      `You are within ${headroom} contact${headroom === 1 ? "" : "s"} of the free cutoffs: Mailchimp's and Klaviyo's free tiers both stop at 250 contacts.`,
    );
  }
  if (lines[2].monthly > 0) {
    notices.push(KV_PROMO_NOTE);
  }
  const footnotes = [
    "Estimates cover platform fees only — sending rules such as CAN-SPAM compliance are the sender's own obligation, not a line item.",
    'Yearly figures stamped "estimate" are monthly × 12 where the vendor publishes no annual price.',
  ];
  const method = `Each vendor is placed in its own captured tier for ${c.toLocaleString("en-US")} contacts and ${s.toLocaleString("en-US")} emails a month${sms ? ", with each vendor's published SMS terms applied or noted" : ""}. Mailchimp: free under 250 contacts and 500 emails, then the Essentials/Standard entry steps. Brevo: contact caps per email-volume tier from the vendor's catalog (base price + credit band). Klaviyo: profile steps, straight line between captured points. MailerLite: the cheapest Comfort tier covering both the contacts and the sends (Comfort includes 10× its tier's contact ceiling in emails a month, and its annual billing takes 10% off); when no Comfort tier covers the sends, the smallest Power tier covering the contacts — MailerLite's Power plan sends without a monthly cap, subject to its fair-use policy, and the vendor auto-bumps the tier rather than billing overage. Kit: a straight line between the captured Creator steps — Kit never caps sends on any plan, and its tier figures are anchored to reported prices, so checkout confirms the exact step. Totals are the sum of the five plans; sources checked 3 and 9 December 2026.`;
  return { lines, totalMonthly, totalYearly, footnotes, method, notices };
}

/* ---------- the dated capture table ---------- */

export const CAPTURE_TABLE = [
  { vendor: MAILCHIMP, item: "Free — 250 contacts, 500 emails a month", monthly: "$0", yearly: "$0" },
  { vendor: MAILCHIMP, item: "Essentials — entry, first 12 months", monthly: "$13.00", yearly: "$156 (monthly × 12)" },
  { vendor: MAILCHIMP, item: "Standard — entry, first 12 months", monthly: "$20.00", yearly: "$240 (monthly × 12)" },
  { vendor: MAILCHIMP, item: "Standard — 10,000+ contacts, 15% off", monthly: "$17.00", yearly: "$204 (monthly × 12)" },
  { vendor: BREVO, item: "Free — 300 emails a day (about 9,000 a month)", monthly: "$0", yearly: "$0" },
  { vendor: BREVO, item: "Starter — 5,000-email tier (500 contacts)", monthly: "$9.00", yearly: "$97" },
  { vendor: BREVO, item: "Starter — 20,000-email tier (500,000 contacts)", monthly: "$32.00", yearly: "$345" },
  { vendor: BREVO, item: "Standard — entry (5,000 emails)", monthly: "$18.00", yearly: "$194" },
  { vendor: BREVO, item: "Professional — 1–150,000 emails included", monthly: "$499.00", yearly: "$5,389" },
  { vendor: KLAVIYO, item: "Free — 250 profiles, 500 emails a month", monthly: "$0", yearly: "$0" },
  { vendor: KLAVIYO, item: "Email — 500 profiles", monthly: "$20.00", yearly: "$240 (monthly × 12)" },
  { vendor: KLAVIYO, item: "Marketing — 500 profiles ($1 first month, limited time)", monthly: "$25.00", yearly: "$300 (monthly × 12)" },
  { vendor: MAILERLITE, item: "Free — 250 contacts, 2,500 emails a month, 2 seats", monthly: "$0", yearly: "$0" },
  { vendor: MAILERLITE, item: "Comfort — 15,000-contact tier (150,000 emails included)", monthly: "$129.00", yearly: "$1,393 (annual, 10% off)" },
  { vendor: MAILERLITE, item: "Comfort — 100,000-contact tier (1,000,000 emails included)", monthly: "$439.00", yearly: "$4,741 (annual, 10% off)" },
  { vendor: MAILERLITE, item: "Power — 10,000-contact tier (no monthly send cap)", monthly: "$129.00", yearly: "$1,548 (monthly × 12)" },
  { vendor: KIT, item: "Free (Newsletter) — 10,000 subscribers, sends uncapped", monthly: "$0", yearly: "$0" },
  { vendor: KIT, item: "Creator — 10,000-subscriber step", monthly: "$139.00", yearly: "$1,668 (monthly × 12)" },
  { vendor: KIT, item: "Creator — 25,000-subscriber step", monthly: "$199.00", yearly: "$2,388 (monthly × 12)" },
];

export const rateCaptures = [
  {
    vendor: MAILCHIMP,
    sourceUrl: "https://mailchimp.com/pricing/",
    checkedOn: CAPTURED_AT,
    blurb:
      "Baseline capture 2 December 2026; the free limit was corrected to 250 contacts against the live page on 3 December 2026.",
  },
  {
    vendor: BREVO,
    sourceUrl: "https://www.brevo.com/pricing/",
    checkedOn: CAPTURED_AT,
    blurb:
      "Modeled from Brevo's own pricing catalog (brevo.com/pricing.md, generated 29 September 2026): contact caps per email-volume tier.",
  },
  {
    vendor: KLAVIYO,
    sourceUrl: "https://www.klaviyo.com/pricing",
    checkedOn: CAPTURED_AT,
    blurb:
      "Profile steps read from Klaviyo's pricing page; the $1 first month is a limited-time promotion and is labeled as one.",
  },
  {
    vendor: MAILERLITE,
    sourceUrl: "https://www.mailerlite.com/pricing",
    checkedOn: CAPTURED_AT_SECOND,
    blurb:
      "Read from MailerLite's own machine-readable catalog (mailerlite.com/pricing.md, updated 8 September 2026), with MailerLite's June 2026 plan rename applied (Growing Business → Comfort, Advanced → Power).",
  },
  {
    vendor: KIT,
    sourceUrl: "https://kit.com/pricing",
    checkedOn: CAPTURED_AT_SECOND,
    blurb:
      "Plan structure from Kit's pricing page; tier dollar figures are anchored to two independent August-2026 reviews because Kit's page renders prices in a JavaScript slider — checkout confirms the exact step.",
  },
];

export const PRICING_URLS: Record<string, string> = Object.fromEntries(
  rateCaptures.map((capture) => [capture.vendor, capture.sourceUrl]),
);
