"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "../../lib/site-config";
import { trackEvent } from "../../lib/analytics";

type AnalyticsTags = NonNullable<typeof siteConfig.analyticsTags>;

function appendScript(src: string, attrs: Record<string, string> = {}) {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
}

/**
 * The site's own analytics tags (owner-accounts.md, "Analytics"): read
 * from lib/site-config.json's `analyticsTags` and injected into <head>
 * on production builds only — a preview stays out of every measurement.
 * Renders nothing itself; appends each tag with document.createElement
 * as site code must (no raw-HTML injection).
 */
export function AnalyticsHead({ preview }: { preview: boolean }) {
  useEffect(() => {
    if (preview) return;
    const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
    if (!tags) return;
    if (tags.ga4) {
      appendScript(
        `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`
      );
      const init = document.createElement("script");
      init.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${tags.ga4}');`;
      document.head.appendChild(init);
    }
    if (tags.gtm) {
      appendScript(
        `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`
      );
    }
    if (tags.clarity) {
      // PageRenderer server-renders this exact script tag into <head>
      // (owner request orq_r145vdpkgw: Clarity in the raw HTML, same level
      // as GA4/GTM). Skip it here when that tag is already present so a
      // hydration pass never loads the tag twice.
      const claritySrc = `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`;
      if (!document.head.querySelector(`script[src="${claritySrc}"]`)) {
        appendScript(claritySrc);
      }
    }
    const plausible =
      typeof tags.plausible === "string"
        ? { src: undefined, domain: tags.plausible }
        : tags.plausible;
    if (plausible) {
      appendScript(plausible.src || "https://plausible.io/js/script.js", {
        "data-domain": plausible.domain || siteConfig.domain,
      });
    }
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
  }, [preview]);

  return null;
}

/**
 * The visits half of the funnel: every page view posts name="page_view"
 * to /api/_site/events through the site's own trackEvent. Fires once per
 * page view — on mount for a full page load, and again whenever the App
 * Router's pathname changes for a client-side navigation. On a full page
 * load the App Router can remount the tree once as it settles, so a
 * module-level "last pathname reported" guard keeps one event per view:
 * the second mount of the same page is silent, while any real navigation
 * to a different route (there and back) reports again.
 */
let lastReportedPathname: string | null = null;

export function PageViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === lastReportedPathname) return;
    lastReportedPathname = pathname;
    trackEvent("page_view", { entrance: true, environment: "production" });
  }, [pathname]);
  return null;
}
