"use client";

// The site's shared chrome: one header and one footer every page renders.
// The header is a client component because aria-current needs the live
// pathname (usePathname); pages hand the site config in as a prop - a client
// component never imports lib/site-config itself. The look lives in the
// site's own stylesheet (app/globals.css) and the design recipe
// (components/native/recipe-styles.ts); this file carries the structure and
// the config's data.
//
// Header: brand on the left, the nav grouped close together (config.nav
// first, then the config's nav groups), the calculator CTA, then the
// platform account area at the header's right end. On a phone the links
// move into a drawer behind the Menu button so the header stays one short
// row, with the account area listed there too. Footer: the config's
// groups, the provenance note, and the Free-plan link home.
// This launch state is free-first: the calculator runs with no account and
// nothing is sold yet. <AccountArea /> is platform chrome: it only links
// once sign-in is ready on the Worker and shows "Sign-in coming soon"
// until then; the pricing page's paid plans are marked coming soon with
// their dormant checkout links (data-shipsite-checkout), never a button
// that buys. Owner decision 2026-12-09 (permanent all-free launch) stands:
// the calculator itself is client-side (P42) and registration-free.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AccountArea } from "../AccountArea";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems: { label: string; href: string }[] = [
    ...config.nav,
    ...(config.navGroups ?? []).flatMap((group) => group.items),
  ];

  const renderLink = (item: { label: string; href: string }) => {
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
  };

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
            {navItems.map(renderLink)}
          </nav>
          <Link
            href="/#calculator"
            className="btn btn--primary site-header__cta"
            data-shipsite-cta="header_calculator"
          >
            {t.headerCta}
          </Link>
          <AccountArea pricingHref="/pricing/" />
          <button
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? t.menuCloseLabel : t.menuOpenLabel}
          </button>
        </div>
        <div className="site-header__drawer" id="site-menu" hidden={!menuOpen}>
          <nav className="container site-header__drawer-nav" aria-label={t.navLabel}>
            {navItems.map(renderLink)}
          </nav>
          <div className="container site-header__drawer-account">
            <AccountArea layout="list" pricingHref="/pricing/" />
          </div>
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
