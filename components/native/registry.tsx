import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AccountPage from "./AccountPage";
import ContactPage from "./ContactPage";
import { LegalDocPage } from "./DocPage";
import PlatformsMailchimpPricingCalculatorPage from "./PlatformsMailchimpPricingCalculatorPage";
import PricingPage from "./PricingPage";
import UpdatesPage from "./UpdatesPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/account/": AccountPage,
  "/contact/": ContactPage,
  "/cookies/": LegalDocPage,
  "/platforms/mailchimp-pricing-calculator/": PlatformsMailchimpPricingCalculatorPage,
  "/pricing/": PricingPage,
  "/privacy/": LegalDocPage,
  "/refund-policy/": LegalDocPage,
  "/refund/": LegalDocPage,
  "/terms/": LegalDocPage,
  "/updates/": UpdatesPage,
};

