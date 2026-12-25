"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "../../lib/site-config";
import { trackEvent } from "../../lib/analytics";

type AnalyticsTags = NonNullable<typeof siteConfig.analyticsTags>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

function scriptWithSrc(src: string): HTMLScriptElement | null {
  return document.head.querySelector(`script[src="${src}"]`);
}

/**
 * Appends one tag script to <head>, but never the same address twice:
 * a script with this exact src that is already in the head (the static
 * HTML's own Clarity tag, or an earlier mount's append) is left alone.
 */
function appendScript(src: string, attrs: Record<string, string> = {}) {
  if (scriptWithSrc(src)) return;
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
 * as site code must (no raw-HTML injection). Each vendor's bootstrap
 * (dataLayer / gtag / clarity queue) is ordinary code in this effect,
 * never a script-text element, so the enforced CSP never has to allow
 * inline measurement code.
 */
let tagsApplied = false;

export function AnalyticsHead({ preview }: { preview: boolean }) {
  useEffect(() => {
    if (preview) return;
    // The App Router can remount the tree once as it settles: like
    // PageViewBeacon below, a module-level guard keeps one application of
    // the tags, and appendScript's src check keeps every tag single.
    if (tagsApplied) return;
    tagsApplied = true;
    const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
    if (!tags) return;

    // GA4: the standard gtag bootstrap, then the loader.
    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript(
        `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`,
      );
    }

    // Google Tag Manager: the standard gtm.js dataLayer event, then the loader.
    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(
        `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`,
      );
    }

    // Microsoft Clarity: initialize the argument queue before the tag
    // loads, once — when the tag already came in (the static HTML carries
    // it) it has installed its own clarity and the queue stays untouched.
    if (tags.clarity) {
      if (!window.clarity) {
        // Initialize the argument queue once: every call before the real
        // tag loads queues into clarity.q, and the tag's own bootstrap
        // drains it. The tag from the static HTML head installs its own
        // clarity, so this never overwrites it.
        const clarityQ: unknown[][] = [];
        window.clarity = Object.assign((...args: unknown[]) => {
          clarityQ.push(args);
        }, { q: clarityQ });
      }
      appendScript(
        `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`,
      );
    }

    // Plausible: src and data-domain both read from the config. An address
    // that is not parseable https is skipped, never guessed.
    const plausible =
      typeof tags.plausible === "string"
        ? { src: undefined, domain: tags.plausible }
        : tags.plausible;
    if (plausible) {
      const domain = plausible.domain || siteConfig.domain;
      if (plausible.src) {
        try {
          if (new URL(plausible.src).protocol === "https:") {
            appendScript(plausible.src, { "data-domain": domain });
          }
        } catch {
          // A malformed config address loads nothing.
        }
      }
    }

    // Cloudflare Web Analytics: the beacon with the owner's token.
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
