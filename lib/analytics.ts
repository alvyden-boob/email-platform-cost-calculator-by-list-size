// The site's own event helper. Everything the tool does that the owner would
// want to count (a calculation started, a receipt printed, an export gate
// reached) is posted to the site's Worker, which stores it in D1. No
// third-party script, no cookies, no identifiers: the aggregate mode the site
// publishes in its privacy note.

export type EventProps = Record<string, string | number | boolean>;

export function trackEvent(name: string, props: EventProps = {}): void {
  if (typeof window === "undefined") return;
  try {
    const payload = JSON.stringify({ name, path: window.location.pathname, props });
    const body = new Blob([payload], { type: "text/plain" });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/_site/events", body);
    } else {
      void fetch("/api/_site/events", { method: "POST", body: payload, keepalive: true });
    }
    // owner-accounts.md, "Events": every event this helper records is also
    // sent to Microsoft Clarity (the tag AnalyticsHead loads), so its
    // recordings are findable by what the visitor did — the event name on
    // the recording, and funnel_step kept at the latest step.
    (window as any).clarity?.("event", name);
    (window as any).clarity?.("set", "funnel_step", name);
  } catch {
    // analytics must never block the tool
  }
}
