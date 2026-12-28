// /contact/ — the contact page. The working form sits where the eye lands;
// "What to write about" sits beside it as the aside, and "What this site
// cannot help with" runs below the pair in quieter type. On a phone the
// grid stacks with the form leading. Renders the approved copy in
// content/contact.json word for word.

import contactContent from "../../content/contact.json";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language);

type ContactItem = { title?: string; body?: string };
type ContactSection = { id: string; title?: string; body?: string; items?: ContactItem[] };
type PageCta = { label: string; href: string; primary?: boolean };
type ContactContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: ContactSection[];
};

const content = contactContent as unknown as ContactContent;
const sections = Object.fromEntries((content.sections ?? []).map((s) => [s.id, s]));
const whatToWrite = sections["what-to-write"];
const cannotHelp = sections["what-we-cannot-help"];

export default function ContactPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="contact-hero section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="lead prose-measure">{renderRich(content.heroText)}</p>
            ) : null}
          </header>

          <div className="contact-grid">
            <div className="contact-block" id="contact-form">
              <ContactForm strings={t} />
            </div>
            <aside className="contact-aside contact-block" id="what-to-write">
              {whatToWrite ? (
                <>
                  <h2 className="panel-title">{whatToWrite.title}</h2>
                  {whatToWrite.body ? <p>{renderRich(whatToWrite.body)}</p> : null}
                  <ul className="contact-kinds">
                    {(whatToWrite.items ?? []).map((item) => (
                      <li key={item.title}>
                        <span className="contact-kind__title">{item.title}</span>
                        <p>{renderRich(item.body ?? "")}</p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </aside>
          </div>

          {cannotHelp ? (
            <section className="section" id={cannotHelp.id}>
              <h2 className="panel-title">{cannotHelp.title}</h2>
              <p className="muted prose-measure">{renderRich(cannotHelp.body ?? "")}</p>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
