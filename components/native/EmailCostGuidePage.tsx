// /how-much-does-email-marketing-cost/ — the plain cost guide (definition
// role for the owner's secondary keyword). Renders the approved copy in
// content/how-much-does-email-marketing-cost.json as written (no rewording);
// the paths and pages the copy itself names are turned into the links they
// point at — the words are untouched. Same chrome, type, palette and section
// components as /pricing/ and the platform pages — no new look, no new
// dependency. The calculator sits under the H1 with one short hint; the
// sections' answers and tables follow below it, every price computed from
// the same captured rate dataset the calculator uses (lib/rates.ts).

import pageContent from "../../content/how-much-does-email-marketing-cost.json";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import { buildQuotes, CAPTURED_ON_HEAD_LABEL } from "../../lib/rates";
import { CostCalculator } from "../site/CostCalculator";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  table?: { rates?: boolean };
  workedExample?: boolean;
  faqList?: boolean;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string };
type GuideContent = {
  h1: string;
  heroHint?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as GuideContent;
const sections = content.sections ?? [];
const primaryCta = (content.ctas ?? [])[0];
const secondaryCta = (content.ctas ?? [])[1];

/* The tier table: every cell is computed from the same captured rate dataset
   the calculator uses (lib/rates.ts) — no number on this page is written by
   hand — and each column is stamped with the capture date. */
const TIER_CONTACTS = [500, 2_500, 10_000];
const tierColumns = TIER_CONTACTS.map((contacts) => ({
  contacts,
  quotes: buildQuotes(contacts, null, { sms: false }).lines,
}));
const tierRows = Array.from(new Set(tierColumns[0].quotes.map((q) => q.vendor)))
  .map((vendor) => ({
    vendor,
    cells: tierColumns.map(({ quotes }) => quotes.find((q) => q.vendor === vendor)),
  }))
  .sort(
    (a, b) => (a.cells[0]?.monthly ?? Infinity) - (b.cells[0]?.monthly ?? Infinity),
  );
const fmtMonthly = (value: number) =>
  `$${value.toLocaleString("en-US", { maximumFractionDigits: value % 1 ? 2 : 0 })}`;

/* Worked example: the 2,500-contact shop's exact computation, cheapest first.
   Same captured dataset, same formula path as the calculator's receipt — the
   copy invites the reader to run both and check one against the other. */
const workedExample = [
  ...buildQuotes(2_500, 10_000, { sms: false }).lines,
].sort((a, b) => a.monthly - b.monthly);

// Phrases the copy itself names, mapped to the pages they point at. Exact,
// case-sensitive, longest first, so no word of the approved copy changes.
const LINK_PHRASES: { phrase: string; href: string }[] = [
  {
    phrase: "Mailchimp pricing calculator",
    href: "/platforms/mailchimp-pricing-calculator/",
  },
  {
    phrase: "email marketing cost comparison",
    href: "/email-marketing-cost-comparison/",
  },
  { phrase: "see full pricing", href: "/pricing/" },
  { phrase: "methodology page", href: "/updates/" },
  { phrase: "/updates/", href: "/updates/" },
  { phrase: "the calculator at the top of this page", href: "#calculator" },
  { phrase: "the calculator", href: "/" },
];

function linkify(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    let best: { phrase: (typeof LINK_PHRASES)[number]; at: number } | null = null;
    for (const phrase of LINK_PHRASES) {
      const at = rest.indexOf(phrase.phrase);
      if (at === -1) continue;
      if (
        best === null ||
        at < best.at ||
        (at === best.at && phrase.phrase.length > best.phrase.phrase.length)
      ) {
        best = { phrase, at };
      }
    }
    if (best === null) {
      nodes.push(renderRich(rest));
      break;
    }
    if (best.at > 0) nodes.push(renderRich(rest.slice(0, best.at)));
    const { phrase } = best;
    nodes.push(
      <Link key={key} href={phrase.href}>
        {phrase.phrase}
      </Link>,
    );
    key += 1;
    rest = rest.slice(best.at + phrase.phrase.length);
  }
  return nodes;
}

const paragraphs = (body?: string) =>
  (body ?? "").split(/\n\n+/).filter(Boolean);

export default function EmailCostGuidePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            {content.heroHint ? (
              <p className="muted">{renderRich(content.heroHint)}</p>
            ) : null}
          </header>

          <section className="section section--flush-top" id="calculator">
            <CostCalculator strings={t} language={config.language} />
          </section>

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {paragraphs(section.body).map((text, index) => (
                <p className="muted" key={index}>
                  {linkify(text)}
                </p>
              ))}
              {section.table?.rates ? (
                <div className="grid grid--2">
                  <div>
                    <div className="table-scroll">
                      <table className="data-table">
                        <caption>
                          The cheapest published plan that fits each contact count, computed
                          from prices captured {CAPTURED_ON_HEAD_LABEL} from each vendor&apos;s
                          own pricing page.
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">Platform</th>
                            {tierColumns.map(({ contacts }) => (
                              <th scope="col" key={contacts}>
                                {contacts.toLocaleString("en-US")} contacts
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tierRows.map((row) => (
                            <tr key={row.vendor}>
                              <th scope="row">{row.vendor}</th>
                              {row.cells.map((cell, index) => (
                                <td key={tierColumns[index].contacts}>
                                  {cell ? `${fmtMonthly(cell.monthly)}/mo` : "—"}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="muted receipt__spread">
                      Estimates for planning — confirm the price at the vendor&apos;s own
                      checkout. It never changes your price or this site&apos;s numbers.
                    </p>
                  </div>
                  <div className="card">
                    <h3>Price your own list — free</h3>
                    <p className="muted">
                      Type your contact count and send volume into the calculator at the
                      top of this page for a ranked, dated monthly estimate at your exact
                      size — no account, nothing leaves your browser.
                    </p>
                    <Link className="btn btn--primary" href="#calculator">
                      Price my list now
                    </Link>
                  </div>
                </div>
              ) : null}
              {section.workedExample ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <caption>
                      2,500 contacts sending 10,000 emails a month — the calculator&apos;s
                      exact computation, cheapest first, every figure dated to the vendor
                      page it was read from.
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Platform</th>
                        <th scope="col">Plan</th>
                        <th scope="col">Monthly</th>
                        <th scope="col">Captured</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workedExample.map((line) => (
                        <tr key={line.vendor}>
                          <th scope="row">{line.vendor}</th>
                          <td>{line.plan}</td>
                          <td>{`${fmtMonthly(line.monthly)}/mo`}</td>
                          <td>{line.capturedOn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {section.faqList && content.faq?.length ? (
                <div className="faq">
                  {content.faq.map((item) => (
                    <details key={item.question}>
                      <summary>{item.question}</summary>
                      <p>{linkify(item.answer)}</p>
                    </details>
                  ))}
                </div>
              ) : null}
              {section.items?.length ? (
                <div className="grid grid--2">
                  {section.items.map((item) => (
                    <div className="card" key={item.title}>
                      <h3>{item.title}</h3>
                      <p className="muted">{linkify(item.body ?? "")}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ))}

          <section className="section section--tight">
            <div className="closing">
              {primaryCta ? (
                <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
              {secondaryCta ? (
                <ul className="closing-links">
                  <li>
                    <Link className="quiet-link" href={secondaryCta.href}>
                      {secondaryCta.label}
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/email-marketing-budget/">
                      Email marketing budget: how to plan and set one
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/email-marketing-cost-comparison/">
                      Email marketing cost comparison at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                      The cheaper alternative to Mailchimp at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/klaviyo-pricing/">
                      Klaviyo pricing: what you actually pay, by contact count
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/contact/">
                      Spot a wrong figure? Write to us
                    </Link>
                  </li>
                </ul>
              ) : (
                <ul className="closing-links">
                  <li>
                    <Link className="quiet-link" href="/email-marketing-budget/">
                      Email marketing budget: how to plan and set one
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/email-marketing-cost-comparison/">
                      Email marketing cost comparison at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                      The cheaper alternative to Mailchimp at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/contact/">
                      Spot a wrong figure? Write to us
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
