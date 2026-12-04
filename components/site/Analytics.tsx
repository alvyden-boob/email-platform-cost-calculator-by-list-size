"use client";

import { useEffect } from "react";
import { siteConfig } from "../../lib/site-config";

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
      appendScript(
        `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`
      );
    }
    if (tags.plausible) {
      appendScript("https://plausible.io/js/script.js", {
        "data-domain": siteConfig.domain,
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
