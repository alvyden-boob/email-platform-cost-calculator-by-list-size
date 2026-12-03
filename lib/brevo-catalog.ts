// Brevo's pricing model, read from Brevo's own machine-readable catalog:
// brevo.com/pricing.md, generated from the Brevo pricing API on
// 29 September 2026 and fetched on 3 December 2026. Brevo prices by monthly
// email volume; every volume tier carries its own contact limit, so a quote
// needs both the list size and the send volume, and the bill is the plan's
// base price plus the credit band that covers the sends.

export type BrevoBand = {
  maxEmails: number;
  contactLimit: number;
  creditMonthly: number;
  creditYearly: number;
};

export const BREVO_BASE = {
  starter: { label: "Starter", monthly: 9, yearly: 97 },
  standard: { label: "Standard", monthly: 18, yearly: 194 },
} as const;

export const BREVO_PRO = {
  label: "Professional",
  monthly: 499,
  yearly: 5389,
  contactLimit: 2_000_000,
  includedEmails: 150_000,
} as const;

export const BREVO_FREE_MONTHLY = 9_000; // 300 emails a day

const starterBands: BrevoBand[] = [
  { maxEmails: 5_000, contactLimit: 500, creditMonthly: 0, creditYearly: 0 },
  { maxEmails: 10_000, contactLimit: 1_500, creditMonthly: 8, creditYearly: 86 },
  { maxEmails: 15_000, contactLimit: 2_500, creditMonthly: 16, creditYearly: 173 },
  { maxEmails: 20_000, contactLimit: 500_000, creditMonthly: 23, creditYearly: 248 },
  { maxEmails: 30_000, contactLimit: 500_000, creditMonthly: 30, creditYearly: 324 },
  { maxEmails: 40_000, contactLimit: 500_000, creditMonthly: 37, creditYearly: 400 },
  { maxEmails: 50_000, contactLimit: 500_000, creditMonthly: 47, creditYearly: 508 },
  { maxEmails: 60_000, contactLimit: 500_000, creditMonthly: 56, creditYearly: 605 },
  { maxEmails: 80_000, contactLimit: 500_000, creditMonthly: 65, creditYearly: 702 },
  { maxEmails: 100_000, contactLimit: 500_000, creditMonthly: 73, creditYearly: 788 },
];

const standardBands: BrevoBand[] = [
  { maxEmails: 5_000, contactLimit: 500, creditMonthly: 0, creditYearly: 0 },
  { maxEmails: 10_000, contactLimit: 1_500, creditMonthly: 17, creditYearly: 184 },
  { maxEmails: 15_000, contactLimit: 2_500, creditMonthly: 31, creditYearly: 335 },
  { maxEmails: 20_000, contactLimit: 500_000, creditMonthly: 51, creditYearly: 551 },
  { maxEmails: 30_000, contactLimit: 500_000, creditMonthly: 61, creditYearly: 659 },
  { maxEmails: 40_000, contactLimit: 500_000, creditMonthly: 71, creditYearly: 767 },
  { maxEmails: 50_000, contactLimit: 500_000, creditMonthly: 79, creditYearly: 853 },
  { maxEmails: 60_000, contactLimit: 500_000, creditMonthly: 86, creditYearly: 929 },
  { maxEmails: 80_000, contactLimit: 500_000, creditMonthly: 101, creditYearly: 1091 },
  { maxEmails: 100_000, contactLimit: 500_000, creditMonthly: 121, creditYearly: 1307 },
  { maxEmails: 150_000, contactLimit: 500_000, creditMonthly: 161, creditYearly: 1739 },
  { maxEmails: 250_000, contactLimit: 500_000, creditMonthly: 231, creditYearly: 2495 },
  { maxEmails: 350_000, contactLimit: 500_000, creditMonthly: 291, creditYearly: 3143 },
  { maxEmails: 500_000, contactLimit: 500_000, creditMonthly: 411, creditYearly: 4439 },
];

export type BrevoQuoteData = {
  free: boolean;
  plan: string;
  monthly: number;
  yearly: number;
  /** Human line: which tier and contact limit the pick came from. */
  detail: string;
  beyondCapture: boolean;
  nearDailyCeiling?: boolean;
};

function bandLabel(maxEmails: number): string {
  if (maxEmails <= 5_000) return "5,000-email tier";
  return `${(maxEmails / 1_000).toLocaleString("en-US")},000-email tier`;
}

/** The cheapest plan and tier that covers both the contacts and the sends. */
export function brevoPick(contacts: number, sends: number): BrevoQuoteData {
  if (sends <= BREVO_FREE_MONTHLY) {
    return {
      free: true,
      plan: "Free",
      monthly: 0,
      yearly: 0,
      detail:
        "Brevo Free sends up to 300 emails a day (about 9,000 a month); the catalog publishes no contact cap for Free.",
      beyondCapture: false,
      nearDailyCeiling: sends > 8_000,
    };
  }
  const candidates: { plan: string; monthly: number; yearly: number; detail: string }[] = [];
  for (const band of starterBands) {
    if (sends <= band.maxEmails && contacts <= band.contactLimit) {
      const credit =
        band.creditMonthly === 0
          ? "the 5,000-email tier is included in the base"
          : `plus the $${band.creditMonthly} credit band for the tier`;
      candidates.push({
        plan: BREVO_BASE.starter.label,
        monthly: BREVO_BASE.starter.monthly + band.creditMonthly,
        yearly: BREVO_BASE.starter.yearly + band.creditYearly,
        detail: `Starter's ${bandLabel(band.maxEmails)} serves up to ${band.contactLimit.toLocaleString("en-US")} contacts: the $${BREVO_BASE.starter.monthly} base ${credit}.`,
      });
      break;
    }
  }
  for (const band of standardBands) {
    if (sends <= band.maxEmails && contacts <= band.contactLimit) {
      const credit =
        band.creditMonthly === 0
          ? "the 5,000-email tier is included in the base"
          : `plus the $${band.creditMonthly} credit band for the tier`;
      candidates.push({
        plan: BREVO_BASE.standard.label,
        monthly: BREVO_BASE.standard.monthly + band.creditMonthly,
        yearly: BREVO_BASE.standard.yearly + band.creditYearly,
        detail: `Standard's ${bandLabel(band.maxEmails)} serves up to ${band.contactLimit.toLocaleString("en-US")} contacts: the $${BREVO_BASE.standard.monthly} base ${credit}.`,
      });
      break;
    }
  }
  if (contacts <= BREVO_PRO.contactLimit && sends <= BREVO_PRO.includedEmails) {
    candidates.push({
      plan: BREVO_PRO.label,
      monthly: BREVO_PRO.monthly,
      yearly: BREVO_PRO.yearly,
      detail:
        "Professional is the catalog's entry for lists past Standard's 500,000-contact cap: 1-150,000 emails included, up to 2,000,000 contacts.",
    });
  }
  if (!candidates.length) {
    return {
      free: false,
      plan: "Professional (entry)",
      monthly: BREVO_PRO.monthly,
      yearly: BREVO_PRO.yearly,
      detail:
        "Past every captured email ceiling (Starter tops out at 100,000 emails a month, Standard at 500,000): the catalog prices bigger volumes as a custom quote, and $499 is the Professional entry with 1-150,000 emails included.",
      beyondCapture: true,
    };
  }
  const best = candidates.reduce((a, b) => (b.monthly < a.monthly ? b : a));
  return {
    free: false,
    plan: best.plan,
    monthly: best.monthly,
    yearly: best.yearly,
    detail: best.detail,
    beyondCapture: false,
  };
}
