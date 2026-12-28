// /how-much-does-email-marketing-cost/ — the guide. The approved copy is an
// editorial answer: the short answer as the lead, the cost bands, the
// breakdown of the bill, the dated snapshot table, then the questions. The
// calculator stays on the home page; the guide routes to it — the hero's
// primary CTA during the read and one quiet link worded with the tool's own
// verb at the end. Renders content/how-much-email-marketing-cost.json word
// for word.

import guideContent from "../../content/how-much-email-marketing-cost.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import CaptureDataTable, { type CaptureTableData } from "../site/CaptureTable";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language);

type GuideItem = { title?: string; body?: string };
type GuideImage = { src: string; alt: string; credit?: string; sourceUrl?: string };
type GuideSection = {
  id: string;
  title?: string;
  body?: string;
  items?: GuideItem[];
  steps?: GuideItem[];
  image?: GuideImage;
  table?: CaptureTableData;
};
type PageCta = { label: string; href: string; primary?: boolean };
type FaqItem = { question: string; answer: string };
type GuideContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: GuideSection[];
  faq?: FaqItem[];
};

const content = guideContent as unknown as GuideContent;
const sections = Object.fromEntries((content.sections ?? []).map((s) => [s.id, s]));
const direct = sections["direct-answer"];
const breakdown = sections["cost-breakdown"];
const bySize = sections["by-list-size"];
const faqSection = sections["faq"];
const primaryCta = (content.ctas ?? []).find((cta) => cta.primary);
const quietCta = (content.ctas ?? []).find((cta) => !cta.primary);

const AVIF_SRCSET = [480, 960, 1440]
  .map((w) => `/images/derived/coffee-desk-planning.w${w}.avif ${w}w`)
  .join(", ");
const WEBP_SRCSET = [480, 960, 1440]
  .map((w) => `/images/derived/coffee-desk-planning.w${w}.webp ${w}w`)
  .join(", ");
const FIGURE_SIZES = "(min-width: 768px) 46rem, 100vw";

function ItemStack({ items }: { items?: GuideItem[] }) {
  if (!items?.length) return null;
  return (
    <ul className="parts">
      {items.map((item) => (
        <li key={item.title}>
          <h3>{item.title}</h3>
          <p>{renderRich(item.body ?? "")}</p>
        </li>
      ))}
    </ul>
  );
}

export default function EmailCostGuidePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="lead prose-measure">{renderRich(content.heroText)}</p>
            ) : null}
            <div className="cta-row">
              {primaryCta ? (
                <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
              {quietCta ? (
                <Link className="quiet-link" href={quietCta.href}>
                  {quietCta.label}
                </Link>
              ) : null}
            </div>
          </header>

          {direct ? (
            <section className="section" id={direct.id}>
              <h2 className="panel-title">{direct.title}</h2>
              {direct.body ? (
                <p className="muted prose-measure">{renderRich(direct.body)}</p>
              ) : null}
              <div className="grid grid--3">
                {(direct.items ?? []).map((item) => (
                  <div className="band-card" key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{renderRich(item.body ?? "")}</p>
                  </div>
                ))}
              </div>
              {direct.image ? (
                <figure className="guide-figure">
                  <picture>
                    <source type="image/avif" srcSet={AVIF_SRCSET} sizes={FIGURE_SIZES} />
                    <img
                      src={direct.image.src}
                      srcSet={WEBP_SRCSET}
                      sizes={FIGURE_SIZES}
                      alt={direct.image.alt}
                      loading="lazy"
                    />
                  </picture>
                  <figcaption>
                    {direct.image.sourceUrl ? (
                      <a
                        href={direct.image.sourceUrl}
                        target="_blank"
                        rel="nofollow sponsored noopener"
                      >
                        {direct.image.credit}
                      </a>
                    ) : (
                      direct.image.credit
                    )}
                  </figcaption>
                </figure>
              ) : null}
            </section>
          ) : null}

          {breakdown ? (
            <section className="section" id={breakdown.id}>
              <h2 className="panel-title">{breakdown.title}</h2>
              {breakdown.body ? (
                <p className="muted prose-measure">{renderRich(breakdown.body)}</p>
              ) : null}
              {breakdown.steps?.length ? (
                <ol className="numbered-steps">
                  {breakdown.steps.map((step) => (
                    <li key={step.title}>
                      <h3>{step.title}</h3>
                      <p>{renderRich(step.body ?? "")}</p>
                    </li>
                  ))}
                </ol>
              ) : null}
              <ItemStack items={breakdown.items} />
            </section>
          ) : null}

          {bySize ? (
            <section className="section" id={bySize.id}>
              <h2 className="panel-title">{bySize.title}</h2>
              {bySize.body ? (
                <p className="muted prose-measure">{renderRich(bySize.body)}</p>
              ) : null}
              {bySize.table ? (
                <CaptureDataTable table={bySize.table} markCheapest minWidth={560} dateInCaption />
              ) : null}
              <ItemStack items={bySize.items} />
            </section>
          ) : null}

          {faqSection ? (
            <section className="section" id={faqSection.id}>
              <h2 className="panel-title">{faqSection.title}</h2>
              {faqSection.body ? (
                <p className="muted">{renderRich(faqSection.body)}</p>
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
          ) : null}

          <section className="section section--tight">
            <Link className="quiet-link" href="/">
              {t.calculate}
            </Link>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
