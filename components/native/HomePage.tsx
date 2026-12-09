// The home page: the dated receipt calculator first, then the four questions
// a stranger asks in order (how it works, where the numbers come from, free
// vs paid, the fees disclaimer), the FAQ, and one action back to the tool.

import homeContent from "../../content/home.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { CAPTURED_AT } from "../../lib/rates";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CostCalculator } from "../site/CostCalculator";
import { renderRich, splitSentences } from "../site/richText";

const t = uiStringsFor(config.language);

type HomeSection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
  figure?: { src: string; alt: string; caption: string };
};
type FaqItem = { question: string; answer: string };
type HomeCta = { label: string; href: string; primary?: boolean };
type HomeContent = {
  h1: string;
  description?: string;
  heroText?: string;
  ctas?: HomeCta[];
  sections?: HomeSection[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = homeContent as unknown as HomeContent;
const sectionById = (id: string): HomeSection | undefined =>
  (content.sections ?? []).find((section) => section.id === id);

const howItWorks = sectionById("how-it-works");
const whereNumbers = sectionById("where-numbers-come-from");
const freeVsPaid = sectionById("free-vs-paid");
const feesNote = sectionById("fees-note");
const ctas = content.ctas ?? [];
const primaryCta = ctas.find((cta) => cta.primary);
const quietCtas = ctas.filter((cta) => !cta.primary);

// The approved lede is longer than one first screen should carry, so its first
// sentence stays as the lede above the tool and the rest continues under it -
// every word of the copy is still rendered, in order.
const heroText = content.heroText ?? "";
const heroLedeEnd = heroText.indexOf(". ");
const heroLede = heroLedeEnd === -1 ? heroText : heroText.slice(0, heroLedeEnd + 1);
const heroRest = heroLedeEnd === -1 ? "" : heroText.slice(heroLedeEnd + 2);

export default function HomePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="home-top">
            <h1 className="home-title">{content.h1}</h1>
            <p className="lead home-lede">{renderRich(heroLede)}</p>
            <p className="muted home-updated">
              Last updated <time dateTime={CAPTURED_AT}>3 December 2026</time> — rates re-checked monthly against each vendor's pricing page. Every price move is dated in the{" "}
              <Link href="/updates/">price-change log</Link>.
            </p>
            <section className="home-tool" id="calculator">
              <CostCalculator strings={t} language={config.language} />
            </section>
            {heroRest ? <p className="muted home-hero-rest">{renderRich(heroRest)}</p> : null}
          </div>

          {howItWorks && whereNumbers ? (
            <section className="section section--flush-top">
              <div className="home-duo">
                <section id="how-it-works">
                  <h2 className="panel-title">{howItWorks.title}</h2>
                  {howItWorks.body ? <p className="muted">{renderRich(howItWorks.body)}</p> : null}
                  <ol className="steps">
                    {(howItWorks.items ?? []).map((item, index) => (
                      <li key={item.title}>
                        <span className="step-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <div>
                          <h3>{item.title}</h3>
                          <p className="muted">{renderRich(item.body ?? "")}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                <section id="where-numbers-come-from">
                  <h2 className="panel-title">{whereNumbers.title}</h2>
                  {whereNumbers.body ? <p>{renderRich(whereNumbers.body)}</p> : null}
                  <div className="vendor-items">
                    {(whereNumbers.items ?? []).map((item) => (
                      <p key={item.title}>
                        <span className="vendor-name">{item.title}</span>{" "}
                        {renderRich(item.body ?? "")}
                      </p>
                    ))}
                  </div>
                  <figure className="figure media-figure">
                    <img
                      className="duotone"
                      src="/images/derived/owner-at-desk.w1440.webp"
                      srcSet="/images/derived/owner-at-desk.w480.webp 480w, /images/derived/owner-at-desk.w1440.webp 1440w"
                      sizes="(min-width: 981px) 560px, 92vw"
                      alt={t.mediaAlt}
                      loading="lazy"
                    />
                    <figcaption>{t.mediaCaption}</figcaption>
                  </figure>
                </section>
              </div>
            </section>
          ) : null}

          {freeVsPaid ? (
            <section className="section section--band">
              <div className="grid grid--8-4">
                <section id="free-vs-paid">
                  <h2 className="panel-title">{freeVsPaid.title}</h2>
                  {freeVsPaid.body ? <p className="muted">{renderRich(freeVsPaid.body)}</p> : null}
                  <div className="grid grid--2 free-paid-cards">
                    {(freeVsPaid.items ?? []).map((item) => (
                      <div className="card" key={item.title}>
                        <h3>{item.title}</h3>
                        <p>{renderRich(item.body ?? "")}</p>
                      </div>
                    ))}
                  </div>
                  {freeVsPaid.figure ? (
                    <figure className="figure media-figure">
                      <img src={freeVsPaid.figure.src} alt={freeVsPaid.figure.alt} loading="lazy" />
                      <figcaption>{freeVsPaid.figure.caption}</figcaption>
                    </figure>
                  ) : null}
                </section>
                {feesNote ? (
                  <section id="fees-note" className="notice notice--warn fees-note">
                    <h2 className="panel-title">{feesNote.title}</h2>
                    {splitSentences(feesNote.body ?? "").map((sentence, index) => (
                      <p key={index}>{renderRich(sentence)}</p>
                    ))}
                  </section>
                ) : null}
              </div>
            </section>
          ) : null}

          {content.faq && content.faq.length > 0 ? (
            <section className="section">
              <h2>{t.faqTitle}</h2>
              <div className="faq">
                {content.faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{renderRich(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            <h2 className="panel-title">{t.closingTitle}</h2>
            <div className="closing">
              {primaryCta ? (
                <a className="btn btn--primary btn--big" href="#calculator">
                  {primaryCta.label}
                </a>
              ) : null}
              <ul className="closing-links">
                {quietCtas.map((cta) => (
                  <li key={cta.href}>
                    <Link className="quiet-link" href={cta.href}>
                      {cta.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link className="quiet-link" href="/platforms/mailchimp-pricing-calculator/">
                    Mailchimp pricing calculator
                  </Link>
                </li>
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
