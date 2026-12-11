import terms from "../../content/terms.json";
import { LegalDoc, type LegalContent } from "../site/LegalDoc";

export default function TermsPage() {
  return <LegalDoc doc={terms as unknown as LegalContent} />;
}
