import contactContent from "../../content/contact.json";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language ?? "en");

type ContactSection = {
  id: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
};
type ContactContent = {
  h1: string;
  description?: string;
  heroText?: string;
  lastUpdated?: string;
  ctas?: { label: string; href: string; primary?: boolean }[];
  sections: ContactSection[];
  schema?: unknown;
};
const content = contactContent as unknown as ContactContent;

// The message form is the page's subject: it sits in the first screen beside
// the list of message kinds, and the aside carries the sections in the
// approved order.
export default function ContactPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="contact-hero">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{renderRich(content.heroText)}</p> : null}
            {content.lastUpdated ? (
              <p className="muted">
                Last updated{" "}
                <time dateTime={content.lastUpdated}>
                  {new Date(`${content.lastUpdated}T00:00:00Z`).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
              </p>
            ) : null}
          </header>
          <div className="contact-grid">
            <ContactForm strings={t} />
            <div className="contact-aside">
              {content.sections.map((section) => (
                <section key={section.id} id={section.id} className="contact-block">
                  {section.title ? <h2>{section.title}</h2> : null}
                  {section.body ? <p>{renderRich(section.body)}</p> : null}
                  {section.items ? (
                    <ul className="contact-kinds">
                      {section.items.map((item, i) => (
                        <li key={i}>
                          <p className="contact-kind__title">{item.title}</p>
                          <p>{renderRich(item.body ?? "")}</p>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
