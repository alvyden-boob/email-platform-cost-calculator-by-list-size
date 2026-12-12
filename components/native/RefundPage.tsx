// /refund/ carries the site's own frozen refund document
// (content/refund.json, sections #refund and #non-affiliation); /refund-policy/
// carries the fuller billing-and-refunds document. Both use the shared
// legal reading layout.
import refund from "../../content/refund.json";
import { LegalDoc, type LegalContent } from "../site/LegalDoc";

export default function RefundPage() {
  return <LegalDoc doc={refund as unknown as LegalContent} />;
}
