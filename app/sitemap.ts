import type { MetadataRoute } from "next";
import { absoluteSiteUrl, localePublicPath, normalizeRoutePath, siteConfig } from "../lib/site-config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const primary: MetadataRoute.Sitemap = siteConfig.routes.filter((route) => route.index !== false).map((route) => ({
    url: absoluteSiteUrl(route.path === "/" ? "/" : route.path),
    // The page's own last content change (written when its words are), never the build time.
    ...(route.lastModified ? { lastModified: route.lastModified } : {}),
    changeFrequency: route.path === "/" ? "weekly" : "monthly",
    priority: route.path === "/" ? 1 : 0.7,
  }));
  // Locale pages ship in the same sitemap under their public /{code}/ paths;
  // a site without locales contributes nothing here.
  const locales: MetadataRoute.Sitemap = (siteConfig.locales ?? []).flatMap((locale) =>
    locale.routes.filter((route) => route.index !== false).map((route) => ({
      url: absoluteSiteUrl(localePublicPath(locale.code, route.path)),
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: normalizeRoutePath(route.path) === "/" ? "weekly" as const : "monthly" as const,
      priority: normalizeRoutePath(route.path) === "/" ? 0.8 : 0.6,
    })));
  // Guide pages registered by their own route component rather than
  // siteConfig.routes still belong in the sitemap. /mailchimp-pricing/ is the
  // Mailchimp pricing guide written with the 2 Jan 2027 growth turn; the
  // filter skips any URL the config already lists, so none prints twice.
  // The guide entries get their own annotated constant: an inline literal
  // chained straight into .filter() is inferred before the annotation can
  // narrow it, so "monthly" widens to string and the assignment fails to
  // type-check (TS2322, the build this fixes).
  const standaloneGuideEntries: MetadataRoute.Sitemap = [
    {
      url: absoluteSiteUrl("/mailchimp-pricing/"),
      lastModified: "2027-01-02",
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
  const standaloneGuides: MetadataRoute.Sitemap = standaloneGuideEntries.filter(
    (guide) => !primary.some((entry) => entry.url === guide.url),
  );
  return [...primary, ...standaloneGuides, ...locales];
}
