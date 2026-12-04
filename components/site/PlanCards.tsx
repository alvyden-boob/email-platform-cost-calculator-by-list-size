"use client";

// The pricing cards with the monthly/annual toggle. Both billing views stay
// in the page's HTML; the toggle hides one set. Figures are typeset from the
// approved plan copy: the intro price is the headline with the regular price
// struck beside it and the "then" line under it; annual plans show their
// monthly equivalent with the saving and the billed line beside it.
//
// Paid cards carry a real checkout control: a plain anchor into the site's
// existing /api/pay/checkout route. While the owner's payment keys are not
// connected the route redirects the visitor back here with
// ?checkout=closed and the page emphasizes its honest notice; once the keys
// are connected the same click runs the sign-in and Stripe flow. Nothing is
// mocked or pre-checked client-side.

import { useEffect, useRef, useState } from "react";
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

function planCtaHref(card: PlanCard) {
  return card.id === "free" ? "/#calculator" : `/api/pay/checkout?plan=${card.id}`;
}

function planCtaLabel(card: PlanCard, strings: UiStrings) {
  switch (card.id) {
    case "free":
      return strings.freePlanCta;
    case "planner":
      return strings.buyPlanner;
    case "planner-annual":
      return strings.buyPlannerAnnual;
    case "pro":
      return strings.buyPro;
    case "pro-annual":
      return strings.buyProAnnual;
    default:
      return strings.buyPlan.replace("{plan}", card.title);
  }
}

function planCta(card: PlanCard, strings: UiStrings) {
  // Every card gets its own action. A paid card's CTA is a plain anchor to
  // /api/pay/checkout?plan=<tier>, matching PAID_TIERS in backend/pay.mjs;
  // the route itself handles the sign-in and Stripe flow. No data-jtbd-action
  // here: that attribute belongs to other controls.
  // .btn--primary: amber fill with the dark ink, the site's main action
  // style — it keeps 4.5:1 on the light paper card ground (the bare .btn
  // accent-teal text fails contrast there).
  return (
    <a
      className={card.id === "free" ? "btn card__cta" : "btn btn--primary card__cta"}
      href={planCtaHref(card)}
      data-plan-cta={card.id}
    >
      {planCtaLabel(card, strings)}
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
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const [checkoutClosed, setCheckoutClosed] = useState(false);
  // /api/pay/checkout redirects back here with ?checkout=closed while the
  // owner's payment keys are not connected. Emphasize the honest notice and
  // bring it into view, so the click never reads as if nothing happened.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "closed") {
      setCheckoutClosed(true);
      noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);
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
      <p ref={noticeRef} className={`plan-soon${checkoutClosed ? " plan-soon--emph" : ""}`} data-plan-soon="paid-plans">
        {t.planNotOpenYet}
      </p>
    </section>
  );
}
