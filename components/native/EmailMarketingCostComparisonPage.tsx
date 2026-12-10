// The cross-platform cost comparison: Mailchimp, Brevo and Klaviyo side by
// side at five common list sizes. Every figure is computed by the same dated
// engine the calculator runs (lib/rates.ts, checked 3 December 2026) and each
// figure links to the vendor's own pricing page — plain official URL, no
// tracking IDs, per the affiliate-funding rule. Same family as the pricing
// and calculator pages: header, hero, panel sections, data tables, FAQ,
// closing actions. The site stays free-first: this page sells nothing — it
// quotes the vendors' own published prices, exactly as the calculator does.

import Link from "next/link";
import comparisonContent from "../../content/email-marketing-cost-comparison.json";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor, formatMessage } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { renderRich } from "../site/richText.tsx";
import { buildQuotes, rateCaptures, CAPTURED_AT } from "../../lib/rates";

const t = uiStringsFor(config.language);

type ComparisonCta = { label: string; href: string; primary?: boolean };
type ComparisonSection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title: string; body: string }[];
};
type ComparisonContent = {
  h1: string;
  heroText: string;
  ctas?: ComparisonCta[];
  sections: ComparisonSection[];
  faq?: { question: string; answer: string }[];
};

const content = comparisonContent as unknown as ComparisonContent;
const sectionById = (id: string) => content.sections.find((section) => section.id === id);

// The five list sizes the copy names, each with the send volume a list that
// size typically mails — the calculator's own example ratio, 0.8 emails per
// contact a month.
const SIZES = [
  { contacts: 500, sends: 400 },
  { contacts: 5_000, sends: 4_000 },
  { contacts: 10_000, sends: 8_000 },
  { contacts: 25_000, sends: 20_000 },
  { contacts: 50_000, sends: 40_000 },
];

// One table per vendor, in the capture order. Figures come straight from
// buildQuotes, so they always match what the calculator prints.
const VENDOR_TABLES = rateCaptures.map((capture) => ({
  vendor: capture.vendor,
  sourceUrl: capture.sourceUrl,
  rows: SIZES.map(({ contacts, sends }) => ({
    contacts,
    line: buildQuotes(contacts, sends).lines.find((line) => line.vendor === capture.vendor)!,
  })),
}));

function usd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

function humanDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const SOURCE_LINK_REL = "nofollow sponsored noopener noreferrer";

function VendorFigure({ href, amount, floor }: { href: string; amount: number; floor: boolean }) {
  return (
    <a href={href} target="_blank" rel={SOURCE_LINK_REL}>
      {usd(amount)}
      {floor ? "*" : ""}
    </a>
  );
}

function SectionLead({ section }: { section?: ComparisonSection }) {
  return section?.body ? <p>{renderRich(section.body)}</p> : null;
}

function ItemCards({ items }: { items?: { title: string; body: string }[] }) {
  return (
    <div className="grid grid--3">
      {(items ?? []).map((item) => (
        <article className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p>{renderRich(item.body)}</p>
        </article>
      ))}
    </div>
  );
}

export default function EmailMarketingCostComparisonPage() {
  const sideBySide = sectionById("side-by-side-costs");
  const diverge = sectionById("why-totals-diverge");
  const sticker = sectionById("where-sticker-price-misleads");
  const computed = sectionById("how-the-numbers-are-computed");
  const changed = sectionById("when-prices-change");
  const primaryCta = (content.ctas ?? []).find((cta) => cta.primary);
  const quietCtas = (content.ctas ?? []).filter((cta) => cta !== primaryCta);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{renderRich(content.heroText)}</p>
          </header>

          <section className="section">
            <h2 className="panel-title">{sideBySide?.title}</h2>
            <SectionLead section={sideBySide} />
            <ItemCards items={sideBySide?.items} />
            {VENDOR_TABLES.map((table) => (
              <div className="table-scroll" key={table.vendor}>
                <table className="data-table">
                  <caption>{`${table.vendor}: monthly and yearly cost by list size`}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Contacts</th>
                      <th scope="col">Plan</th>
                      <th scope="col">Monthly</th>
                      <th scope="col">Yearly</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map(({ contacts, line }) => {
                      const floor = line.approximate || line.beyondCapture;
                      return (
                        <tr key={contacts}>
                          <th scope="row">{contacts.toLocaleString("en-US")}</th>
                          <td>{line.plan}</td>
                          <td>
                            <VendorFigure href={table.sourceUrl} amount={line.monthly} floor={floor} />
                          </td>
                          <td>
                            <VendorFigure href={table.sourceUrl} amount={line.yearly} floor={floor} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="compare-note">
              {formatMessage(t.tableCheckedLine, { date: humanDate(CAPTURED_AT) })} Send volumes follow the
              calculator's example list, about 0.8 emails per contact a month: 400, 4,000, 8,000, 20,000 and
              40,000 emails at the five sizes.
            </p>
            <p className="compare-note">
              * The vendor prices bigger lists in steps above its captured entry step, so starred figures are
              entry-step floors — confirm the exact step with the vendor before you budget on one. Yearly
              figures are each vendor's published annual price where one is captured, otherwise monthly × 12.
            </p>
          </section>

          <section className="section">
            <h2 className="panel-title">{diverge?.title}</h2>
            <SectionLead section={diverge} />
            <ItemCards items={diverge?.items} />
          </section>

          <section className="section">
            <h2 className="panel-title">{sticker?.title}</h2>
            <SectionLead section={sticker} />
            <ItemCards items={sticker?.items} />
          </section>

          <section className="section">
            <h2 className="panel-title">{computed?.title}</h2>
            <SectionLead section={computed} />
          </section>

          <section className="section">
            <h2 className="panel-title">{changed?.title}</h2>
            <SectionLead section={changed} />
          </section>

          {content.faq?.length ? (
            <section className="section">
              <h2>Questions about this comparison</h2>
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
                    alt={t.mediaAlt}
                    loading="lazy"
                  />
                  <figcaption>{t.mediaCaption}</figcaption>
                </figure>
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            <h2 className="panel-title">{t.closingTitle}</h2>
            <div className="closing">
              {primaryCta ? (
                <Link className="btn btn--primary" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
              <ul className="closing-links">
                {quietCtas.map((cta) => (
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
