// Compatibility module for the kit's selling-funnel delegate. The platform owns
// lib/shipsite-funnel.js and its build writes it fresh every time (see lib/shipsite-funnel.d.ts);
// until that file exists in the working copy, this directory satisfies the kit watcher's import
// (components/SiteEvents.tsx). Module resolution prefers a file over a same-named directory, so the
// platform's generated implementation always wins once present.
//
// It reports the funnel's two events from the marks the kit's paywall cards set:
//   paywall_shown — a [data-shipsite-paywall] card is first seen;
//   cta_click     — a press on [data-shipsite-cta] (moment and offer read from the button and its card).
// This site sells nothing (all-free, publicSalesAllowed false), so no such marks exist here and the
// delegate stays silent; it exists so the kit's watcher always has a delegate to install.
type TrackFn = (name: string, props: Record<string, string | number | boolean>) => void;

function offerOf(card: Element | null): string {
  if (!card) return "";
  const cta = card.querySelector("[data-shipsite-cta]");
  const fromCta = cta ? cta.getAttribute("data-offer") : null;
  if (fromCta) return fromCta;
  const ctaValue = cta ? cta.getAttribute("data-shipsite-cta") : null;
  if (ctaValue) return ctaValue;
  return card.getAttribute("data-shipsite-offer") || "";
}

export function installShipsiteFunnel(track: TrackFn): unknown {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { __shipsiteFunnel?: boolean };
  if (w.__shipsiteFunnel) return null;
  w.__shipsiteFunnel = true;
  const seen = new WeakSet<Element>();
  const shown = (el: Element): void => {
    if (seen.has(el)) return;
    seen.add(el);
    const where = el.getAttribute("data-shipsite-paywall") || el.getAttribute("data-moment") || "unknown";
    let card: Element | null = el;
    if (!el.hasAttribute("data-shipsite-offer") && !el.querySelector("[data-shipsite-cta]")) {
      card = el.closest("[data-shipsite-paywall]");
    }
    track("paywall_shown", { where, offer: offerOf(card) });
  };
  const scan = (root: Element | null): void => {
    if (!root || typeof root.querySelectorAll !== "function") return;
    if (root.matches("[data-shipsite-paywall]")) shown(root);
    root.querySelectorAll("[data-shipsite-paywall]").forEach(shown);
  };
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const cta = target.closest("[data-shipsite-cta]");
      if (!cta) return;
      const card = cta.closest("[data-shipsite-paywall]");
      const moment = cta.getAttribute("data-moment") || (card ? card.getAttribute("data-shipsite-paywall") : "") || "unknown";
      const offer = cta.getAttribute("data-offer") || cta.getAttribute("data-shipsite-cta") || offerOf(card) || "unknown";
      track("cta_click", { moment, offer });
    },
    true,
  );
  scan(document.documentElement);
  new MutationObserver((changes) => {
    for (const change of changes) {
      change.addedNodes.forEach((node) => {
        if (node instanceof Element) scan(node);
      });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  return true;
}
