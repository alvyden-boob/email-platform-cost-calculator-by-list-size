// The site's shared chrome: one header and one footer every page renders.
// The look lives in the site's recipe sheet (components/native/recipe-styles.ts);
// this file only carries the structure and the approved config's data.
//
// Header: brand on the left, nav links grouped close together, the main
// action (Sign in) on the far right. Footer: the config's groups, the
// provenance note, and the Free-plan link home.

import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { NavLinks } from "./NavClient";

const t = uiStringsFor(config.language);

export function SiteHeader() {
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
            <img src={config.brandLogo ?? undefined} alt="" width={30} height={30} />
            <span>{config.brandName}</span>
          </Link>
          <NavLinks items={config.nav} label={t.navLabel} />
          <div className="header-actions">
            <a className="btn btn--outline" href="/api/auth/google/start" data-shipsite-google-login>
              {t.signIn}
            </a>
          </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <p className="footer-brand-name">
            <img src={config.brandLogo ?? undefined} alt="" width={30} height={30} />
            <span>{config.brandName}</span>
          </p>
          <p className="footer-note">{config.footerNote}</p>
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav className="footer-group" key={group.title} aria-label={group.title}>
            <p className="footer-title">{group.title}</p>
            <ul className="footer-list">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container">
        <p className="footer-smallprint">
          <span>© {new Date().getFullYear()} {config.brandName}</span>
          <a className="footer-link" href="https://www.shipsite.ai" rel="noopener">
            Made with ShipSite
          </a>
        </p>
      </div>
    </footer>
  );
}
