// The pricing page of a permanently free tool. It states plainly that the
// calculator is free for everyone with no account, what stays free and
// unlimited, and that vendor commissions fund the site without changing
// prices or numbers — no plan cards with prices, no checkout, no urgency.
// The hero carries the till note ($0.00): the page's one content moment.

import pricingContent from "../../content/pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { renderRich } from "../site/richText.tsx";

const t = uiStringsFor(config.language);

type FaqItem = { question: string; answer: string };
type PricingCta = { label: string; href: string; primary?: boolean };
type PricingSectionItem = { title?: string; body?: string };
type PricingTable = {
  caption: string;
  columns: string[];
  rows: { cells: string[] }[];
  lastCheckedAt?: string;
};
type PlanCard = {
  id: string;
  name: string;
  price: string;
  period?: string;
  intro?: string;
  note?: string;
  status: string;
  points?: string[];
  cta?: { label: string; href: string };
};
type PricingSection = {
  id: string;
  title?: string;
  body?: string;
  items?: PricingSectionItem[];
  table?: PricingTable;
  plans?: PlanCard[];
};
type TillNote = {
  ariaLabel: string;
  shop: string;
  sub: string;
  rows: [string, string][];
  totalLabel: string;
  totalValue: string;
  foot: string;
  caption: string;
};
type PricingContent = {
  h1: string;
  heroText?: string;
  tillNote?: TillNote;
  ctas?: PricingCta[];
  sections?: PricingSection[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = pricingContent as unknown as PricingContent;
const sections = content.sections ?? [];
const till = content.tillNote;

function humanDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function Plans({ plans }: { plans: PlanCard[] }) {
  return (
    <div className="grid grid--2 free-paid-cards plans-grid">
      {plans.map((plan) => (
        <div className="card plan-card" key={plan.id}>
          <div className="plan-card__head">
            <h3>{plan.name}</h3>
            <span className={`plan-card__status${plan.status === "Live today" ? " plan-card__status--live" : ""}`}>
              {plan.status}
            </span>
          </div>
          <p className="plan-card__price">
            <b>{plan.price}</b>
            {plan.period ? <span className="muted"> {plan.period}</span> : null}
          </p>
          {plan.intro ? <p className="plan-card__intro muted">{plan.intro}</p> : null}
          {plan.note ? <p className="plan-card__note muted">{plan.note}</p> : null}
          {plan.points && plan.points.length > 0 ? (
            <ul className="plan-card__points">
              {plan.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}
          {plan.cta ? (
            <Link className="btn btn--primary" href={plan.cta.href}>
              {plan.cta.label}
            </Link>
          ) : (
            // Planned plan: the checkout link keeps its contract attributes but
            // only shows its pending state — nothing can be bought until launch.
            <a
              className="btn btn--primary plan-card__pending"
              href={`/api/pay/checkout?plan=${plan.id}`}
              data-shipsite-checkout
              data-product={plan.id}
              aria-disabled="true"
            >
              Coming soon
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function Items({ items }: { items: PricingSectionItem[] }) {
  return (
    <div className="grid grid--2 free-paid-cards">
      {items.map((item, index) => (
        <div className="card" key={item.title ?? index}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(item.body ?? "")}</p>
        </div>
      ))}
    </div>
  );
}

function Table({ table }: { table: PricingTable }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.columns.map((column, index) => (
              <th key={index} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.cells[0]}>
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={index}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="table-checked muted">
          Last checked{" "}
          <time dateTime={table.lastCheckedAt}>{humanDate(table.lastCheckedAt)}</time>
        </p>
      ) : null}
    </div>
  );
}

export default function PricingPage() {
  const backCta = (content.ctas ?? []).find((cta) => cta.href === "/");
  const sideCtas = (content.ctas ?? []).filter((cta) => cta.href !== "/");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <div className="pricing-hero__copy">
              <h1>{content.h1}</h1>
              <p className="lead">{renderRich(content.heroText ?? "")}</p>
            </div>
            {till ? (
              <figure className="till-note" aria-label={till.ariaLabel}>
                <div className="till-note__slip">
                  <p className="till-note__shop">{till.shop}</p>
                  <p className="till-note__sub">{till.sub}</p>
                  <ul className="till-note__rows">
                    {till.rows.map(([label, value]) => (
                      <li key={label}>
                        <span>{label}</span>
                        <b>{value}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="till-note__total">
                    <span>{till.totalLabel}</span>
                    <b>{till.totalValue}</b>
                  </p>
                  <p className="till-note__foot">{till.foot}</p>
                </div>
                <figcaption className="till-note__cap">{till.caption}</figcaption>
              </figure>
            ) : null}
          </header>

          {sections.map((section) => {
            if (section.id === "faq") {
              return (
                <section id={section.id} className="section" key={section.id}>
                  {section.title ? <h2>{section.title}</h2> : null}
                  {section.body ? (
                    <p className="muted">{renderRich(section.body)}</p>
                  ) : null}
                  <div className="faq">
                    {(content.faq ?? []).map((item) => (
                      <details key={item.question}>
                        <summary>{item.question}</summary>
                        <p>{renderRich(item.answer)}</p>
                      </details>
                    ))}
                  </div>
                </section>
              );
            }
            return (
              <section id={section.id} className="section" key={section.id}>
                {section.title ? <h2 className="panel-title">{section.title}</h2> : null}
                {section.body ? (
                  <p className="muted">{renderRich(section.body)}</p>
                ) : null}
                {section.plans && section.plans.length > 0 ? (
                  <Plans plans={section.plans} />
                ) : null}
                {section.items && section.items.length > 0 ? (
                  <Items items={section.items} />
                ) : null}
                {section.table ? <Table table={section.table} /> : null}
              </section>
            );
          })}

          <section className="section section--tight">
            <h2 className="panel-title">{t.closingTitle}</h2>
            <div className="closing">
              {backCta ? (
                <Link className="btn btn--primary" href={backCta.href}>
                  {backCta.label}
                </Link>
              ) : null}
              <ul className="closing-links">
                {sideCtas.map((cta) => (
                  <li key={cta.href}>
                    <Link className="quiet-link" href={cta.href}>
                      {cta.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
