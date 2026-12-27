// The site's visual recipe: the "dated receipt ledger" system. Deep petrol
// ground, warm-paper receipt cards, amber check marks; Bricolage Grotesque for
// display, Public Sans for text. PageRenderer links this string (or its built
// stylesheet) into every page's head. Rules that fetch, execute or cover the
// page are not allowed in here: tokens, type, layout and components only.

export const recipeStyles: string = `
:root {
  --bg: #0e2229;
  --bg-deep: #0a1a20;
  --surface: #14333c;
  --surface-2: #1a3d47;
  --line: #24454f;
  --text: #eef5f3;
  --muted: #9db8bd;
  --paper: #f4f1e8;
  --paper-soft: #fbf9f1;
  --ink: #122a31;
  --ink-muted: #5a6d70;
  --paper-line: #d9d2c2;
  --danger: #b3261e;
  --paper-line-strong: #8a7c5f;
  --accent: #f5b31c;
  --accent-hover: #ffce4a;
  --accent-deep: #d99e12;
  --accent-ink: #231802;
  --amber-dark-bg: #33270e;
  --amber-dark-text: #f7dd8f;
  --teal: #7fc9bb;
  --teal-deep: #0d2a26;
  --bad: #ff9d8f;
  --bad-bg: #3a201c;
  --bad-text: #ffc9bf;
  --field-line: #6f95a0;
  --radius-card: 14px;
  --radius-control: 8px;
  --container: 1200px;
  --font-display: "Bricolage Grotesque", "Public Sans", system-ui, sans-serif;
  --font-text: "Public Sans", system-ui, sans-serif;
  --fs-display: clamp(2.3rem, 4.6vw, 3.3rem);
  --fs-title: clamp(1.55rem, 2.8vw, 2rem);
  --fs-heading: 1.3rem;
  --fs-lead: 1.15rem;
  --fs-label: 0.95rem;
  --fs-small: 0.875rem;
  --space-section: clamp(48px, 6vw, 80px);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-text);
  font-size: 17px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
img { max-width: 100%; display: block; }
/* The billing toggle hides a card with the hidden attribute; without this the
   card's own display:flex would override the UA rule and both card sets would
   print at once. */
[hidden] { display: none !important; }
h1, h2, h3 { font-family: var(--font-display); line-height: 1.12; text-wrap: balance; margin: 0 0 0.6em; }
h1 { font-size: var(--fs-display); font-weight: 700; }
h2 { font-size: var(--fs-title); font-weight: 700; }
h3 { font-size: var(--fs-heading); font-weight: 600; }
p, li, figcaption { text-wrap: pretty; }
p { margin: 0 0 1em; }
a { color: var(--teal); text-decoration: underline; text-underline-offset: 3px; }
a:hover { color: #a5ded2; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
::selection { background: var(--accent); color: var(--accent-ink); }
.visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

.skip-link {
  position: absolute; top: -48px; left: 16px; z-index: 60;
  background: var(--accent); color: var(--accent-ink);
  padding: 10px 18px; border-radius: 8px; font-weight: 700; text-decoration: none;
}
.skip-link:focus { top: 12px; }

.container { max-width: var(--container); margin-inline: auto; padding-inline: clamp(16px, 4vw, 32px); }
.section { padding-block: var(--space-section); }
/* One vertical rhythm: every same-level section opens with the same room, so
   no seam sits 2x off another. The variant names now carry only their band
   and background work. */
.section--flush-top { padding-top: var(--space-section); }
.section--tight { padding-block: var(--space-section); }
.pricing-hero { padding-bottom: var(--space-section); }
/* The free-vs-paid band paints edge to edge of the screen; its own padding
   puts the text back on the container's content edge, so the painted box is
   padded and the text still shares the page's one content edge. */
.section--band {
  background: var(--bg-deep);
  margin-inline: calc(50% - 50vw);
  padding-inline: calc(50vw - 50%);
}

.prose { max-width: 74ch; }
.prose--center { margin-inline: auto; }
.lead { font-size: var(--fs-lead); line-height: 1.55; color: var(--muted); }
.small { font-size: 0.875rem; }
.home-hero-hint { font-size: 0.85rem; margin: 0; line-height: 1.3; }
.home-head { display: flex; flex-direction: column; gap: 4px; }
@media (min-width: 1024px) { .home-head { grid-column: 1; grid-row: 1; } }
.muted { color: var(--muted); }

.grid { display: grid; gap: clamp(24px, 4vw, 40px); }
.grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.grid--8-4 { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
.grid--tool { grid-template-columns: minmax(0, 1fr) minmax(0, 520px); gap: clamp(28px, 4vw, 48px); align-items: start; }
@media (max-width: 980px) {
  .grid--2, .grid--3, .grid--8-4, .grid--tool { grid-template-columns: minmax(0, 1fr); }
}

/* ---------- chrome ---------- */
.site-header { background: var(--bg-deep); }
.site-header__inner { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding-block: 14px; }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--text); text-decoration: none; font-family: var(--font-display); font-weight: 700; font-size: 1.02rem; }
.brand img { width: 30px; height: 30px; }
.main-nav { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.nav-link {
  color: var(--text); text-decoration: none; font-size: 0.95rem; font-weight: 600;
  padding: 10px 14px; border-radius: 8px;
}
.nav-link:hover { color: var(--accent); background: rgba(245, 179, 28, 0.08); }
.nav-link[aria-current="page"] { color: var(--accent); text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
/* Desktop: the nav sits grouped on the far side of the bar; a phone keeps it
   right after the brand on its own wrapped line. */
@media (min-width: 701px) { .site-header__inner .main-nav { margin-left: auto; } }
/* A phone keeps the header to one short row: the links share the brand's line
   and scroll sideways instead of stacking rows under it. */
@media (max-width: 700px) {
  .site-header__inner { flex-wrap: nowrap; gap: 8px; padding-block: 8px; }
  /* The brand keeps its full name on one line; the nav takes what is left
     and scrolls sideways, so the bar stays one short row. */
  .site-header__inner .brand { flex: 0 0 auto; font-size: 0.95rem; }
  .site-header__inner .main-nav { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; overflow-x: auto; margin-left: auto; }
  .nav-link { padding: 8px 10px; font-size: 0.9rem; white-space: nowrap; }
}
/* On very narrow screens the brand's full name leaves no usable width beside
   itself: the nav takes a full row of its own under the brand and scrolls
   sideways there, so a complete link is always visible. */
@media (max-width: 480px) {
  .site-header__inner { flex-wrap: wrap; }
  .site-header__inner .main-nav { flex: 1 1 100%; margin-left: 0; }
}

.site-footer { background: var(--bg-deep); padding-block: clamp(40px, 6vw, 64px) 28px; }
.footer-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) repeat(2, minmax(0, 1fr)); gap: clamp(24px, 4vw, 48px); }
@media (max-width: 760px) { .footer-grid { grid-template-columns: minmax(0, 1fr); } }
.footer-title { font-size: 0.92rem; font-weight: 700; color: var(--text); margin: 0 0 12px; }
.footer-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.footer-list a { color: var(--muted); text-decoration: underline; text-underline-offset: 3px; }
.footer-list a:hover { color: var(--text); }
/* A footer link is an inline block with room to tap: 24px is the floor. */
.footer-link { display: inline-block; padding: 3px 0; }
.footer-note { color: var(--muted); font-size: 0.875rem; max-width: 46ch; }
.footer-smallprint { display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; color: var(--muted); font-size: 0.85rem; margin-top: 32px; padding-top: 20px; }
.footer-smallprint a { color: var(--muted); }

/* ---------- buttons and links ---------- */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 11px 22px; border-radius: var(--radius-control);
  font-family: var(--font-text); font-size: 1rem; font-weight: 700; line-height: 1.2;
  border: 1px solid transparent; cursor: pointer; text-decoration: none;
  transition: background-color 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
}
.btn--primary { background: var(--accent); color: var(--accent-ink); }
.btn--primary:hover { background: var(--accent-hover); transform: translateY(-1px); }
.btn--primary:active { background: var(--accent-deep); transform: none; }
.btn--primary[aria-disabled="true"] { background: var(--accent); opacity: 0.55; cursor: not-allowed; transform: none; }
.btn--secondary { background: var(--surface-2); color: var(--text); border-color: var(--line); }
.btn--secondary:hover { background: #23474f; border-color: var(--field-line); }
.btn--secondary:active { background: #1d3f47; }
.btn--outline { background: transparent; color: var(--accent); border-color: var(--accent); }
.btn--outline:hover { background: var(--amber-dark-bg); }
.btn--outline:active { background: #43330f; }
.btn--paper { background: var(--ink); color: var(--paper); }
.btn--paper:hover { background: #1d4450; transform: translateY(-1px); }
.btn--paper:active { background: #163a44; }
.quiet-link {
  display: inline-flex; align-items: center; min-height: 24px;
  color: var(--teal); background: none; border: none; padding: 4px 2px;
  font: inherit; font-size: 0.95rem; cursor: pointer;
  text-decoration: underline; text-underline-offset: 3px;
}
.quiet-link:hover { color: #a5ded2; }

/* ---------- fields ---------- */
.field { display: block; margin-bottom: 18px; }
/* The billing period fieldset carries no box of its own - the pill group
   inside it is the control. Its legend reads like any field label. */
.field.seg { border: 0; padding: 0; margin-inline: 0; }
.field.seg legend { padding: 0; margin-bottom: 10px; font-size: var(--fs-label); font-weight: 600; color: var(--text); }
.field-label { display: block; font-size: 0.95rem; font-weight: 700; margin-bottom: 7px; color: var(--text); }
.field-hint { display: block; font-size: 0.85rem; color: var(--muted); margin-top: 6px; }
.input, select.select-input, textarea.input {
  width: 100%; min-height: 44px; padding: 10px 14px;
  background: #0b1c22; color: var(--text);
  border: 1px solid var(--field-line); border-radius: var(--radius-control);
  font-family: var(--font-text); font-size: 1rem;
}
.input:hover { border-color: #8fb3bd; }
textarea.input { min-height: 132px; resize: vertical; }
.paper .field-label { color: var(--ink); }
.paper .field-hint { color: var(--ink-muted); }
.paper .input, .paper select.select-input, .paper textarea.input {
  background: var(--paper-soft); color: var(--ink); border-color: var(--paper-line-strong);
}
.paper .input:hover { border-color: #6f6045; }
.select-wrap { position: relative; }
.select-wrap::after {
  content: ""; position: absolute; right: 15px; top: 50%;
  width: 9px; height: 9px; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor;
  transform: translateY(-70%) rotate(-45deg); pointer-events: none; color: var(--muted);
}
.paper .select-wrap::after { color: var(--ink-muted); }
.select-input { appearance: none; padding-right: 40px; }
.check-row { display: flex; gap: 10px; align-items: flex-start; }
input[type="checkbox"], input[type="radio"] { accent-color: var(--accent); width: 18px; height: 18px; margin: 3px 0 0; }
.seg { display: block; background: none; border: 0; padding: 0; }
.seg__options { display: inline-flex; flex-wrap: wrap; background: #0b1c22; border: 1px solid var(--field-line); border-radius: 10px; padding: 4px; gap: 4px; }
.seg label { position: relative; }
.seg input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.seg span {
  display: inline-flex; align-items: center; justify-content: center; min-height: 38px;
  padding: 6px 18px; border-radius: 7px; font-weight: 700; font-size: 0.95rem; color: var(--muted); cursor: pointer;
}
.seg input:checked + span {
  background: var(--amber-dark-bg); color: var(--amber-dark-text);
}
.seg input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
.field-error { color: var(--bad); font-size: 0.9rem; margin-top: 7px; }
.paper .field-error { color: #8f3d31; }

/* The direct answer stacks: the short "Why two read dates" panel leads above
   the long dated list, so no column sits empty beside a taller one. */
.direct-answer-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(20px, 3vw, 28px);
}

/* ---------- panels, cards, notices ---------- */
.panel { background: var(--surface); border-radius: var(--radius-card); padding: clamp(20px, 3vw, 28px); }
.panel-title { font-size: var(--fs-title); margin-bottom: 14px; }
.notice { background: #1d3a43; border-radius: 10px; padding: 14px 18px; font-size: 0.95rem; }
.notice--warn { background: var(--amber-dark-bg); color: var(--amber-dark-text); }
.notice--bad { background: var(--bad-bg); color: var(--bad-text); }
.card { background: var(--surface); border-radius: var(--radius-card); padding: clamp(20px, 3vw, 28px); }
.paper { background: var(--paper); color: var(--ink); border-radius: var(--radius-card); }
.paper a:not(.btn) { color: #0b5a4e; }
.paper a:not(.btn):hover { color: #07443b; }

/* ---------- the receipt (signature object) ---------- */
.receipt { position: relative; padding: 26px 24px 24px; }
.receipt::before, .receipt::after {
  content: ""; position: absolute; top: 34px; width: 16px; height: 16px;
  border-radius: 50%; background: var(--bg);
}
.receipt::before { left: -8px; }
.receipt::after { right: -8px; }
.receipt-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-bottom: 12px; margin-bottom: 14px; border-bottom: 2px dashed var(--paper-line); }
.receipt-brand { font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; margin: 0; }
.receipt-checked { font-size: 0.8rem; color: var(--ink-muted); white-space: nowrap; }
.receipt-row { display: flex; align-items: baseline; gap: 10px; padding: 9px 0; animation: receipt-in 0.25s ease-out backwards; animation-delay: calc(var(--i, 0) * 90ms); }
.receipt-vendor { font-weight: 700; min-width: 0; }
.receipt-plan { display: block; font-size: 0.85rem; font-weight: 400; color: var(--ink-muted); margin-top: 2px; }
.receipt-leader { flex: 1; border-bottom: 2px dotted var(--paper-line); transform: translateY(-4px); min-width: 16px; }
.receipt-figures { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.receipt-figures strong { font-size: 1.05rem; }
.receipt-figures .figures-alt { display: block; font-size: 0.85rem; color: var(--ink-muted); }
.stamp {
  display: inline-block; background: var(--accent); color: var(--accent-ink);
  font-size: 0.72rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; white-space: nowrap;
}
.stamp--outline { background: transparent; border: 1px solid var(--accent); color: var(--accent); }
.stamp--soon { background: var(--amber-dark-bg); color: var(--amber-dark-text); border: 1px solid var(--paper-line-strong); }
.receipt-total { display: flex; align-items: baseline; gap: 10px; margin-top: 10px; padding-top: 14px; border-top: 2px dashed var(--paper-line); }
.receipt-total-label { font-weight: 700; }
.receipt-total-amount { margin-left: auto; font-family: var(--font-display); font-size: 2rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.receipt-foot { margin-top: 14px; padding-top: 12px; border-top: 2px dashed var(--paper-line); }
.receipt-foot ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 0.8rem; color: var(--ink-muted); }
.receipt-actions { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; margin-top: 14px; }
@keyframes receipt-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

/* ---------- steps ---------- */
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 18px; counter-reset: step; }
.steps li { display: flex; gap: 14px; align-items: baseline; }
.step-num { font-family: var(--font-display); font-weight: 700; color: var(--accent); flex: 0 0 auto; }
.steps li strong { color: var(--text); }
.steps li p { margin: 0; color: var(--muted); font-size: 0.97rem; }

/* ---------- capture stubs and table ---------- */
.capture-stub { padding: clamp(18px, 2.5vw, 24px); }
.capture-stub h3 { margin-bottom: 8px; }
.capture-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 10px; }
.capture-stub p { font-size: 0.95rem; color: var(--ink); margin-bottom: 8px; }
.capture-source { font-size: 0.85rem; }
.table-scroll { overflow-x: auto; }
.data-table { width: 100%; min-width: 44rem; border-collapse: collapse; font-size: 0.95rem; }
.data-table caption { text-align: left; color: var(--muted); font-size: 0.9rem; padding-bottom: 10px; }
.data-table th { text-align: left; font-family: var(--font-display); font-size: 0.9rem; padding: 10px 14px; }
.data-table td { padding: 10px 14px; font-variant-numeric: tabular-nums; }
.data-table th, .data-table td { border: 1px solid var(--line); }
.data-table tbody tr { background: var(--surface); }
.data-table tbody tr:nth-child(even) { background: #16383f; }
.data-table thead th { color: var(--muted); }
/* A column head keeps room for its words even on a phone; the table the
   min-width sits on already scrolls inside its own wrapper. The head term
   stays on one line so a two-word label like "Extra-charge line" never
   squeezes onto two lines in its 144px column. */
.data-table thead th { min-width: 9rem; white-space: nowrap; }
.data-table a { color: var(--teal); }
.paper .data-table tbody tr, .paper .data-table tbody tr:nth-child(even) { background: var(--paper-soft); }
.paper .data-table thead th { color: var(--ink-muted); }
.empty-rows { color: var(--muted); font-size: 0.95rem; padding: 12px 2px; }

/* ---------- pricing plans ---------- */
.plans { display: grid; gap: 20px; }
.plans__toggle { margin: 0; }
.plans__note { margin: 0; }
/* Tiers sit side by side from 900px; each card is one whole-height box. */
.plan-grid { display: grid; gap: clamp(18px, 2.5vw, 26px); align-items: stretch; }
@media (min-width: 900px) { .plan-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.plan-card { display: flex; flex-direction: column; gap: 12px; height: 100%; }
/* The featured card wears the paper receipt skin itself; the padding and
   radius the plain cards inherit from .card are written out here. */
.plan-card--featured { background: var(--paper); color: var(--ink); border-radius: var(--radius-card); padding: clamp(20px, 3vw, 28px); }
.plan-badge { align-self: flex-start; margin: 0; }
.plan-title { margin: 0; }
.plan-price { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin: 0; }
.price-figure { font-family: var(--font-display); font-size: clamp(2.2rem, 4vw, 2.9rem); font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.price-prefix, .price-suffix { color: var(--muted); font-size: 1rem; font-variant-numeric: tabular-nums; }
.price-strike { color: var(--muted); text-decoration: line-through; font-size: 1.05rem; font-variant-numeric: tabular-nums; }
/* The featured card is paper, where the darker ink-muted keeps its 4.5:1. */
.plan-card--featured .price-strike, .plan-card--featured .price-prefix, .plan-card--featured .price-suffix, .plan-card--featured .price-then, .plan-card--featured .price-billed, .plan-card--featured .plan-specs, .plan-card--featured .plan-tail { color: var(--ink-muted); }
.price-then { margin: 0; color: var(--muted); font-size: 0.95rem; }
.price-chip { margin: 0; }
.price-billed { margin: 0; color: var(--muted); font-size: 0.875rem; }
.plan-features { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; font-size: 0.95rem; }
.plan-features li { display: flex; gap: 10px; align-items: flex-start; }
.feature-check { flex: 0 0 auto; width: 16px; height: 16px; margin-top: 4px; background: var(--accent); clip-path: polygon(14% 44%, 0 60%, 40% 100%, 100% 22%, 86% 8%, 38% 72%); }
.plan-benefit { font-family: var(--font-display); font-size: 1.08rem; font-weight: 600; line-height: 1.35; margin: 0; }
.plan-specs { color: var(--muted); font-size: 0.8125rem; margin: 0; }
.plan-tail { margin: 0; color: var(--muted); font-size: 0.875rem; }

/* ---------- faq ---------- */
.faq { display: grid; gap: 12px; }
.faq details { background: var(--surface); border-radius: 10px; }
.faq summary {
  cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center;
  gap: 16px; padding: 16px 20px; font-weight: 700; font-family: var(--font-display); font-size: 1.02rem; min-height: 44px;
}
.faq summary::-webkit-details-marker { display: none; }
.faq summary::after { content: ""; flex: 0 0 auto; width: 10px; height: 10px; border-right: 2px solid var(--accent); border-bottom: 2px solid var(--accent); transform: rotate(45deg); transition: transform 0.15s ease; }
.faq details[open] summary::after { transform: rotate(225deg); }
.faq details > div { padding: 0 20px 18px; color: var(--muted); font-size: 0.97rem; }
.paper.faq details { background: var(--paper-soft); }
.paper.faq details > div { color: var(--ink); }

/* ---------- legal documents ---------- */
/* One reading column, hero and body on the same centred edge. */
.legal-page { padding-block: var(--space-section); }
.legal-hero { max-width: 700px; margin-inline: auto; }
.legal-hero .lead { margin-bottom: 0; }
.legal-body { max-width: 700px; margin-inline: auto; }
.legal-section { margin-top: clamp(34px, 5vw, 52px); }
.legal-items { display: grid; gap: 20px; margin: 16px 0 0; }
.legal-item dt { font-weight: 700; }
.legal-item dd { margin: 5px 0 0; }
.legal-body .closing-links { margin-top: clamp(30px, 4vw, 44px); }

/* ---------- most popular ---------- */
/* One tone-step box between the cards and the table: a landing point that
   explains the pick, not a second card row. */
.most-popular {
  background: var(--surface-2);
  border-radius: var(--radius-card);
  padding: clamp(20px, 3vw, 28px);
}
.most-popular h2 { margin: 0 0 8px; }
.most-popular p { margin: 0; }

/* ---------- contact page ---------- */
/* The form is the paper receipt on the dark ground; the facts sit beside it. */
.contact-hero { max-width: 62ch; padding-bottom: clamp(8px, 2vw, 20px); }
.contact-grid { display: grid; gap: clamp(28px, 4vw, 48px); }
@media (min-width: 880px) {
  .contact-grid { grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); align-items: start; }
}
.contact-form {
  background: var(--paper);
  color: var(--ink);
  border-radius: var(--radius-card);
  padding: clamp(20px, 3vw, 30px);
  display: grid;
  gap: 14px;
}
.contact-form__title { margin: 0; }
.contact-form .field { display: grid; gap: 7px; margin: 0; }
.contact-form .field-label { color: var(--ink); }
.contact-form .field-hint { color: var(--ink-muted); }
.contact-form .input {
  background: #fffdf6;
  border: 1px solid var(--paper-line);
  color: var(--ink);
}
.contact-form .input::placeholder { color: var(--ink-muted); }
.contact-form .input:focus-visible { outline: 2px solid var(--accent-deep); outline-offset: 1px; border-color: var(--accent-deep); }
.contact-form .input[aria-invalid="true"] { border-color: var(--danger); }
.contact-form .status-line { color: var(--ink-muted); margin: 0; }
.contact-block { margin-top: clamp(26px, 4vw, 42px); }
.contact-aside .contact-block:first-child { margin-top: 0; }
.contact-block h2 { margin: 0 0 8px; }
.contact-block p { margin: 0; }
.contact-kinds { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 14px; }
.contact-kind__title { font-weight: 700; margin: 0 0 2px; }

/* ---------- media ---------- */
.duotone img { filter: grayscale(1) sepia(0.28) saturate(1.05) brightness(0.94); border-radius: var(--radius-card); }
.figure { margin: 0; }
.figure figcaption { color: var(--muted); font-size: 0.85rem; padding-top: 10px; }

/* ---------- forms ---------- */
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 18px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: minmax(0, 1fr); } }
.status-line { min-height: 24px; font-size: 0.95rem; margin: 12px 0 0; }

/* The receipt card is one tall paper strip; before a result it carries the
   honest empty note, and its parts stack down the paper. */
.receipt.paper { display: flex; flex-direction: column; }
.receipt__empty { margin: 16px 0 0; padding-top: 0; color: rgba(14, 34, 41, 0.78); font-size: var(--fs-small); }
/* Capture source links sit apart so they never read as one word. */
/* The checked line is a wrapping row so the date span and the source links
   keep a real gap between them instead of running together ("…pricing page
   Mailchimp pricing"). */
.capture-table__checked { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; }
.capture-table__sources { display: inline-flex; flex-wrap: wrap; gap: 6px 16px; }

/* Footer brand: logo and name are the site's link back home (the logo keeps
   alt="" because the link's own text names the site). */
.footer-brand-name { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; color: var(--text); font-weight: 700; text-decoration: none; }
.footer-brand-name:hover { color: var(--accent); }

/* One bounded instrument: the whole calculator sits in a single raised card
   on the hero counter, fields, controls and receipt area inside it. */
.tool { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-card); padding: clamp(12px, 1.6vw, 22px); }
/* Before anything prints, the receipt area is a quiet dashed slot on the
   counter; the warm paper arrives with the printed receipt itself. */
.receipt--blank { display: grid; align-content: center; justify-items: center; text-align: center; min-height: 200px; background: transparent; border: 1.5px dashed rgba(244, 241, 232, 0.38); }
.receipt--blank .receipt__empty { color: rgba(244, 241, 232, 0.82); }
.receipt--blank .receipt__error { color: var(--bad); }
.receipt--blank .receipt__working { color: var(--accent); }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .receipt-row { animation: none; }
  .btn, .nav-link, .faq summary::after { transition: none; }
}

/* ===== Home: hero band, the tool first ===== */
.home-top { display: flex; flex-direction: column; gap: 18px; }
.home-title { margin: 0; color: var(--accent); font-family: var(--font-display); font-size: var(--fs-display); line-height: 1.05; text-wrap: balance; max-width: 20ch; }
.home-lede { margin: 0; color: var(--muted); font-size: var(--fs-lead); max-width: 700px; text-wrap: pretty; }
@media (max-width: 1023px) {
  .home-lede { order: 1; }
  .home-tool { order: 2; }
  .home-hero-rest { order: 3; }
  .home-calculator-note { order: 4; }
}
/* On a phone the first screen reads headline, then the tool: the hero keeps a
   short row of small gaps and the lede is set one step smaller. */
@media (max-width: 700px) {
  .home-top { gap: 12px; }
  .home-lede { font-size: 1rem; }
}
@media (min-width: 1024px) {
  .home-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: clamp(32px, 4vw, 64px); row-gap: 10px; }
  .home-lede { grid-column: 2; grid-row: 1; align-self: end; order: 0; }
  .home-tool { grid-column: 1 / -1; grid-row: 2; order: 0; margin-top: 2px; }
}
.home-duo { display: grid; gap: var(--space-section); }
@media (max-width: 980px) { .home-duo { grid-template-columns: minmax(0, 1fr); } }
@media (min-width: 981px) { .home-duo { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: clamp(32px, 5vw, 72px); } }
.vendor-items { display: grid; gap: 14px; margin: 0 0 20px; padding: 0; }
.vendor-name { font-weight: 700; }
.media-figure { margin: 0; }
.media-figure .duotone { display: block; width: 100%; height: auto; border-radius: var(--radius-card); }
.media-figure figcaption { font-size: 13px; color: var(--muted); margin-top: 8px; }
.free-paid-cards { margin-top: 16px; }
.fees-note h2 { margin-top: 0; }
.fees-note p { margin: 0 0 10px; }
.fees-note p:last-child { margin-bottom: 0; }
.home-hero-rest { max-width: 700px; }
@media (min-width: 1024px) { .home-hero-rest { grid-column: 1 / -1; } }
.closing { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; }
.closing-links { list-style: none; display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 0; padding: 0; }
/* ===== Calculator: bind the tool's class names to the receipt look ===== */
.tool__grid { display: grid; gap: clamp(24px, 4vw, 40px); align-items: start; }
@media (max-width: 980px) { .tool__grid { grid-template-columns: minmax(0, 1fr); } }
@media (min-width: 981px) { .tool__grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; } }
.tool__example { margin-top: 12px; }
.tool__reset-row { margin-top: 12px; }
.btn--big { min-height: 52px; font-size: 1.05rem; }
/* The billing period and the SMS add-on are settings, not the core input:
   they fold behind one "More options" toggle so the first screen keeps only
   the two numbers and the calculate button. */
.tool-more { margin-top: 2px; }
.tool-more summary { cursor: pointer; color: var(--muted); min-height: 44px; display: flex; align-items: center; }
.tool-more[open] summary { margin-bottom: 10px; }
/* Closed state hides its content explicitly (the browser's own closed-details
   hiding keeps the content laid out, so axe and the pixel contrast check still
   measure its computed ink against whatever else paints there). */
.tool-more:not([open]) > *:not(summary) { display: none; }
.tool-more .field + .field { margin-top: 12px; }
.steps { list-style: none; display: grid; gap: 16px; margin: 16px 0 0; padding: 0; }
.steps li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 12px; align-items: start; }
.steps h3 { margin: 0; font-family: var(--font-display); font-size: 1rem; }
.steps p { margin: 4px 0 0; }
.step-num { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #0e2229; font-weight: 700; font-size: 13px; }
.receipt__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 2px dashed var(--paper-line); }
.receipt__title { margin: 0; font-family: var(--font-display); font-weight: 700; }
.receipt__checked { margin: 0; font-size: 13px; color: var(--ink-muted); }
.receipt__working { font-size: 14px; color: var(--ink-muted); }
.receipt__error { margin: 10px 0 0; font-size: 14px; color: var(--bad-text); }
.receipt__rows { list-style: none; margin: 0; padding: 0; }
.receipt-row { display: flex; align-items: baseline; gap: 10px; padding: 10px 0; }
.receipt-row + .receipt-row { border-top: 2px dashed var(--paper-line); }
.receipt-row__main { min-width: 0; }
.receipt-row__vendor { font-weight: 700; }
.receipt-row__plan { display: block; font-size: 13px; color: var(--ink-muted); margin-top: 2px; }
.receipt-row__warn { display: block; font-size: 12px; color: var(--bad-text); margin-top: 4px; }
/* On the light paper receipt the light salmon (--bad-text) is a dark-background
   color: the warning must stay readable where the receipt actually prints. */
.paper .receipt-row__warn { color: #a0301f; }
.receipt-row__leader { flex: 1; min-width: 16px; border-bottom: 2px dotted var(--paper-line); transform: translateY(-4px); }
.receipt-row__figures { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.receipt-row__amount { font-weight: 700; }
.receipt-row__amount--quiet { font-weight: 400; color: var(--ink-muted); }
.receipt-row__stamps { display: block; margin-top: 4px; }
.receipt__total { display: flex; align-items: baseline; gap: 10px; margin-top: 6px; padding-top: 12px; border-top: 2px dashed var(--paper-line); }
.receipt__total-figure { margin-left: auto; font-family: var(--font-display); font-size: 1.9rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.receipt__total-alt { display: block; font-size: 13px; color: var(--ink-muted); }
.receipt__savings { margin: 12px 0 0; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--paper-line-strong); background: var(--paper-accent, rgba(20, 90, 60, 0.08)); font-weight: 600; font-size: 0.92rem; line-height: 1.5; }
.receipt__savings--fit { border-style: solid; }
.paper .receipt__savings { color: #14453a; border-color: #b8cfb0; background: #eef6e9; }
.receipt__disclosure { font-size: 0.8rem; color: var(--ink-muted); margin: 10px 0 0; line-height: 1.5; }
.paper .receipt__disclosure { color: #5a544b; }
.receipt-row__vendor-link { display: inline-block; margin-top: 6px; font-size: 0.82rem; color: var(--link, #1a5fb4); text-decoration: underline; }
.paper .receipt-row__vendor-link { color: #144b8f; }
.receipt__footnotes { margin: 14px 0 0; padding-top: 12px; border-top: 2px dashed var(--paper-line); }
.receipt__footnotes ul { display: grid; gap: 6px; margin: 0; padding-left: 18px; font-size: 13px; color: var(--ink-muted); }
.receipt__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin-top: 14px; }
.receipt__usage { font-size: 13px; color: var(--ink-muted); }
/* A usage line that sits on the tool's dark surface (not inside the paper
   receipt) needs the dark-ground muted ink: --ink-muted is a light-ground ink
   (2.45:1 on --surface) and fails axe there. */
.tool > .receipt__usage { color: var(--muted); }
/* Reading measure for the platform tool_variant page's prose (its plain
   paragraphs otherwise run past 130 characters a line at 1440px). */
.platform-page .section > p { max-width: 68ch; }
.tool__upgrade { margin: 10px 0 0; font-size: 13px; color: var(--ink-muted); }
.paywall { margin-top: 16px; background: var(--amber-dark-bg); color: var(--amber-dark-text); border-radius: 10px; padding: 16px 18px; }
.paywall__title { margin: 0 0 6px; font-family: var(--font-display); font-size: 1rem; }
.paywall__body { margin: 0; font-size: 14px; }

/* ---------- repair additions (3 Dec 2026 round) ---------- */
.plan-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.plan-mark { display: inline-block; margin-left: 10px; vertical-align: middle; font-size: 0.72rem; letter-spacing: 0.02em; }
.plan-buy { margin-top: 4px; width: 100%; }
.footer-link { padding: 10px 0; }
.receipt__notices { list-style: none; margin: 12px 0 0; padding: 10px 12px; border: 1px dashed var(--paper-line-strong); border-radius: 8px; }
.receipt__notices li { font-size: 0.85rem; margin: 0 0 6px; }
.receipt__notices li:last-child { margin-bottom: 0; }
.receipt__method { font-size: 0.8rem; color: var(--ink-muted); margin: 10px 0 0; line-height: 1.5; }
.receipt__method-label { font-weight: 700; color: var(--ink); text-transform: uppercase; letter-spacing: 0.06em; font-size: 0.72rem; }
.field--check .check { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; min-height: 44px; padding-top: 2px; }
.field--check input[type="checkbox"] { width: 20px; height: 20px; margin: 2px 0 0; accent-color: var(--accent); flex: none; }
.pricing-hero .lead, .most-popular p, .faq p, .section > .muted { max-width: 700px; }
.updates-hero { padding-bottom: 8px; }
.updates-log { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 16px; }
.updates-entry { background: var(--paper); color: var(--ink); border: 1px solid var(--paper-line-strong); border-radius: 12px; padding: 18px 20px; }
.updates-entry__head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 6px; }
.updates-entry__date { font-family: var(--font-display); font-weight: 700; font-size: 0.9rem; letter-spacing: 0.02em; }
.updates-entry__vendor { color: var(--ink-muted); font-size: 0.85rem; }
.updates-entry__heading { margin: 0 0 6px; font-size: 1.05rem; }
.updates-entry p { margin: 0 0 10px; max-width: 62ch; }
.updates-entry__sources { font-size: 0.85rem; color: var(--ink-muted); }
.updates-entry__sources a { color: var(--ink); text-decoration: underline; }
.updates-how { margin-top: var(--space-section); max-width: 68ch; }
.updates-how h2 { font-size: var(--fs-title); }
.updates-entry .stamp { background: transparent; border: 1px solid var(--paper-line-strong); color: var(--ink-muted); border-radius: 999px; padding: 2px 10px; font-size: 0.875rem; font-weight: 600; }

/* Paid entitlements: the checkout buttons on /pricing/, the save/export
   controls under the receipt, the projection table and the saved-scenario
   list — all sitting on the same paper/petrol system. */
.plan-cta-row { margin: 14px 0 0; }
.plan-cta { width: 100%; }
.btn--small { min-height: 40px; padding: 6px 14px; font-size: 0.92rem; }
.receipt__paid { margin-top: 16px; border-top: 1px dashed var(--paper-line-strong); padding-top: 12px; }
.receipt__actions--paid { align-items: center; }
.save-form { display: grid; gap: 8px; margin: 10px 0 0; }
.save-form__row { display: flex; gap: 8px; }
.save-form__row .input { flex: 1; min-width: 0; }
.tool__paid { display: grid; gap: 18px; grid-template-columns: 1fr; margin-top: 18px; }
.projection__scroll { max-height: 300px; overflow: auto; border: 1px solid var(--paper-line-strong); border-radius: 8px; }
.projection--idle { background: none; color: #c3d3d4; }
.projection--idle .entitlements__gate { color: #c3d3d4; }
.saved-scenarios--idle { background: none; color: #c3d3d4; }
.saved-scenarios--idle .entitlements__gate { color: #c3d3d4; }
.projection__table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.projection__table th, .projection__table td { padding: 5px 10px; text-align: right; border-bottom: 1px solid var(--paper-line-strong); white-space: nowrap; }
.projection__table th:first-child, .projection__table td:first-child { text-align: left; }
.projection__table tr:last-child th, .projection__table tr:last-child td { border-bottom: 0; }
.projection__charge, .projection__running { display: block; font-variant-numeric: tabular-nums; }
.projection__running { color: var(--ink-muted); font-size: 0.8rem; }
.saved-scenarios__head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px; }
.saved-scenarios__list { list-style: none; margin: 8px 0 0; padding: 0; max-height: 300px; overflow: auto; }
.saved-scenarios__row { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--paper-line-strong); }
.saved-scenarios__main { min-width: 0; }
.saved-scenarios__name { display: block; font-weight: 600; }
.saved-scenarios__meta { display: block; color: var(--ink-muted); font-size: 0.8rem; }
.saved-scenarios__actions { display: flex; gap: 10px; flex-shrink: 0; }
.saved-scenarios__all { margin: 10px 0 0; }
.entitlements__title { margin: 0; font-size: 1rem; }
.entitlements__gate { margin: 8px 0 0; color: var(--ink-muted); }
.entitlements__gatebox { margin-top: 10px; border: 1px dashed var(--paper-line-strong); border-radius: 8px; padding: 10px 12px; }
.entitlements__gatebox .btn { margin-top: 8px; }
@media (min-width: 900px) { .tool__paid { grid-template-columns: 1fr 1fr; } }

/* Pricing page figures (6 Dec 2026 repair): a slim band photo above the plan
   cards and an eye-anchor beside the FAQ — the asset plan assigns
   budget-review-meeting to #plan-cards; coffee-desk-planning was unused in
   the pool. Both keep the site's duotone treatment, quiet against the cards. */
.pricing-band { margin: 0 0 28px; }
.pricing-band img { display: block; width: 100%; height: clamp(120px, 16vw, 200px); object-fit: cover; object-position: center 42%; border-radius: var(--radius-card); filter: grayscale(1) sepia(0.28) saturate(1.05) brightness(0.94); }
.pricing-band figcaption { margin-top: 8px; font-size: 13px; color: var(--muted); max-width: 68ch; }
.pricing-faq-grid { display: grid; gap: 20px; align-items: start; }
.faq-figure { margin: 0; }
.faq-figure img { display: block; width: 100%; height: auto; border-radius: var(--radius-card); filter: grayscale(1) sepia(0.28) saturate(1.05) brightness(0.94); }
.faq-figure figcaption { margin-top: 8px; font-size: 13px; color: var(--muted); max-width: 68ch; }
@media (min-width: 900px) { .pricing-faq-grid { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(24px, 4vw, 48px); } }

/* ---------- repair (round 2): one reading measure, scanned lists ---------- */
/* Stacked prose shares one right edge on every page (page-order probe). */
.updates-measure { max-width: 700px; }
  .prose-measure { max-width: 700px; margin-inline: auto; }
  .lead { text-wrap: balance; }
  .updates-levers { margin: 14px 0 0; padding-left: 20px; display: grid; gap: 1.1em; }
  /* Each lever scans in three strokes: its name, its one-line rule, then the
     dated detail (page-order probe: 41-word bold-opener items read as a wall). */
  .updates-levers li { display: grid; gap: 10px; }
  .updates-levers h3 { margin: 0; font-size: 1rem; }
  .updates-levers .lever-lead { margin: 0; font-weight: 600; }
  .updates-levers .muted { margin: 0; }
  .section-points { margin: 10px 0 0; padding-left: 20px; display: grid; gap: 0.5em; }
.updates-measure + .updates-measure { margin-top: 14px; }
.pricing-hero > p { max-width: 62ch; }
.platform-page header.section > p { max-width: 62ch; }
/* The contact message-kind list keeps one reading measure: the two-column
   index ran about 20 characters a line inside the aside (reading-rhythm probe). */
@media (min-width: 880px) {
  .contact-kinds { grid-template-columns: 1fr; }
}

/* ---------- repair (round 3): one measure, split layouts ---------- */
/* Every stacked heading and paragraph shares one right edge, so a page's
   blocks stop jumping between measures (page-order probe). Rules with a class
   still win where a narrower column is deliberate. */
main h2 { max-width: 66ch; }
main p { max-width: 700px; }
/* A list of long points reads as its own points: room between the items
   (reading-rhythm probe). */
.direct-answer-stack ul.muted { display: grid; gap: 0.55em; margin: 1.2em 0 0; }
.step-points { margin: 8px 0 0; padding: 0 0 0 18px; color: var(--ink-muted); font-size: 0.97rem; display: grid; gap: 0.55em; }
.stat-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.stat-list li { display: grid; gap: 2px; }
.stat-list strong { font-size: 1.3rem; color: var(--accent); }
.stat-list span { color: var(--ink-muted); font-size: 0.9rem; }
/* Prose beside a figure: text left, a quiet duotone picture right, so a long
   reading stretch keeps something the eye can land on. */
.prose-split { display: grid; gap: clamp(20px, 3vw, 32px); align-items: start; }
.prose-split figure { margin: 0; }
.prose-split figure img { width: 100%; height: auto; border-radius: var(--radius-card); filter: grayscale(1) sepia(0.28) saturate(1.05) brightness(0.94); }
.prose-split figcaption { color: var(--muted); font-size: 0.85rem; padding-top: 10px; }
@media (min-width: 900px) {
  .prose-split { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); column-gap: clamp(28px, 4vw, 56px); }
}
/* The updates log reads best as one centred measure: nothing sits beside it,
   so the column takes the middle instead of leaving an empty half. */
@media (min-width: 1024px) {
  .updates-shell { max-width: 46rem; }
}

/* Print: the receipt is the document. The chrome, the input column and the
   on-screen extras stay out of the printed page; the dated receipt (with its
   savings line and the affiliate disclosure) prints alone. */
@media print {
  .site-header,
  .site-footer,
  .skip-link,
  .tool__inputs,
  .tool__paid,
  .tool__example,
  .tool__reset-row,
  .receipt__actions,
  .receipt__paid,
  .receipt__notices,
  .receipt__method,
  .receipt__footnotes {
    display: none !important;
  }

  .tool,
  .tool__grid {
    display: block;
    padding: 0;
  }

  .receipt {
    border: none;
    box-shadow: none;
  }
}
`;
