"use client";

// The pricing cards with the monthly/annual toggle. Both billing views stay
// in the page's HTML; the toggle hides one set. Figures are typeset from the
// approved plan copy: the intro price is the headline with the regular price
// struck beside it and the "then" line under it; annual plans show their
// monthly equivalent with the saving and the billed line beside it.
//
// The paid cards are live: every one carries the real checkout link into the
// Worker's /api/pay/checkout (data-shipsite-checkout, plan=<tier id>), which
// charges the plan's page price on the payment platform. Nothing is mocked
// or pre-checked client-side.

import { useState } from "react";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

export type PlanCard = {
  id: string;
  title: string;
  featured?: boolean;
  prefix?: string;
  figure: string;
  suffix?: string;
  struck?: string;
  thenLine?: string;
  chip?: string;
  billed?: string;
  tail?: string;
  benefit: string;
  specs?: string;
};

function planCta(card: PlanCard, strings: UiStrings) {
  // The free card links to the calculator; every paid card carries the real
  // checkout link the Worker turns into the payment platform's hosted page.
  if (card.id === "free") {
    return (
      <a
        className="btn card__cta"
        href="/#calculator"
      >
        {strings.freePlanCta}
      </a>
    );
  }
  const label =
    card.id === "planner"
      ? strings.buyPlanner
      : card.id === "pro"
        ? strings.buyPro
        : card.id === "planner-annual"
          ? strings.buyPlannerAnnual
          : strings.buyProAnnual;
  return (
    <a
      className="btn card__cta"
      href={`/api/pay/checkout?plan=${card.id}`}
      data-shipsite-checkout
      data-product={card.id}
    >
      {label}
    </a>
  );
}

function PlanCardView({ card, hidden, strings: t }: { card: PlanCard; hidden: boolean; strings: UiStrings }) {
  return (
    <article className={card.featured ? "plan-card plan-card--featured" : "plan-card card"} hidden={hidden} data-plan={card.id}>
      <h3 className="plan-title">
        {card.title}
        {card.featured ? <span className="stamp plan-mark">{t.mostPopularBadge}</span> : null}
      </h3>
      <p className="plan-price">
        {card.prefix ? <span className="price-prefix">{card.prefix}</span> : null}
        <span className="price-figure">{card.figure}</span>
        {card.suffix ? <span className="price-suffix">{card.suffix}</span> : null}
        {card.struck ? <s className="price-strike">{card.struck}</s> : null}
      </p>
      {card.thenLine ? <p className="price-then">{card.thenLine}</p> : null}
      {card.chip ? (
        <p className="price-chip">
          <span className="stamp stamp--outline">{card.chip}</span>
        </p>
      ) : null}
      {card.billed ? <p className="price-billed">{card.billed}</p> : null}
      <p className="plan-benefit">{card.benefit}</p>
      <p className="plan-specs">{card.specs}</p>
      {card.tail ? <p className="plan-tail">{card.tail}</p> : null}
      {planCta(card, t)}
    </article>
  );
}

export function PlanCards({ monthly, annual, strings: t }: { monthly: PlanCard[]; annual: PlanCard[]; strings: UiStrings }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const free = monthly.find((card) => card.id === "free") ?? annual.find((card) => card.id === "free");
  return (
    <section className="plans" data-billing={billing}>
      <fieldset className="field seg plans__toggle">
        <legend className="field-label">{t.billingLabel}</legend>
        <div className="seg__options">
          <label className="seg__option">
            <input type="radio" name="billing-period" checked={billing === "monthly"} onChange={() => setBilling("monthly")} />
            <span>{t.billingMonthly}</span>
          </label>
          <label className="seg__option">
            <input type="radio" name="billing-period" checked={billing === "yearly"} onChange={() => setBilling("yearly")} />
            <span>{t.billingYearly}</span>
          </label>
        </div>
      </fieldset>
      <div className="plan-grid">
        {free ? <PlanCardView card={free} hidden={false} strings={t} /> : null}
        {monthly
          .filter((card) => card.id !== "free")
          .map((card) => (
            <PlanCardView key={card.id} card={card} hidden={billing !== "monthly"} strings={t} />
          ))}
        {annual
          .filter((card) => card.id !== "free")
          .map((card) => (
            <PlanCardView key={card.id} card={card} hidden={billing !== "yearly"} strings={t} />
          ))}
      </div>
    </section>
  );
}
