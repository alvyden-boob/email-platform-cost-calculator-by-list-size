// Dated pricing captures for the three launch platforms.
//
// Every figure in this file was read from the vendor's own published pricing
// page on 2 December 2026 (the home page's capture table cites each one with an
// outbound link). Nothing is invented: where a vendor's step pricing runs past
// what the capture pins, the quote says so instead of guessing. This module is
// the site's single source of truth for prices — pages render the receipt from
// it, never from hand-typed numbers.

export type RateCapture = {
  vendor: string;
  sourceUrl: string;
  checkedOn: string; // the date the pricing page was captured, ISO
};

export type PlatformQuote = {
  vendor: string;
  plan: string;
  monthly: number; // USD per month
  yearly: number; // USD per year; the vendor's own annual price when annualCaptured
  annualCaptured: boolean;
  approximate: boolean; // figure is an estimate between captured anchors
  beyondCapture: boolean; // list sits outside what the capture pins
  basis: "contacts" | "sends";
  notes: string[]; // receipt footnotes, each tied to the capture
  warning?: string; // free-tier cutoff or cap the visitor should know
};

export const CAPTURED_ON_LABEL = "2 Dec 2026";
export const CAPTURED_AT = "2026-12-02";

const MAILCHIMP: RateCapture = {
  vendor: "Mailchimp",
  sourceUrl: "https://mailchimp.com/pricing/",
  checkedOn: CAPTURED_AT,
};
const BREVO: RateCapture = {
  vendor: "Brevo",
  sourceUrl: "https://www.brevo.com/pricing/",
  checkedOn: CAPTURED_AT,
};
const KLAVIYO: RateCapture = {
  vendor: "Klaviyo",
  sourceUrl: "https://www.klaviyo.com/pricing",
  checkedOn: CAPTURED_AT,
};

export const rateCaptures: RateCapture[] = [MAILCHIMP, BREVO, KLAVIYO];

export const CONTACTS_MAX = 2_000_000;
export const SENDS_MAX = 500_000;

/**
 * Mailchimp — priced by contact count.
 * Captured 2 Dec 2026: Free up to 500 contacts (1,000 emails a month);
 * Standard from $20.00/month for the first 12 months; a 15% discount applies
 * from 10,000 contacts. No annual price was captured, so the yearly figure is
 * the monthly price × 12 and says so.
 */
function mailchimpQuote(contacts: number, sends: number | null): PlatformQuote {
  if (contacts <= 500 && (sends === null || sends <= 1000)) {
    const notes = ["Free tier covers 500 contacts with a 1,000-emails-a-month cap (captured 2 Dec 2026)."];
    if (sends === null) notes.push("Enter your monthly send volume to check it against Mailchimp's Free cap.");
    return {
      vendor: MAILCHIMP.vendor,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      basis: "contacts",
      notes,
    };
  }
  const notes = [
    "Standard's entry price is $20.00 a month for the first 12 months (captured 2 Dec 2026); the regular rate applies after the intro period.",
    "Mailchimp discounts 15% from 10,000 contacts at checkout; the capture pins the entry step, not every step.",
    "No Mailchimp annual price was captured, so the yearly figure is the monthly price × 12.",
  ];
  if (contacts <= 500) {
    notes.unshift("Your monthly sends pass the Free tier's 1,000-emails-a-month cap, so the first paid step is shown.");
  }
  return {
    vendor: MAILCHIMP.vendor,
    plan: "Standard",
    monthly: 20,
    yearly: 240,
    annualCaptured: false,
    approximate: contacts > 1000,
    beyondCapture: contacts > 1000,
    basis: "contacts",
    notes,
    warning:
      contacts > 1000
        ? "Your list sits above the captured entry point; Mailchimp's price rises in contact steps — confirm the step at checkout."
        : undefined,
  };
}

/**
 * Brevo — priced by monthly send volume; contacts are unlimited.
 * Captured 2 Dec 2026: Free plan (300 emails a day); Starter $9/mo or $97/yr;
 * Standard $18/mo or $194/yr; Professional $499/mo or $5,389/yr.
 * Starter's $97 annual price is the vendor's own captured figure.
 */
function brevoQuote(contacts: number, sends: number | null): PlatformQuote {
  void contacts; // Brevo does not price by contacts
  const volume = sends ?? 0;
  if (volume <= 300) {
    const notes = ["Free tier covers 300 emails a day on an unlimited contact list (captured 2 Dec 2026)."];
    if (sends === null) notes.push("Enter your monthly send volume to check it against Brevo's Free plan.");
    return {
      vendor: BREVO.vendor,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      basis: "sends",
      notes,
    };
  }
  const beyond = volume > 10_000;
  const notes = [
    "Brevo prices by monthly send volume, not contacts; Starter is the first paid step captured 2 Dec 2026 (Standard $18/mo, Professional $499/mo were also captured).",
    "Brevo publishes annual prices: Starter $97 a year (used here) and Standard $194 a year.",
  ];
  if (beyond) {
    notes.push(
      "Your send volume is far above the captured entry point and Brevo's step table was not captured — confirm your send step at checkout.",
    );
  }
  return {
    vendor: BREVO.vendor,
    plan: "Starter",
    monthly: 9,
    yearly: 97,
    annualCaptured: true,
    approximate: false,
    beyondCapture: beyond,
    basis: "sends",
    notes,
    warning: beyond ? "Starter's $9 is the first paid step, not a quote for high volume." : undefined,
  };
}

/**
 * Klaviyo — priced by active profiles.
 * Captured 2 Dec 2026: free up to 250 profiles (500 emails a month); the first
 * paid email step is $20/month for 251–500 profiles; a 10,000-profile list runs
 * roughly $150/month. Between the captured anchors the figure is an honest
 * straight-line estimate, labelled ≈; above 10,000 profiles nothing was
 * captured, so the receipt says to confirm at checkout.
 */
function klaviyoQuote(contacts: number, sends: number | null): PlatformQuote {
  const atTenThousand = 150;
  const atFiveHundred = 20;
  const perProfile = (atTenThousand - atFiveHundred) / (10_000 - 500);
  if (contacts <= 250 && (sends === null || sends <= 500)) {
    const notes = ["Free tier covers 250 profiles with a 500-emails-a-month cap (captured 2 Dec 2026)."];
    if (sends === null) notes.push("Enter your monthly send volume to check it against Klaviyo's Free cap.");
    return {
      vendor: KLAVIYO.vendor,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      basis: "contacts",
      notes,
    };
  }
  if (contacts <= 500) {
    return {
      vendor: KLAVIYO.vendor,
      plan: "Email — first paid step",
      monthly: 20,
      yearly: 240,
      annualCaptured: false,
      approximate: false,
      beyondCapture: false,
      basis: "contacts",
      notes: [
        "Klaviyo's first paid email step is $20 a month for 251–500 profiles (captured 2 Dec 2026).",
        ...(contacts <= 250 ? ["Your monthly sends pass the Free tier's 500-emails-a-month cap, so the first paid step is shown."] : []),
        "No Klaviyo annual price was captured, so the yearly figure is the monthly price × 12.",
      ],
    };
  }
  if (contacts < 10_000) {
    const monthly = Math.round((atFiveHundred + (contacts - 500) * perProfile) * 100) / 100;
    return {
      vendor: KLAVIYO.vendor,
      plan: "Email — estimated step",
      monthly,
      yearly: Math.round(monthly * 12 * 100) / 100,
      annualCaptured: false,
      approximate: true,
      beyondCapture: false,
      basis: "contacts",
      notes: [
        "Estimated straight between the captured points: $20 at 500 profiles and about $150 at 10,000 (2 Dec 2026). Klaviyo's real curve moves in profile steps — confirm at checkout.",
        "No Klaviyo annual price was captured, so the yearly figure is the monthly price × 12.",
      ],
    };
  }
  return {
    vendor: KLAVIYO.vendor,
    plan: "Email — at 10,000 profiles",
    monthly: atTenThousand,
    yearly: Math.round(atTenThousand * 12 * 100) / 100,
    annualCaptured: false,
    approximate: true,
    beyondCapture: true,
    basis: "contacts",
    notes: [
      "The capture pins about $150 a month at 10,000 profiles; larger lists were not captured — confirm your step at checkout.",
      "No Klaviyo annual price was captured, so the yearly figure is the monthly price × 12.",
    ],
  };
}

export function buildQuotes(contacts: number, sends: number | null): PlatformQuote[] {
  return [mailchimpQuote(contacts, sends), brevoQuote(contacts, sends), klaviyoQuote(contacts, sends)];
}

/** Validate the raw field values the way the capability contract does. */
export function validateInputs(contactsRaw: string, sendsRaw: string): { contacts?: number; sends?: number | null; error?: string } {
  const contacts = Number(String(contactsRaw).replace(/[, ]+/g, ""));
  if (!String(contactsRaw).trim() || Number.isNaN(contacts) || !Number.isFinite(contacts)) {
    return { error: "Enter your contact count to print the receipt." };
  }
  if (contacts < 1 || contacts > CONTACTS_MAX) {
    return { error: `Enter a contact count between 1 and 2,000,000.` };
  }
  let sends: number | null = null;
  if (String(sendsRaw).trim()) {
    const parsed = Number(String(sendsRaw).replace(/[, ]+/g, ""));
    if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0 || parsed > SENDS_MAX) {
      return { error: "Monthly sends must be between 0 and 500,000." };
    }
    sends = Math.round(parsed);
  }
  return { contacts: Math.round(contacts), sends };
}

// The published capture table: the same captured anchors the calculator
// prints, shown as one dated table. Approximate rows are marked as such.
export const CAPTURE_TABLE: {
  vendor: string;
  item: string;
  monthly: string;
  yearly: string;
}[] = [
  { vendor: "Mailchimp", item: "Free — up to 500 contacts", monthly: "$0", yearly: "$0" },
  { vendor: "Mailchimp", item: "Standard — entry step, first 12 months", monthly: "$20", yearly: "$240 (monthly × 12)" },
  { vendor: "Brevo", item: "Free — 300 emails a day", monthly: "$0", yearly: "$0" },
  { vendor: "Brevo", item: "Starter — first paid step", monthly: "$9", yearly: "$97 (Brevo's annual price)" },
  { vendor: "Brevo", item: "Standard", monthly: "$18", yearly: "$194 (Brevo's annual price)" },
  { vendor: "Brevo", item: "Professional", monthly: "$499", yearly: "$5,389 (Brevo's annual price)" },
  { vendor: "Klaviyo", item: "Free — up to 250 profiles", monthly: "$0", yearly: "$0" },
  { vendor: "Klaviyo", item: "Email — 251–500 profiles", monthly: "$20", yearly: "$240 (monthly × 12)" },
  { vendor: "Klaviyo", item: "Email — 10,000 profiles", monthly: "≈ $150", yearly: "≈ $1,800 (monthly × 12)" },
];
