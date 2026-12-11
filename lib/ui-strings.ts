// Every word the site's own code writes for a visitor: tool labels, states,
// errors, the chrome's words. Pages pass uiStringsFor(config.language) into
// client components as props; a client component never reads site config.

const primary = {
  // Chrome
  skipToContent: "Skip to content",
  navLabel: "Primary",
  brandShort: "Cost calculator",
  menuLabel: "Menu",
  runTheNumbers: "Run the numbers",
  footerMadeWith: "Made with ShipSite",

  // Calculator
  toolLabel: "Email platform cost calculator",
  contactsLabel: "Contacts on your list",
  contactsHint: "The number your platform reports — the subscribers it bills you for.",
  contactsPlaceholder: "e.g. 5,000",
  sendsLabel: "Emails you send per month",
  sendsHint: "The volume some plans cap, not the bill.",
  sendsPlaceholder: "e.g. 10,000",
  priceButton: "Price my list now",
  priceButtonWaiting: "Type both numbers to price your list",
  runsInBrowser: "Free, in your browser. Nothing is sent anywhere.",
  moreOptionsLabel: "More options",
  smsAddOn: "Add SMS lines where the vendor sells them",
  smsAddOnHint: "Text messaging is priced separately from email; tick the box to see those lines too.",
  currencyNote: "Currency is US dollars. Where a platform sells annual billing, the receipt shows its yearly figure charged up front, the way the vendor takes it.",
  receiptTitle: "Your monthly bill, cheapest first",
  receiptTitleFocused: "Your Mailchimp estimate, with the alternatives beside it",
  perContact: "{rate} per contact",
  checkedOn: "checked {date}",
  pricingPageLink: "pricing page",
  freeStamp: "Free at this size",
  confirmStamp: "Confirm at checkout",
  estimateStamp: "Estimate",
  cheapest: "Cheapest",
  spreadLine: "The spread between the cheapest and the dearest line: {spread} a month.",
  affiliateNote: "Some platforms pay this site a commission when you sign up through its links. It never changes your price or these numbers; every figure links to the vendor's own pricing page.",
  validationContacts: "Enter a contact count between 1 and 1,000,000.",
  validationSends: "Enter a monthly send volume between 1 and 5,000,000.",
  runtimeError: "The calculation failed. Check the numbers and try again.",
  calculating: "Pricing your list…",
  tryExample: "Try an example: {example}",
  exampleInputs: "12,500 contacts, 10,000 emails",
  startOver: "Start over",
  downloadCsv: "Download CSV",
  printReceipt: "Print / save PDF",
  saveComparison: "Save this comparison",
  saveNameLabel: "Name it (optional)",
  saveNamePlaceholder: "e.g. December launch list",
  saveButton: "Save",
  saved: "Saved in this browser.",
  deleted: "Saved comparison removed.",
  loadAction: "Load",
  deleteAction: "Delete",
  savedComparisonsTitle: "Saved comparisons on this device",
  savedComparisonsEmpty: "Nothing saved yet — save a comparison and it stays in this browser.",
  savedMeta: "{contacts} contacts · {sends} emails · saved {date}",
  exportAllCsv: "Export all saved (.csv)",
  importSaves: "Import saved (.csv)",
  importFailed: "That file didn't match an export from this site — nothing was imported.",
  imported: "Imported {count} saved comparison(s).",
  projectionTitle: "12 months at today's rates",
  projectionNote: "The same captured rates laid out month by month. A platform selling annual billing charges the year up front in month 1.",
  projectionMonth: "Month",
  projectionRunning: "Spent so far",

  // Contact form
  contactFormTitle: "Write to us",
  contactNameLabel: "Your name",
  contactNamePlaceholder: "Optional",
  contactEmailLabel: "Your email for a reply",
  contactEmailPlaceholder: "you@example.com",
  contactTopicLabel: "What is this about",
  contactTopicGeneral: "A general question",
  contactTopicCorrection: "A correction to a price or figure",
  contactTopicBilling: "A billing or refund question",
  contactMessageLabel: "Your message",
  contactMessagePlaceholder: "What happened? If a figure looks wrong, name the platform and the number you saw.",
  contactSubmit: "Send the message",
  contactSending: "Sending…",
  contactOk: "Thanks — your message is stored and we'll reply by email.",
  contactError: "That didn't go through. Try again, or write to hello@emailmarketingcostcalculator.com.",
  contactInvalid: "Add your email and a short message first.",

  // Shared page words
  checkedLine: "Checked {date}",
  faqTitle: "Questions people ask about the numbers",
  backToCalculator: "Back to the calculator",
  priceMyList: "Price my list now",

  // Saved-comparisons page + cost-per-contact panel
  savedCountLine: "{count} saved in this browser.",
  savedTableCaption: "Saved comparisons in this browser, with the date each was made",
  savesPersistNote: "Saved here in this browser as you change them — export the CSV before you clear this site's data.",
  savesLoadNote: "Loading puts the saved numbers back into the calculator and opens it.",
  savesExported: "CSV downloaded.",
  cpcTitle: "Cost per contact at this size",
  cpcEmpty: "Type a contact count to see what each platform charges for one contact at this size.",
  cpcVendorHead: "Platform",
  cpcPlanHead: "Plan",
  cpcPerContactHead: "Per contact / month",
  cpcTotalHead: "Total / month",
  cpcNote: "Monthly plan cost divided by your contact count, at rates captured {date}.",
};

export type UiStrings = typeof primary;

const overrides: Record<string, Partial<UiStrings>> = {};

export function uiStringsFor(language: string): UiStrings {
  return { ...primary, ...(overrides[language] ?? {}) };
}
