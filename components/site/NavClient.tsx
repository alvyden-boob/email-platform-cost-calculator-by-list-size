"use client";

// The small client pieces of the site chrome: the nav (which needs the live
// pathname for aria-current) . Everything else in the header and footer is
// rendered by the server component in SiteChrome.tsx, which hands this file
// its data as props.

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLinkItem = { label: string; href: string };

export function NavLinks({ items, label }: { items: NavLinkItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav className="main-nav" aria-label={label}>
      {items.map((item) => {
        const current =
          pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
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
  );
}
