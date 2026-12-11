"use client";

// The site's shared chrome: one header and one footer every page renders.
// All-free site: no sign-in, no checkout, no plan badge anywhere in the
// chrome (owner decision 2026-12-09/12-10). The header keeps one row on
// desktop (brand, the nav's one link, the Guides group, the CTA) and one
// drawer on a phone; the footer carries every published page in its groups.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import { SiteEvents } from "@/components/SiteEvents";

type LinkItem = { label: string; href: string };
type ChromeProps = { config: SiteConfig; currentPath?: string };

function groupItems(group: unknown): LinkItem[] {
  const g = group as { items?: LinkItem[]; links?: LinkItem[] };
  return g.items ?? g.links ?? [];
}

function isActive(href: string, path: string): boolean {
  if (href === "/") return path === "/";
  const base = href.replace(/\/$/, "");
  return path === href || path === base || path.startsWith(`${base}/`);
}

function currentAttr(href: string, path: string) {
  return isActive(href, path) ? "page" : undefined;
}

export function SiteHeader({ config, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? "/";
  const t = uiStringsFor(config.language);
  const navLinks: LinkItem[] = config.nav ?? [];
  const groups = config.navGroups ?? [];
  const drawerLinks: LinkItem[] = [...navLinks, ...groups.flatMap((group) => groupItems(group))];

  const brand = (
    <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
      {config.brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={config.brandLogo} alt="" width={26} height={26} className="brand__img" />
      ) : null}
      <span className="brand__name">{t.brandShort}</span>
    </Link>
  );

  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <header className="ss-header" data-chrome="site">
        <div className="ss-container">
        <div className="ss-header-row">
          {brand}
          <nav className="ss-header-nav" aria-label={t.navLabel}>
            {navLinks.map((item) => (
              <Link key={item.href} href={item.href} className="header-link" aria-current={currentAttr(item.href, path)}>
                {item.label}
              </Link>
            ))}
            {groups.map((group) => (
              <details className="ss-header-group" key={group.label}>
                <summary>{group.label}</summary>
                <div className="ss-header-drop">
                  {groupItems(group).map((item) => (
                    <Link key={item.href} href={item.href} className="header-link" aria-current={currentAttr(item.href, path)}>
                      {item.label}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </nav>
          <div className="ss-header-actions">
            <a
              className="ss-header-cta"
              href="/#calculator"
              onClick={(event) => {
                if (path === "/") {
                  event.preventDefault();
                  document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              {t.runTheNumbers}
            </a>
            <details className="ss-header-menu">
              <summary aria-label={t.menuLabel}>
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
                  <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
                </svg>
              </summary>
              <nav className="ss-header-drawer" aria-label={t.navLabel}>
                {drawerLinks.map((item) => (
                  <Link key={item.href} href={item.href} className="header-link" aria-current={currentAttr(item.href, path)}>
                    {item.label}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ config, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? "/";
  const t = uiStringsFor(config.language);
  return (
    <footer className="ss-footer" data-chrome="site">
      <SiteEvents />
      <div className="ss-container">
        <div className="ss-footer-grid">
          <div>
            <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
              {config.brandLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={config.brandLogo} alt="" width={22} height={22} className="brand__img" />
              ) : null}
              <span className="brand__name">{config.brandName}</span>
            </Link>
            <p className="footer-note">{config.footerNote}</p>
          </div>
          {(config.footerGroups ?? []).map((group) => (
            <nav className="footer-group" key={group.title} aria-label={group.title}>
              <p className="footer-title">{group.title}</p>
              <ul className="footer-list">
                {(group.links ?? []).map((item) => (
                  <li key={item.href}>
                    <Link className="footer-link" href={item.href} aria-current={currentAttr(item.href, path)}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="ss-footer-small">
          <span>© {new Date().getFullYear()} {config.brandName}</span>
          <span>{config.footerNote ? null : null}</span>
          <a className="footer-link" href="https://www.shipsite.ai" target="_blank" rel="noopener">
            {t.footerMadeWith}
          </a>
        </div>
      </div>
    </footer>
  );
}
