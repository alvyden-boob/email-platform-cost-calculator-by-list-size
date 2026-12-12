// The pricing page, free-first: what is free (the four free feature cards),
// the one table that says what the site does and does not charge for, the FAQ
// and one action back to the calculator. It renders every section of the
// approved copy in content/pricing.json as written — no paid cards, no
// checkout control, no link into the pay API.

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
type PricingSection = {
  id: string;
  title?: string;
  body?: string;
  items?: PricingSectionItem[];
  table?: {
    caption: string;
    columns: string[];
    rows: { cells: string[] }[];
    lastCheckedAt?: string;
  };
};
type PricingContent = {
  h1: string;
  heroText?: string;
  ctas?: PricingCta[];
  sections?: PricingSection[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = pricingContent as unknown as PricingContent;
const sections = content.sections ?? [];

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

export default function PricingPage() {
  const backCta = (content.ctas ?? []).find((cta) => cta.href === "/");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{renderRich(content.heroText ?? "")}</p>
          </header>

          {sections.map((section) => (
            <section id={section.id} className="section" key={section.id}>
              {section.title ? <h2 className="panel-title">{section.title}</h2> : null}
              {section.body ? <p className="muted">{renderRich(section.body)}</p> : null}
              {section.items && section.items.length > 0 ? (
                <Items items={section.items} />
              ) : null}
              {section.table ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <caption>{section.table.caption}</caption>
                    <thead>
                      <tr>
                        {section.table.columns.map((column, index) => (
                          <th key={index} scope="col">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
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
              ) : null}
            </section>
          ))}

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
                  .filter((cta) => cta.href !== "/")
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
