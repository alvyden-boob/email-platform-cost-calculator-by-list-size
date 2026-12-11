import cookies from "../../content/cookies.json";
import { LegalDoc, type LegalContent } from "../site/LegalDoc";

export default function CookiesPage() {
  return <LegalDoc doc={cookies as unknown as LegalContent} />;
}
