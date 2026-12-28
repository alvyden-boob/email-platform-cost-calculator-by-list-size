// The home page: the dated receipt calculator first, then every content
// section in the order the content file sets them. The renderer below is
// generic on purpose: any section the content adds (body, steps, cards,
// capture table) is rendered, so no approved copy can silently go missing.

import { Fragment } from "react";
import homeContent from "../../content/home.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { CAPTURED_AT } from "../../lib/rates";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CostCalculator } from "../site/CostCalculator";
import { renderRich } from "../site/richText";
import { TierRatesTable } from "../site/TierRatesTable";
import {
  DirectAnswer,
  WorkedReceiptTable,
  VerifySources,
} from "../site/HomeGrowthSections";

const t = uiStringsFor(config.language);

type HomeStep = { title?: string; body?: string; points?: string[] };
type HomeItem = { title?: string; body?: string };
type HomeAsidePoint = { lead: string; rest: string };
type HomeAside = { title?: string; body?: string; points?: HomeAsidePoint[] };
type HomeTableRow = {
  cells: string[];
  recordKey?: string;
  evidenceRefs?: string[];
  observedAt?: string;
  sourceUrl?: string;
};
type HomeTable = {
  computed?: boolean | string;
  caption?: string;
  columns?: string[];
  rows?: HomeTableRow[];
  note?: string;
};
type HomeSection = {
  id: string;
  title?: string;
  body?: string;
  points?: string[];
  steps?: HomeStep[];
  items?: HomeItem[];
  itemsTable?: boolean;
  tableHeaders?: string[];
  table?: HomeTable;
  aside?: HomeAside;
};
type FaqItem = { question: string; answer: string };
type HomeCta = { label: string; href: string; primary?: boolean };
type HomeContent = {
  h1: string;
  description?: string;
  heroHint?: string;
  heroText?: string;
  ctas?: HomeCta[];
  sections?: HomeSection[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = homeContent as unknown as HomeContent;
const sections = content.sections ?? [];
const sectionById = (id: string): HomeSection | undefined =>
  sections.find((section) => section.id === id);

const calculator = sectionById("calculator");
const howItWorks = sectionById("how-it-works");
const whereNumbers = sectionById("where-numbers-come-from");
const closing = sectionById("closing");
const genericSections = sections.filter(
  (section) =>
    section.id !== "calculator" &&
    section.id !== "how-it-works" &&
    section.id !== "where-numbers-come-from" &&
    section.id !== "closing"
);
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

function Cards({ items }: { items: HomeItem[] }) {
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

function Steps({ items }: { items: HomeStep[] }) {
  return (
    <ol className="steps">
      {items.map((item, index) => (
        <li key={item.title ?? index}>
          <span className="step-num" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <h3>{item.title}</h3>
            {item.body ? <p className="muted">{renderRich(item.body)}</p> : null}
            {item.points && item.points.length > 0 ? (
              <ul className="step-points">
                {item.points.map((point) => (
                  <li key={point}>{renderRich(point)}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function CaptureTable({ table }: { table: HomeTable }) {
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {(table.columns ?? []).map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row) => (
              <tr key={row.recordKey ?? row.cells.join("|")}>
                {row.cells.map((cell, index) => (
                  <td key={index}>
                    {index === 0 && row.sourceUrl ? (
                      <a
                        href={row.sourceUrl}
                        target="_blank"
                        rel="nofollow sponsored noopener"
                      >
                        {cell}
                      </a>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted">
        {rowDateNote(table)}
      </figcaption>
    </figure>
  );
}

// A table whose rows are not dated vendor captures: no vendor links and no
// "read on" note — the content file carries any note it wants.
function PlainTable({ table }: { table: HomeTable }) {
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {(table.columns ?? []).map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row) => (
              <tr key={row.cells.join("|")}>
                {row.cells.map((cell, index) => (
                  <td key={index}>{renderRich(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.note ? <figcaption className="muted">{table.note}</figcaption> : null}
    </figure>
  );
}

// The key-numbers panel that sits beside a long prose or steps column, so the
// section never leaves an empty half on desktop.
function ItemsTable({ tableHeaders, items }: { tableHeaders?: string[]; items: HomeItem[] }) {
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          {tableHeaders && tableHeaders.length > 0 ? (
            <thead>
              <tr>
                {tableHeaders.map((header) => (
                  <th scope="col" key={header}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {items.map((item) => (
              <tr key={item.title}>
                <th scope="row">{item.title}</th>
                <td>{renderRich(item.body ?? "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function SidePanel({ aside }: { aside: HomeAside }) {
  return (
    <aside className="panel">
      {aside.title ? <h3>{aside.title}</h3> : null}
      {aside.body ? <p className="muted">{renderRich(aside.body)}</p> : null}
      {aside.points && aside.points.length > 0 ? (
        <ul className="stat-list">
          {aside.points.map((point) => (
            <li key={point.lead}>
              <strong>{point.lead}</strong>
              <span>{point.rest}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}

function rowDateNote(table: HomeTable): string {
  const dates = (table.rows ?? [])
    .map((row) => row.observedAt)
    .filter((date): date is string => Boolean(date));
  const day = dates.length > 0 ? dates[0] : "";
  const unique = new Set(dates);
  return unique.size <= 1
    ? `Each price was read on the vendor's own pricing page${day ? ` on ${day}` : ""}; the platform name in the first column links to it.`
    : "Each price was read on the vendor's own pricing page; the platform name in the first column links to it.";
}

// Every section other than the calculator, the how-it-works/where-numbers duo
// and the closing (which render in their own layout) in content order.
function GenericSection({
  section,
  anchorId,
}: {
  section: HomeSection;
  anchorId?: string;
}) {
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title" id={anchorId}>{section.title}</h2>
      {section.body && section.points && section.points.length > 0 ? (
        <div className="grid grid--2">
          <p className="muted prose-measure">{renderRich(section.body)}</p>
          <aside className="panel">
            <ul className="section-points muted">
              {section.points.map((point) => (
                <li key={point}>{renderRich(point)}</li>
              ))}
            </ul>
          </aside>
        </div>
      ) : (
        <>
          {section.body ? <p className="muted prose-measure">{renderRich(section.body)}</p> : null}
          {section.points && section.points.length > 0 ? (
            <ul className="section-points muted">
              {section.points.map((point) => (
                <li key={point}>{renderRich(point)}</li>
              ))}
            </ul>
          ) : null}
        </>
      )}
      {section.aside ? (
        <div className="grid grid--2">
          <div>
            {section.steps && section.steps.length > 0 ? <Steps items={section.steps} /> : null}
            {section.items && section.items.length > 0 ? (
              section.itemsTable
                ? <ItemsTable tableHeaders={section.tableHeaders} items={section.items} />
                : <Cards items={section.items} />
            ) : null}
          </div>
          <SidePanel aside={section.aside} />
        </div>
      ) : (
        <>
          {section.steps && section.steps.length > 0 ? <Steps items={section.steps} /> : null}
          {section.items && section.items.length > 0 ? (
            section.itemsTable
              ? <ItemsTable tableHeaders={section.tableHeaders} items={section.items} />
              : <Cards items={section.items} />
          ) : null}
        </>
      )}
      {section.table ? (
        section.table.computed === true ? (
          <TierRatesTable />
        ) : section.table.computed === "direct-answer" ? (
          <DirectAnswer />
        ) : section.table.computed === "worked-receipt" ? (
          <WorkedReceiptTable />
        ) : section.table.computed === "verify-sources" ? (
          <VerifySources />
        ) : (section.table.rows ?? []).some(
            (row) => row.sourceUrl || row.observedAt,
          ) ? (
          <CaptureTable table={section.table} />
        ) : (
          <PlainTable table={section.table} />
        )
      ) : null}
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="home-top">
            <div className="home-head">
              <h1 className="home-title">{content.h1}</h1>
            </div>
            <section className="home-tool" id="calculator">
              <CostCalculator strings={t} language={config.language} />
            </section>
            <div className="home-after">
              <p className="lead home-lede">{renderRich(heroLede)}</p>
              <p className="muted home-updated">
                Last checked <time dateTime={CAPTURED_AT}>3 December 2026</time> — rates
                updated when the site is rebuilt, straight from each vendor's pricing page.
              </p>
              {content.heroHint ? (
                <p className="muted small home-hero-hint">{renderRich(content.heroHint)}</p>
              ) : null}
            </div>
            {calculator?.body ? (
              <p className="muted prose-measure home-calculator-note">{renderRich(calculator.body)}</p>
            ) : null}
            {heroRest ? <p className="muted home-hero-rest">{renderRich(heroRest)}</p> : null}
          </div>

          {/* How it works renders alone; the capture-date section slots into
              the reading flow after "Which platforms and prices it covers" so
              the promised section order holds. */}
          {howItWorks ? (
            <section className="section section--flush-top">
              <section id="how-it-works">
                <h2 className="panel-title">{howItWorks.title}</h2>
                <div className="grid grid--2">
                  <div>
                    {howItWorks.body ? (
                      <p className="muted">{renderRich(howItWorks.body)}</p>
                    ) : null}
                    {howItWorks.steps ? <Steps items={howItWorks.steps} /> : null}
                  </div>
                  {howItWorks.aside ? <SidePanel aside={howItWorks.aside} /> : null}
                </div>
              </section>
            </section>
          ) : null}

          {genericSections.map((section) => (
            <Fragment key={section.id}>
              <GenericSection
                section={section}
                anchorId={section.id === "platforms-covered" ? "platform-costs" : undefined}
              />
              {section.id === "platforms-covered" && whereNumbers ? (
                <section className="section" id="where-numbers-come-from">
                  <h2 className="panel-title" id="why-dated">{whereNumbers.title}</h2>
                  {whereNumbers.body ? <p>{renderRich(whereNumbers.body)}</p> : null}
                  {whereNumbers.items ? <Cards items={whereNumbers.items} /> : null}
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
              ) : null}
            </Fragment>
          ))}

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

          <section className="section section--tight" id="closing">
            <h2 className="panel-title">{closing?.title ?? t.closingTitle}</h2>
            {closing?.body ? <p className="muted prose-measure">{renderRich(closing.body)}</p> : null}
            {closing?.items ? <Cards items={closing.items} /> : null}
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
                <li>
                  <Link className="quiet-link" href="/email-marketing-cost-comparison/">
                    Email marketing cost comparison
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/contact/">
                    Spot a wrong figure? Write to us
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
