// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "Skip to content",
  navLabel: "Main navigation",
  headerCta: "Price your list",
  menuOpenLabel: "Menu",
  menuCloseLabel: "Close",
  signIn: "Sign in",
  signInUnavailable:
    "Google sign-in is not connected yet. The calculator runs fine without an account.",
  // the calculator
  toolRegionLabel: "Email marketing cost calculator",
  resultRegionLabel: "Your cost receipt",
  receiptEmpty: "Your estimates print here.",
  receiptTitle: "Cost estimate",
  checkedLine: "Checked {date}",
  captureStamp: "checked {date}",
  contactsLabel: "Contacts on your list",
  contactsHint: "",
  sendsLabel: "Emails you send per month",
  sendsHint: "Leave blank if you are not sure",
  billingLabel: "Billing period",
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  calculate: "Price my list now",
  calculateWaiting: "Type both numbers to price your list",
  calculating: "Printing the receipt…",
  tryExample: "Try an example: {example}",
  exampleInputs: "12,500 contacts, 10,000 emails",
  reset: "Start over",
  colMonthly: "Monthly",
  colYearly: "Yearly",
  totalMonthly: "Total, monthly billing",
  totalYearly: "Total, yearly billing",
  freeStamp: "free tier",
  estimateStamp: "estimate",
  confirmStamp: "confirm at checkout",
  downloadCsv: "Download receipt (CSV)",
  paywallTitle: "Saving and exporting need a paid plan",
  paywallBody:
    "The receipt stays on screen either way. The paid plans add saved scenarios, exports you can hand on, and alerts when a platform's published price changes.",
  paywallCta: "See what's included",
  usageLine: "{used} of 10 free calculations used this month",
  usageOver:
    "That is past the 10 free calculations this month. The receipt still prints; a paid plan adds saving and exports.",
  validationContacts: "Enter your contact count to print the receipt.",
  validationContactsRange: "Enter a contact count between 1 and 2,000,000.",
  validationSends: "Monthly sends must be between 0 and 500,000.",
  runtimeError: "The receipt could not be printed. Check your numbers and try again.",
  toolNoteAria: "About this calculator",
  // capture table
  capturesSearchLabel: "Search the capture table",
  capturesSearchPlaceholder: "Mailchimp, yearly, 97…",
  capturesStatus: "{shown} of {total} captures shown",
  capturesEmpty: "No capture matches that search.",
  // media
  mediaAlt: "A business owner at a desk comparing five platforms' pricing pages on paper.",
  mediaCaption: "The desk where each vendor's pricing page was checked and dated on 3 and 9 December 2026.",
  // contact form
  contactNameLabel: "Your name",
  contactNamePlaceholder: "Alex Rivera",
  contactEmailLabel: "Your email",
  contactEmailPlaceholder: "you@company.com",
  contactMessageLabel: "What do you need?",
  contactMessagePlaceholder: "Tell us what you were doing and what you expected.",
  contactSubmit: "Send a message",
  contactSending: "Sending…",
  contactOk: "Message stored. We read everything and reply within two business days.",
  contactInvalid: "Check the highlighted fields and try again.",
  contactError: "That did not go through. Check your connection and try again.",
  // pricing page + section words the site's own code writes
  capturedLine: "Captured {date} from each vendor's own pricing page",
  tableCheckedLine: "Table checked {date}",
  faqTitle: "Questions people ask this calculator",
  comparisonFaqTitle: "Questions about this comparison",
  closingTitle: "Run the numbers on your own list",
  contactFormTitle: "Send us a message",
  mostPopularBadge: "Most popular",
  buyPlan: "Start {plan}",
  freePlanCta: "Use the calculator — free",
  buyPlanner: "Buy Planner",
  buyPlannerAnnual: "Buy Planner Annual",
  buyPro: "Buy Pro",
  buyProAnnual: "Buy Pro Annual",
  planNotOpenYet: "Checkout isn't open yet — paid plans can't be bought today. The calculator stays free, no account needed.",
  pricingMediaAlt:
    "Two people at a white table reviewing a printed budget report with charts, beside a tablet showing a budget breakdown.",
  pricingMediaCaption:
    "Planning a budget at a quiet table: the calculator itself stays free; the plans below add saved scenarios, exports and alerts.",
  faqMediaAlt:
    "A man in a tan jacket writes planning notes in a notebook beside an open laptop at a café table.",
  faqMediaCaption: "Choosing a plan is a notebook job; the calculator does the arithmetic.",
  // saved scenarios (Planner keeps 20, Pro keeps 100 — pricing contract)
  saveScenario: "Save this scenario",
  saveAction: "Save",
  scenarioNameLabel: "Name this scenario",
  scenarioNamePlaceholder: "e.g. Q1 welcome series",
  scenarioSaved: "Saved. {used} of {limit} scenario slots used.",
  scenarioDeleted: "Deleted.",
  scenarioNeedsName: "Give the scenario a name first.",
  saveError: "Saving didn't go through. Check your connection and try again.",
  scenariosTitle: "Saved scenarios",
  scenariosGateBody: "Saved scenarios stay in this browser — free, with no account.",
  scenariosListLabel: "Your saved scenarios",
  scenariosEmpty: "No named scenarios yet. Print a receipt above, then save it with a name.",
  scenarioQuotaLine: "{used} of {limit} saved",
  scenarioUntitled: "Untitled scenario",
  scenarioLoad: "Load",
  scenarioDelete: "Delete",
  scenarioExportCsv: "CSV",
  authRequiredNote: "Saving needs an account, and accounts aren't open yet — your receipt stays on this device.",
  exportAuthNote: "Exports need a paid plan, and accounts aren't open yet — your comparison stays on this device.",
  exportUpgrade: "CSV and print exports are free — use the export buttons on your result.",
  usageOverUpgrade: "There is no usage limit: the calculator runs free, on your device.",
  noPlanNote: "Your account has no paid plan yet — the plans page lists what saving and exporting include.",
  quotaReachedNote: "This plan keeps {limit} scenarios; upgrading raises the cap.",
  // side-by-side 12-month projection (Planner and Pro)
  projectionTitle: "Side-by-side 12-month projection",
  projectionIncluded: "From the same captured rates as your receipt",
  projectionGate: "The 12-month, five-platform view is included free with every result.",
  projectionGateCta: "See what's included",
  projectionMonth: "Month",
  projectionCharge: "charge",
  projectionRunning: "running total",
  projectionNote:
    "Month to month at each platform's captured monthly rate; where a platform sells an annual plan, its captured yearly price is charged up front in month 1 — all figures from the same dated captures as your receipt.",
  // exports (Planner: 30 a month, Pro: 200 — pricing contract)
  exportCsv: "Export CSV",
  exportPdf: "PDF report",
  exportAllCsv: "Export all as CSV",
  exportReadyCsv: "CSV downloaded. {used} of {limit} exports used this month.",
  exportReadyPdf: "PDF downloaded. {used} of {limit} exports used this month.",
  exportProOnly: "Both exports are free: the CSV file and the branded PDF report.",
  exportQuotaReached: "You've used this plan's {limit} exports this month. They reset on the 1st.",
  exportError: "The export didn't download. Check your connection and try again.",
  smsAddOn: "Include SMS in the estimate",
  smsAddOnHint: "Where a vendor publishes SMS rates, the receipt says which.",
  methodLabel: "Method",
  noticesLabel: "Notices",
  // keys the calculator, capture table and saved-comparison components use
    affiliateNote: "Some platforms pay this site a commission when you sign up through its links. It never changes your price or these numbers; every figure links to the vendor's own pricing page.",
    cheapest: "Cheapest",
    checkedOn: "checked {date}",
    contactTopicBilling: "A billing or refund question",
    contactTopicCorrection: "A correction to a price or figure",
    contactTopicGeneral: "A general question",
    contactTopicLabel: "What is this about",
    contactsPlaceholder: "e.g. 5,000",
    cpcEmpty: "Type a contact count to see what each platform charges for one contact at this size.",
    cpcNote: "Monthly plan cost divided by your contact count, at rates captured {date}.",
    cpcPerContactHead: "Per contact / month",
    cpcPlanHead: "Plan",
    cpcTitle: "Cost per contact at this size",
    cpcTotalHead: "Total / month",
    cpcVendorHead: "Platform",
    currencyNote: "Currency is US dollars. Where a platform sells annual billing, the receipt shows its yearly figure charged up front, the way the vendor takes it.",
    deleteAction: "Delete",
    deleted: "Saved comparison removed.",
    importFailed: "That file didn't match an export from this site — nothing was imported.",
    importSaves: "Import saved (.csv)",
    imported: "Imported {count} saved comparison(s).",
    loadAction: "Load",
    moreOptionsLabel: "More options",
    perContact: "{rate} per contact",
    priceButton: "Price my list now",
    priceButtonWaiting: "Type both numbers to price your list",
    pricingPageLink: "pricing page",
    printReceipt: "Print / save PDF",
    receiptTitleFocused: "Your Mailchimp estimate, with the alternatives beside it",
    runsInBrowser: "Free, in your browser. Nothing is sent anywhere.",
    saveButton: "Save",
    saveComparison: "Save this comparison",
    saveNameLabel: "Name it (optional)",
    saveNamePlaceholder: "e.g. December launch list",
    saved: "Saved in this browser.",
    savedComparisonsEmpty: "Nothing saved yet — save a comparison and it stays in this browser.",
    savedComparisonsTitle: "Saved comparisons on this device",
    savedCountLine: "{count} saved in this browser.",
    savedMeta: "{contacts} contacts · {sends} emails · saved {date}",
    savedTableCaption: "Saved comparisons in this browser, with the date each was made",
    savesExported: "CSV downloaded.",
    savesLoadNote: "Loading puts the saved numbers back into the calculator and opens it.",
    savesPersistNote: "Saved here in this browser as you change them — export the CSV before you clear this site's data.",
    sendsPlaceholder: "e.g. 10,000",
    freeFitLine: "Your list fits {vendor} {plan} — $0 a month.",
    freeFitOthers: "— other free tiers fit too",
    switchSavingLine: "Switching from {from} to {to} saves about ${amount} a year.",
    vendorPricingCta: "See {vendor}'s official pricing page",
    affiliateDisclosure:
      "We may earn a commission when you sign up through links on this site — it never changes your price and never changes the numbers here.",
    spreadLine: "The spread between the cheapest and the dearest line: {spread} a month.",
    startOver: "Start over",
    toolLabel: "Email platform cost calculator",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
