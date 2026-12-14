// MailerLite's pricing model, read from MailerLite's own machine-readable
// catalog: mailerlite.com/pricing.md, official, updated 8 September 2026 and
// checked 9 December 2026. MailerLite renamed its plans on 16 June 2026
// (Growing Business → Comfort, Advanced → Power); names found elsewhere
// online are stale. Comfort prices by subscriber tier and includes 10× the
// tier's subscriber ceiling in monthly emails; Power has no monthly send cap
// (subject to MailerLite's own fair-use policy).

export type MailerLiteTier = {
  maxSubscribers: number;
  monthly: number;
  /** Included monthly sends = 10× the subscriber ceiling (Comfort). */
  includedSends: number;
};

export const MAILERLITE_FREE = {
  label: "Free",
  maxSubscribers: 250,
  maxSends: 2_500,
  seats: 2,
  note: "sending locks past the cap",
} as const;

export const MAILERLITE_COMFORT = {
  label: "Comfort",
  /** Annual billing is 10% off: yearly = monthly × 12 × 0.9 = monthly × 10.8. */
  annualFactor: 10.8,
} as const;

export const MAILERLITE_POWER = {
  label: "Power",
  note: "no monthly send cap per MailerLite's fair-use policy",
} as const;

const comfortTiers: MailerLiteTier[] = [
  { maxSubscribers: 500, monthly: 12, includedSends: 5_000 },
  { maxSubscribers: 1_000, monthly: 19, includedSends: 10_000 },
  { maxSubscribers: 2_500, monthly: 33, includedSends: 25_000 },
  { maxSubscribers: 5_000, monthly: 49, includedSends: 50_000 },
  { maxSubscribers: 10_000, monthly: 89, includedSends: 100_000 },
  { maxSubscribers: 15_000, monthly: 129, includedSends: 150_000 },
  { maxSubscribers: 25_000, monthly: 179, includedSends: 250_000 },
  { maxSubscribers: 50_000, monthly: 319, includedSends: 500_000 },
  { maxSubscribers: 100_000, monthly: 439, includedSends: 1_000_000 },
];

const powerTiers: MailerLiteTier[] = [
  { maxSubscribers: 500, monthly: 25, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 1_000, monthly: 39, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 2_500, monthly: 49, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 5_000, monthly: 69, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 10_000, monthly: 129, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 15_000, monthly: 179, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 25_000, monthly: 239, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 50_000, monthly: 389, includedSends: Number.POSITIVE_INFINITY },
  { maxSubscribers: 100_000, monthly: 489, includedSends: Number.POSITIVE_INFINITY },
];

export type MailerLiteQuoteData = {
  free: boolean;
  plan: string;
  monthly: number;
  yearly: number;
  /** Human line: which tier the pick came from and what it includes. */
  detail: string;
  beyondCapture: boolean;
};

function comfortYearly(monthly: number): number {
  return Math.round(monthly * MAILERLITE_COMFORT.annualFactor);
}

/** The cheapest plan and tier that covers both the contacts and the sends. */
export const MAILERLITE_COMFORT_TIERS = comfortTiers;

export function mailerlitePick(contacts: number, sends: number): MailerLiteQuoteData {
  if (contacts <= MAILERLITE_FREE.maxSubscribers && sends <= MAILERLITE_FREE.maxSends) {
    return {
      free: true,
      plan: MAILERLITE_FREE.label,
      monthly: 0,
      yearly: 0,
      detail: `MailerLite's Free plan holds up to ${MAILERLITE_FREE.maxSubscribers.toLocaleString("en-US")} subscribers and ${MAILERLITE_FREE.maxSends.toLocaleString("en-US")} emails a month for 2 seats; the vendor locks sending past the cap rather than billing overage.`,
      beyondCapture: false,
    };
  }
  if (contacts > 100_000) {
    return {
      free: false,
      plan: "Comfort (100,000-contact tier)",
      monthly: 439,
      yearly: comfortYearly(439),
      detail:
        "Past the catalog's 100,000-contact ceiling: $439 is the captured 100,000-contact Comfort price and the floor for bigger lists — MailerLite prices larger tiers at checkout, so confirm the exact step there.",
      beyondCapture: true,
    };
  }
  // Cheapest Comfort tier covering BOTH the contacts and the sends.
  const comfort = comfortTiers.find(
    (tier) => contacts <= tier.maxSubscribers && sends <= tier.includedSends,
  );
  if (comfort) {
    return {
      free: false,
      plan: `${MAILERLITE_COMFORT.label} (${comfort.maxSubscribers.toLocaleString("en-US")}-contact tier)`,
      monthly: comfort.monthly,
      yearly: comfortYearly(comfort.monthly),
      detail: `Comfort's ${comfort.maxSubscribers.toLocaleString("en-US")}-contact tier ($${comfort.monthly}) includes up to ${comfort.includedSends.toLocaleString("en-US")} emails a month (10× the ceiling); the vendor's annual billing takes 10% off, so the yearly figure is monthly × 10.8.`,
      beyondCapture: false,
    };
  }
  // No Comfort tier covers the sends: the smallest Power tier that covers the
  // contacts. MailerLite publishes no monthly send cap on Power and no
  // overage anywhere — the vendor auto-bumps the tier.
  const power = powerTiers.find((tier) => contacts <= tier.maxSubscribers);
  if (!power) {
    // Unreachable below 100,001 contacts, kept for safety.
    return {
      free: false,
      plan: "Comfort (100,000-contact tier)",
      monthly: 439,
      yearly: comfortYearly(439),
      detail:
        "Past the catalog's 100,000-contact ceiling: $439 is the captured 100,000-contact Comfort price; confirm the exact step at checkout.",
      beyondCapture: true,
    };
  }
  return {
    free: false,
    plan: `${MAILERLITE_POWER.label} (${power.maxSubscribers.toLocaleString("en-US")}-contact tier)`,
    monthly: power.monthly,
    yearly: power.monthly * 12,
    detail: `No Comfort tier includes ${sends.toLocaleString("en-US")} emails a month, so the pick is Power's ${power.maxSubscribers.toLocaleString("en-US")}-contact tier ($${power.monthly}): MailerLite's Power plan sends without a monthly cap, subject to its fair-use policy, and the vendor auto-bumps the tier rather than billing overage. No annual price is published for Power, so the yearly figure is monthly × 12.`,
    beyondCapture: false,
  };
}
