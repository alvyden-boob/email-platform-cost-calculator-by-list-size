import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "./SiteChrome";
import { renderRich } from "./richText";

export type LegalSection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
};
export type LegalContent = {
  title?: string;
  h1: string;
  description?: string;
  heroText?: string;
  ctas?: { label: string; href: string; primary?: boolean }[];
  sections: LegalSection[];
  schema?: unknown;
};

const t = uiStringsFor(config.language ?? "en");

// The three legal documents share one reading layout: a centred prose column,
// the document's sections in the approved order, and the page's own quiet
// links at the end. They are one kind of page, drawn once.
export function LegalDoc({ doc }: { doc: LegalContent }) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="legal-page">
        <div className="container">
          <header className="legal-hero">
            <h1>{doc.h1}</h1>
            {doc.heroText ? <p className="lead">{renderRich(doc.heroText)}</p> : null}
          </header>
          <div className="legal-body">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id} className="legal-section">
                {section.title ? <h2>{section.title}</h2> : null}
                {section.body ? <p>{renderRich(section.body)}</p> : null}
                {section.items ? (
                  <dl className="legal-items">
                    {section.items.map((item, i) => (
                      <div key={i} className="legal-item">
                        <dt>{item.title}</dt>
                        <dd>{renderRich(item.body ?? "")}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </section>
            ))}
            {doc.ctas?.length ? (
              <p className="closing-links">
                {doc.ctas.map((cta) => (
                  <Link key={cta.href} href={cta.href} className="quiet-link">
                    {cta.label}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
