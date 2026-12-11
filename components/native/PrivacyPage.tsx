import privacy from "../../content/privacy.json";
import { LegalDoc, type LegalContent } from "../site/LegalDoc";

export default function PrivacyPage() {
  return <LegalDoc doc={privacy as unknown as LegalContent} />;
}
