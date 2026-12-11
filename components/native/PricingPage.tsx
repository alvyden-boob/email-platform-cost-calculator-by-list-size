// The pricing page: three cards side by side with the monthly/annual toggle
// (it opens on monthly, per the pricing contract), the separating limits as
// one table, the most-popular note, the FAQ, and one action back to the
// calculator. The site launches free first: until the payment platform is
// connected the paid cards carry no checkout control and no link into
// /api/pay — the plans__note under the grid says it in plain words.

import pricingContent from "../../content/pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor, formatMessage } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { PlanCards, type PlanCard } from "../site/PlanCards.tsx";
import { renderRich } from "../site/richText.tsx";

const t = uiStringsFor(config.language);

type FaqItem = { question: string; answer: string };
type PricingCta = { label: string; href: string; primary?: boolean; action?: string; product?: string };
type PricingContent = {
  h1: string;
  heroText?: string;
  ctas?: PricingCta[];
  sections?: {
    id: string;
    title?: string;
    body?: string;
    table?: {
      caption: string;
      columns: string[];
      rows: { cells: string[] }[];
      lastCheckedAt?: string;
    };
  }[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = pricingContent as unknown as PricingContent;
const sectionById = (id: string) => (content.sections ?? []).find((section) => section.id === id);
const planCardsSection = sectionById("plan-cards");
const mostPopular = sectionById("most-popular");

// Card figures are typeset from the approved plan copy: the $1 intro month is
// the headline with the regular price struck beside it and the "then" line
// under it; annual plans show their monthly equivalent with the saving and
// the billed line.
const FREE: PlanCard = {
  id: "free",
  title: "Free",
  figure: "$0",
  benefit: "For trying the calculator.",
  specs:
    "Ten calculations a month, no sign-up, dated costs for all three platforms, cutoff and overage warnings. Nothing is saved or exported.",
};

const PLANNER_MONTHLY: PlanCard = {
  id: "planner",
  title: "Planner",
  featured: true,
  figure: "$9",
  suffix: "a month",
  thenLine: "after the intro first month",
  benefit: "For a solo marketer tracking one business.",
  specs: "20 saved scenarios, 30 exports a month, alerts on 3 plans, side-by-side annual projections.",
};

const PRO_MONTHLY: PlanCard = {
  id: "pro",
  title: "Pro",
  figure: "$19",
  suffix: "a month",
  thenLine: "at the intro rate for your first month",
  benefit: "For an owner auditing a growing bill across campaigns.",
  specs: "100 saved scenarios, 200 exports a month, alerts on up to 10 platforms, branded PDF reports.",
};

const PLANNER_ANNUAL: PlanCard = {
  id: "planner-annual",
  title: "Planner Annual",
  featured: true,
  prefix: "the equivalent of",
  figure: "$7.42",
  suffix: "a month",
  chip: "an 18% saving",
  billed: "one payment of $89 a year",
  tail: "over twelve monthly bills",
  benefit: "Same Planner features.",
};

const PRO_ANNUAL: PlanCard = {
  id: "pro-annual",
  title: "Pro Annual",
  figure: "$15.75",
  suffix: "a month",
  chip: "17% less than paying month to month",
  billed: "one payment of $189 a year",
  benefit: "Same Pro features.",
};

function humanDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function PricingPage() {
  const table = planCardsSection?.table;
  const backCta = (content.ctas ?? []).find((cta) => !cta.product && cta.href === "/");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{renderRich(content.heroText ?? "")}</p>
          </header>

          {planCardsSection ? (
            <section id="plan-cards" className="section section--tight">
              <figure className="pricing-band">
                <img
                  className="duotone"
                  src="/images/derived/budget-review-meeting.w1440.webp"
                  srcSet="/images/derived/budget-review-meeting.w480.webp 480w, /images/derived/budget-review-meeting.w960.webp 960w, /images/derived/budget-review-meeting.w1440.webp 1440w"
                  sizes="92vw"
                  width={1880}
                  height={1253}
                  alt={t.pricingMediaAlt}
                />
                <figcaption>{t.pricingMediaCaption}</figcaption>
              </figure>
              <h2 className="panel-title">{planCardsSection.title}</h2>
              {planCardsSection.body ? <p className="muted">{renderRich(planCardsSection.body)}</p> : null}
              <PlanCards
                monthly={[FREE, PLANNER_MONTHLY, PRO_MONTHLY]}
                annual={[FREE, PLANNER_ANNUAL, PRO_ANNUAL]}
                strings={t}
              />
              {mostPopular ? (
                <section id="most-popular" className="most-popular">
                  <h2 className="panel-title">{mostPopular.title}</h2>
                  {mostPopular.body ? <p>{renderRich(mostPopular.body)}</p> : null}
                </section>
              ) : null}
            </section>
          ) : null}

          {table ? (
            <section className="section">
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
              </div>
              {table.lastCheckedAt ? (
                <p className="compare-note">
                  {formatMessage(t.tableCheckedLine, { date: humanDate(table.lastCheckedAt) })}
                </p>
              ) : null}
            </section>
          ) : null}

          {content.faq && content.faq.length > 0 ? (
            <section className="section">
              <h2>{t.faqTitle}</h2>
              <div className="pricing-faq-grid">
                <div className="faq">
                  {content.faq.map((item) => (
                    <details key={item.question}>
                      <summary>{item.question}</summary>
                      <p>{renderRich(item.answer)}</p>
                    </details>
                  ))}
                </div>
                <figure className="faq-figure">
                  <img
                    className="duotone"
                    src="/images/derived/coffee-desk-planning.w1440.webp"
                    srcSet="/images/derived/coffee-desk-planning.w480.webp 480w, /images/derived/coffee-desk-planning.w960.webp 960w, /images/derived/coffee-desk-planning.w1440.webp 1440w"
                    sizes="(min-width: 900px) 40vw, 92vw"
                    width={1880}
                    height={1253}
                    alt={t.faqMediaAlt}
                    loading="lazy"
                  />
                  <figcaption>{t.faqMediaCaption}</figcaption>
                </figure>
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            <h2 className="panel-title">{t.closingTitle}</h2>
            <div className="closing">
              {backCta ? (
                <Link className="btn btn--primary" href={backCta.href}>
                  {backCta.label}
                </Link>
              ) : null}
              <ul className="closing-links">
                {(content.ctas ?? [])
                  .filter((cta) => !cta.product && cta.href !== "/")
                  .map((cta) => (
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
