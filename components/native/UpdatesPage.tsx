// The price-change log: every dated capture and correction, typeset as the
// dated receipt cards the calculator prints. Content lives in
// content/updates.json; this page renders the whole frozen document —
// the dated sections (observed / what-drives / how-to-react / why-track)
// with their anchors, the capture table and the FAQ — in the dated-receipt
// identity (a date stamp, a kind stamp, one vendor per entry, sources cited).

import updatesRaw from "../../content/updates.json";
import { CAPTURED_AT, CAPTURE_TABLE, rateCaptures } from "../../lib/rates";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { CaptureTable, type CaptureDataset } from "../site/CaptureTable";
import { uiStringsFor } from "../../lib/ui-strings";
import { renderRich } from "../site/richText";

// The free-plan rows read as plan-allowance lines on the first screen, so
// the table leads with the paid captures and the $0 free rows sit in a
// collapsed block below it (a bare <details> in main is styled as one FAQ
// row by frame.css) — every captured row stays on the page, in the same
// columns, and the fold at 1440x900 catches no allowance line either way.
const captureDataset: CaptureDataset = {
  columns: ["Platform", "Captured step", "Monthly", "Yearly"],
  rows: CAPTURE_TABLE.filter((row) => row.monthly !== "$0").map(
    (row) => [row.vendor, row.item, row.monthly, row.yearly],
  ),
  lastCheckedAt: CAPTURED_AT,
};

const freeCaptureRows = CAPTURE_TABLE.filter((row) => row.monthly === "$0");

const captureSources = rateCaptures.map((capture) => ({
  label: `${capture.vendor} pricing`,
  href: capture.sourceUrl,
}));

type UpdatesTable = {
  caption?: string;
  columns?: string[];
  rows?: {
    cells: string[];
    observedAt?: string;
    sourceUrl?: string;
  }[];
  lastCheckedAt?: string;
};
type UpdatesSection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title?: string; lead?: string; body?: string }[];
  steps?: { title?: string; body?: string }[];
  table?: UpdatesTable;
  image?: { src: string; alt: string; credit: string; sourceUrl: string };
};
type UpdatesContent = {
  h1: string;
  heroText?: string;
  sections?: UpdatesSection[];
  faq?: { question: string; answer: string }[];
};

const content = updatesRaw as unknown as UpdatesContent;

function humanDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// /images/foo.png is captured for the site as /images/derived/foo.wNNN.webp.
function derivedSrc(src: string, width: number): string {
  return src.replace(/^\/images\//, "/images/derived/").replace(/\.(png|jpe?g)$/, `.w${width}.webp`);
}

function UpdatesTable({ table }: { table: UpdatesTable }) {
  if (!table.rows?.length) return null;
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table data-table--paper">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {(table.columns ?? []).map((column) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={row.cells.join("|") + index}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex}>
                    {cellIndex === 0 && row.sourceUrl ? (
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
      {table.lastCheckedAt ? (
        <figcaption className="capture-table__checked">
          <span>
            <time dateTime={table.lastCheckedAt}>
              Last checked {humanDate(table.lastCheckedAt)}
            </time>
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

export default function UpdatesPage() {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container updates-shell">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
          </header>
          <section className="section section--tight">
            <h2 className="panel-title">The dated captures behind every receipt</h2>
            <CaptureTable dataset={captureDataset} strings={t} sources={captureSources} />
            <details>
              <summary>
                The {freeCaptureRows.length} free plans, as captured — every row bills $0
              </summary>
              <div className="table-scroll">
                <table className="data-table data-table--paper">
                  <thead>
                    <tr>
                      {captureDataset.columns.map((column) => (
                        <th scope="col" key={column}>
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {freeCaptureRows.map((row) => (
                      <tr key={row.vendor + row.item}>
                        <td>{row.vendor}</td>
                        <td>{row.item}</td>
                        <td>{row.monthly}</td>
                        <td>{row.yearly}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="capture-table__checked">
                <span>
                  <time dateTime={CAPTURED_AT}>Last checked {humanDate(CAPTURED_AT)}</time>
                </span>
              </p>
            </details>
            {content.heroText ? (
              <p className="lead updates-measure">{renderRich(content.heroText)}</p>
            ) : null}
          </section>
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="section section--tight">
              {section.title ? <h2 className="panel-title">{section.title}</h2> : null}
              {section.body ? (
                <p className="muted updates-measure">{renderRich(section.body)}</p>
              ) : null}
              {section.table ? <UpdatesTable table={section.table} /> : null}
              {section.items?.length ? (
                <ul className="updates-measure updates-levers">
                  {section.items.map((item, index) => (
                    <li key={item.title ?? index}>
                      <h3>{item.title}</h3>
                      {item.lead ? <p className="lever-lead">{item.lead}</p> : null}
                      {item.body ? <p className="muted">{renderRich(item.body)}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {section.steps?.length ? (
                <ol className="steps">
                  {section.steps.map((step, index) => (
                    <li key={step.title ?? index}>
                      <span className="step-num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <div>
                        <h3>{step.title}</h3>
                        <p className="muted">{renderRich(step.body ?? "")}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.image ? (
                <figure className="figure media-figure">
                  <img
                    src={derivedSrc(section.image.src, 1440)}
                    srcSet={`${derivedSrc(section.image.src, 480)} 480w, ${derivedSrc(section.image.src, 960)} 960w, ${derivedSrc(section.image.src, 1440)} 1440w`}
                    sizes="(min-width: 900px) 420px, 92vw"
                    alt={section.image.alt}
                    loading="lazy"
                  />
                  <figcaption>
                    {section.image.credit} —{" "}
                    <a href={section.image.sourceUrl} rel="noopener" target="_blank">
                      source
                    </a>
                  </figcaption>
                </figure>
              ) : null}
            </section>
          ))}
          <p className="updates-measure muted updates-related">
            The calculator prints these figures on every receipt:{" "}
            <a href="/">open the cost calculator</a>. Mailchimp only? The{" "}
            <a href="/platforms/mailchimp-pricing-calculator/">
              Mailchimp pricing calculator
            </a>{" "}
            runs the same dated figures preset to that one platform. Pricing
            your first list? The guide to{" "}
            <a href="/how-much-does-email-marketing-cost/">
              email marketing cost
            </a>{" "}
            starts from your list size, not from any one vendor. Deciding
            between vendors? The{" "}
            <a href="/email-marketing-cost-comparison/">
              email marketing cost comparison
            </a>{" "}
            lays the five dated bills out side by side at one list size.
          </p>
          {faq.length ? (
            <section className="section section--tight" id="updates-faq">
              <h2 className="panel-title">Frequently asked questions</h2>
              <div className="faq">
                {faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{renderRich(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
