import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import CookiesPage from "./CookiesPage";
import RefundPolicyPage from "./RefundPolicyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";
import UpdatesPage from "./UpdatesPage";
import MailchimpPricingCalculatorPage from "./MailchimpPricingCalculatorPage";
import EmailCostGuidePage from "./EmailCostGuidePage";
import EmailCostComparisonPage from "./EmailCostComparisonPage";
import CheaperAlternativePage from "./CheaperAlternativePage";
import KlaviyoPricingPage from "./KlaviyoPricingPage";
import ActiveCampaignPricingPage from "./ActiveCampaignPricingPage";
import ConstantContactPricingPage from "./ConstantContactPricingPage";
import EmailMarketingBudgetPage from "./EmailMarketingBudgetPage";
import EmailMarketingPricingPlansPage from "./EmailMarketingPricingPlansPage";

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

