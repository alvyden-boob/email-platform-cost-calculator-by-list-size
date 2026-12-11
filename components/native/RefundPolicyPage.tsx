import refund from "../../content/refund-policy.json";
import { LegalDoc, type LegalContent } from "../site/LegalDoc";

export default function RefundPolicyPage() {
  return <LegalDoc doc={refund as unknown as LegalContent} />;
}
