import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage.tsx";
import ContactPage from "./ContactPage.tsx";
import PricingPage from "./PricingPage.tsx";
import PrivacyPage from "./PrivacyPage.tsx";
import CookiesPage from "./CookiesPage.tsx";
import RefundPolicyPage from "./RefundPolicyPage.tsx";
import TermsPage from "./TermsPage.tsx";
import UpdatesPage from "./UpdatesPage.tsx";
import MailchimpPricingCalculatorPage from "./MailchimpPricingCalculatorPage.tsx";
import EmailCostGuidePage from "./EmailCostGuidePage.tsx";
import EmailCostComparisonPage from "./EmailCostComparisonPage.tsx";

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
  "/contact/": ContactPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  // /refund/ is the required legal alias of /refund-policy/ (free-first site:
  // one document, same content, canonical stays /refund-policy/); /cookies/ is
  // the cookie policy /privacy/ promises. Both render the same LegalDoc.
  "/refund/": RefundPolicyPage,
  "/cookies/": CookiesPage,
  "/terms/": TermsPage,
  "/updates/": UpdatesPage,
  "/platforms/mailchimp-pricing-calculator/": MailchimpPricingCalculatorPage,
  "/how-much-does-email-marketing-cost/": EmailCostGuidePage,
  "/email-marketing-cost-comparison/": EmailCostComparisonPage,
};

