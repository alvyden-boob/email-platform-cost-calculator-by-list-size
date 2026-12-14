// Kit's pricing model, from kit.com/pricing (official, checked 9 December
// 2026). Kit renders its tier dollar figures in a JavaScript slider, so the
// figures below are anchored to two independent August-2026 reviews of the
// reported prices; every Kit paid quote carries the estimate stamp and
// checkout confirms the exact step. No Kit plan caps sends; the Free plan
// ("Newsletter") runs to 10,000 subscribers with Kit branding and no
// automations, sequences or integrations.

export type KitTier = {
  maxSubscribers: number;
  /** Creator monthly price at that step. */
  creatorMonthly: number;
  /** Pro monthly price at that step. */
  proMonthly: number;
};

export const KIT_FREE = {
  label: "Free (Newsletter)",
  maxSubscribers: 10_000,
  note: "Kit branding shown; no automations, sequences or integrations; 1 user",
} as const;

const creatorTiers: KitTier[] = [
  { maxSubscribers: 1_000, creatorMonthly: 39, proMonthly: 79 },
  { maxSubscribers: 3_000, creatorMonthly: 59, proMonthly: 99 },
  { maxSubscribers: 5_000, creatorMonthly: 89, proMonthly: 139 },
  { maxSubscribers: 10_000, creatorMonthly: 139, proMonthly: 189 },
  { maxSubscribers: 25_000, creatorMonthly: 199, proMonthly: 279 },
];

export const KIT_CREATOR_TIERS = creatorTiers;

export type KitQuoteData = {
  free: boolean;
  plan: string;
  monthly: number;
  yearly: number;
  /** Human line: how the quote was derived from the captured steps. */
  detail: string;
  beyondCapture: boolean;
};

/** The cheapest plan and tier that covers the contacts (sends are never capped on Kit). */
export function kitPick(contacts: number, _sends: number): KitQuoteData {
  if (contacts <= KIT_FREE.maxSubscribers) {
    return {
      free: true,
      plan: KIT_FREE.label,
      monthly: 0,
      yearly: 0,
      detail: `Kit's Free plan (Newsletter) holds up to ${KIT_FREE.maxSubscribers.toLocaleString("en-US")} subscribers and never caps sends; the vendor shows Kit branding and reserves automations, sequences and integrations for paid plans.`,
      beyondCapture: false,
    };
  }
  if (contacts > 25_000) {
    return {
      free: false,
      plan: "Creator (25,000-subscriber step)",
      monthly: 199,
      yearly: 199 * 12,
      detail:
        "Past the captured 25,000-subscriber step: $199 is the captured Creator figure there and the floor for bigger lists. Kit's page renders prices in a slider, so checkout confirms the exact step. Kit advertises about two months free on annual billing; the yearly figure printed is the no-discount floor (monthly × 12).",
      beyondCapture: true,
    };
  }
  // Between captured points: straight line between the two surrounding steps
  // on the cheaper Creator plan. Exceeding a step auto-upgrades (official FAQ).
  const upper = creatorTiers.find((tier) => contacts <= tier.maxSubscribers) as KitTier;
  const upperIndex = creatorTiers.indexOf(upper);
  const lower = upperIndex > 0 ? creatorTiers[upperIndex - 1] : null;
  let monthly = upper.creatorMonthly;
  if (lower) {
    const span = upper.maxSubscribers - lower.maxSubscribers;
    const share = (contacts - lower.maxSubscribers) / span;
    monthly = lower.creatorMonthly + (upper.creatorMonthly - lower.creatorMonthly) * share;
  }
  const rounded = Math.round(monthly);
  return {
    free: false,
    plan: `Creator (between the ${lower ? lower.maxSubscribers.toLocaleString("en-US") : "1,000"} and ${upper.maxSubscribers.toLocaleString("en-US")}-subscriber steps)`,
    monthly: rounded,
    yearly: rounded * 12,
    detail: `Straight line between Kit's captured Creator steps${lower ? ` ${lower.maxSubscribers.toLocaleString("en-US")} ($${lower.creatorMonthly})` : ""} and ${upper.maxSubscribers.toLocaleString("en-US")} ($${upper.creatorMonthly}): ≈ $${rounded} a month at ${contacts.toLocaleString("en-US")} subscribers. The figures are anchored to reported prices (Kit's page renders them in a slider), so checkout confirms the exact step; the vendor auto-upgrades past a step rather than billing overage. Kit advertises about two months free on annual billing; the yearly figure printed is the no-discount floor (monthly × 12).`,
    beyondCapture: false,
  };
}
