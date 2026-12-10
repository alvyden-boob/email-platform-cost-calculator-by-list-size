"use client";

// The site's shared chrome: one header and one footer every page renders.
// The header is a client component because aria-current needs the live
// pathname (usePathname); pages hand the site config in as a prop - a client
// component never imports lib/site-config itself. The look lives in the
// site's recipe sheet (components/native/recipe-styles.ts); this file only
// carries the structure and the config's data.
//
// Header: brand on the left, the nav grouped close together, the account
// area (sign in / sign out) at the right end. Footer: the config's groups,
// the provenance note, and the Free-plan link home.
// Selling is on: the header carries the sign-in control and the pricing
// page's paid plans carry real checkout links into /api/pay.

import AccountArea from "../AccountArea.tsx";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";

export type SiteHeaderProps = {
  config: SiteConfig;
  /** Optional override of the live pathname (frozen pages and tests). */
  currentPath?: string;
};

export function SiteHeader({ config, currentPath }: SiteHeaderProps) {
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? "/";
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={30} height={30} /> : null}
            <span>{config.brandName}</span>
          </Link>
          <nav className="main-nav" aria-label={t.navLabel}>
            {config.nav.map((item) => {
              const current =
                path === item.href || (item.href !== "/" && path.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                  aria-current={current ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <AccountArea />
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link href="/" className="footer-brand-name">
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={30} height={30} /> : null}
            <span>{config.brandName}</span>
          </Link>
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
