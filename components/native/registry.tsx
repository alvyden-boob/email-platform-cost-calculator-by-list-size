import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage.tsx";
import ContactPage from "./ContactPage.tsx";
import PricingPage from "./PricingPage.tsx";
import PrivacyPage from "./PrivacyPage.tsx";
import CookiesPage from "./CookiesPage.tsx";
import RefundPolicyPage from "./RefundPolicyPage.tsx";
import RefundPage from "./RefundPage.tsx";
import TermsPage from "./TermsPage.tsx";
import UpdatesPage from "./UpdatesPage.tsx";
import MailchimpPricingCalculatorPage from "./MailchimpPricingCalculatorPage.tsx";
import EmailCostGuidePage from "./EmailCostGuidePage.tsx";
import EmailCostComparisonPage from "./EmailCostComparisonPage.tsx";
import CheaperAlternativePage from "./CheaperAlternativePage.tsx";
import KlaviyoPricingPage from "./KlaviyoPricingPage.tsx";
import ActiveCampaignPricingPage from "./ActiveCampaignPricingPage.tsx";
import ConstantContactPricingPage from "./ConstantContactPricingPage.tsx";
import EmailMarketingBudgetPage from "./EmailMarketingBudgetPage.tsx";
import EmailMarketingPricingPlansPage from "./EmailMarketingPricingPlansPage.tsx";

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
  // /cookies/ is the cookie policy /privacy/ promises; both legal pages render
  // the same LegalDoc. /refund/ renders its own frozen document
  // (content/refund.json) so its #refund and #non-affiliation anchors exist.
  "/refund/": RefundPage,
  "/cookies/": CookiesPage,
  "/terms/": TermsPage,
  "/updates/": UpdatesPage,
  "/platforms/mailchimp-pricing-calculator/": MailchimpPricingCalculatorPage,
  "/how-much-does-email-marketing-cost/": EmailCostGuidePage,
  "/email-marketing-cost-comparison/": EmailCostComparisonPage,
  "/cheaper-alternative-to-mailchimp/": CheaperAlternativePage,
  "/klaviyo-pricing/": KlaviyoPricingPage,
  "/activecampaign-pricing/": ActiveCampaignPricingPage,
  "/constant-contact-pricing/": ConstantContactPricingPage,
  "/email-marketing-budget/": EmailMarketingBudgetPage,
  "/email-marketing-pricing-plans/": EmailMarketingPricingPlansPage,
};

