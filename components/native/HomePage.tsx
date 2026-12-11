// The home page: the dated-receipt calculator first, then the approved
// sections in the copy's own order, the FAQ just before the closing, and the
// closing's one action back to the tool. Composed from the layout kit
// (HeroTool / Section / Points / Closing); the look is the site's own system
// (recipe tokens + globals.css), and every word comes from the content prop.
import { Fragment, type ReactNode } from "react";
import { Closing, HeroTool, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import CostCalculator from "@/components/CostCalculator";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type HomePageProps = {
  content: PageContent;
  config: SiteConfig;
  route?: unknown;
};

const paras = (text: string | undefined | null): ReactNode[] =>
  (text ?? "")
    .split(/\n{2,}/)
    .map((para, index) => <p key={index}>{renderInline(para)}</p>);

const pointItems = (
  entries: Array<{ title?: string; body?: string }> | undefined,
): Parameters<typeof Points>[0]["items"] =>
  (entries ?? []).map((entry, index) => ({
    title: entry.title,
    text: renderInline(entry.body ?? ""),
    key: `${index}`,
  }));

function renderSection(section: PageSection): ReactNode {
  switch (section.id) {
    case "calculator":
      // The tool's own explanation paragraph; the tool above answers the
      // frozen CTA, so no second primary button is rendered for it.
      return (
        <Section id="run-the-calculation" title={section.title} key={section.id}>
          {paras(section.body)}
        </Section>
      );
    case "how-it-works":
      return (
        <Section id={section.id} title={section.title} key={section.id}>
          {paras(section.body)}
          <Points items={pointItems(section.steps)} ordered />
        </Section>
      );
    case "platform-costs": {
      const table = section.table;
      return (
        <Section id={section.id} title={section.title} key={section.id}>
          {paras(section.body)}
          {table ? (
            <figure className="ledger">
              <figcaption className="ledger__caption">
                {table.lastCheckedAt ? (
                  <time dateTime={table.lastCheckedAt}>{table.caption}</time>
                ) : (
                  table.caption
                )}
              </figcaption>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {table.columns.map((column, index) => (
                        <th key={column} scope="col" className={index === 2 ? "num" : undefined}>
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row) => (
                      <tr key={row.recordKey ?? row.cells[0]}>
                        <th scope="row">
                          {row.sourceUrl ? (
                            <a href={row.sourceUrl} target="_blank" rel="nofollow sponsored noopener">
                              {row.cells[0]}
                            </a>
                          ) : (
                            row.cells[0]
                          )}
                        </th>
                        {row.cells.slice(1).map((cell, index) => (
                          <td key={index} className={index === 1 ? "num" : undefined}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </figure>
          ) : null}
        </Section>
      );
    }
    case "plans":
      return (
        <Section id={section.id} title={section.title} band key={section.id}>
          {paras(section.body)}
        </Section>
      );
    case "closing":
      return null;
    default:
      return (
        <Section id={section.id} title={section.title} key={section.id}>
          {paras(section.body)}
          {(() => {
            const items = pointItems(section.items);
            return items.length ? <Points items={items} /> : null;
          })()}
        </Section>
      );
  }
}

function renderClosing(section: PageSection, t: UiStrings): ReactNode {
  return (
    <Closing
      id="closing"
      title={section.title}
      line={section.body}
      action={
        <a className="ss-primary on-dark lg" href="#calculator">
          {t.priceButton}
        </a>
      }
    />
  );
}

export default function HomePage({ content, config }: HomePageProps) {
  const t = uiStringsFor(config.language);
  const lead = (content.heroText ?? "").split(/(?<=[.!?])\s/)[0];
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="calculator" title={content.h1} lead={lead}>
          <CostCalculator strings={t} brandName={config.brandName} />
        </HeroTool>
        {sections.map((section) =>
          section.id === "closing" ? (
            <Fragment key="closing-with-faq">
              <Section id="faq" title={t.faqTitle}>
                <div className="faq">
                  {(content.faq ?? []).map((entry) => (
                    <div className="faq-item" key={entry.question}>
                      <h3>{entry.question}</h3>
                      {paras(entry.answer)}
                    </div>
                  ))}
                </div>
              </Section>
              {renderClosing(section, t)}
            </Fragment>
          ) : (
            renderSection(section)
          ),
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
