"use client";

// The pricing cards with the monthly/annual toggle. Both billing views stay
// in the page's HTML; the toggle hides one set. Figures are typeset from the
// approved plan copy: the intro price is the headline with the regular price
// struck beside it and the "then" line under it; annual plans show their
// monthly equivalent with the saving and the billed line beside it.
//
// Every paid card carries a real buy control: a link into the Worker's
// /api/pay/checkout for its own tier id, in both billing views. While the
// owner's payment keys are not connected the Worker honestly redirects the
// browser back here as /pricing/?checkout=closed, and the notice below says
// so in plain words — no fake checkout, no decorative placeholder.

import { useEffect, useState } from "react";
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

function checkoutHref(card: PlanCard): string {
  return card.id === "free" ? "/#calculator" : `/api/pay/checkout?plan=${card.id}&moment=pricing`;
}

function checkoutLabel(card: PlanCard, strings: UiStrings): string {
  return card.id === "free" ? strings.freePlanCta : formatMessage(strings.buyPlan, { plan: card.title.replace(" Annual", "") });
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
      <a className={card.id === "free" ? "btn card__cta" : "btn btn--primary card__cta"} href={checkoutHref(card)} data-checkout-plan={card.id}>
        {checkoutLabel(card, t)}
      </a>
    </article>
  );
}

export function PlanCards({ monthly, annual, strings: t }: { monthly: PlanCard[]; annual: PlanCard[]; strings: UiStrings }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [checkoutClosed, setCheckoutClosed] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "closed") setCheckoutClosed(true);
  }, []);
  const free = monthly.find((card) => card.id === "free") ?? annual.find((card) => card.id === "free");
  return (
    <section className="plans" data-billing={billing}>
      {checkoutClosed ? (
        <p className="notice plans__closed" role="status">
          {t.checkoutClosed}
        </p>
      ) : null}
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
