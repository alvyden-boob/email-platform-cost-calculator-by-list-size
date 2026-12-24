/**
 * Puts the owner's Microsoft Clarity tag into the raw HTML <head> of every
 * built page (owner request orq_r145vdpkgw): the static HTML itself must
 * carry <script async src="https://www.clarity.ms/tag/<id>"> — same level as
 * GA4/GTM — not only the client-side append in components/site/Analytics.tsx.
 *
 * The tag id is read from lib/site-config.json's analyticsTags.clarity,
 * never hard-coded. Runs as part of `postbuild`, so both the preview and
 * production deploys (which run `npm run build`) get it. Like AnalyticsHead,
 * it injects on production builds only: a preview stays out of every
 * measurement. AnalyticsHead skips its own append when this tag is already
 * in the document, so the tag loads exactly once.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const config = JSON.parse(await readFile("lib/site-config.json", "utf8"));
const clarity = config?.analyticsTags?.clarity;
if (!clarity) {
  console.log("inject-analytics-head: no analyticsTags.clarity in lib/site-config.json, nothing to inject");
  process.exit(0);
}
if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") {
  console.log("inject-analytics-head: not a production build, leaving the head untouched");
  process.exit(0);
}

const src = `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`;
const tag = `<script async src="${src}"></script>`;

let visited = 0;
let injected = 0;

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
    } else if (entry.name.endsWith(".html")) {
      visited += 1;
      let html = await readFile(full, "utf8");
      if (html.includes(`src="${src}"`)) continue;
      const headOpen = html.indexOf("<head>");
      if (headOpen === -1) continue;
      const insertAt = headOpen + "<head>".length;
      html = html.slice(0, insertAt) + tag + html.slice(insertAt);
      await writeFile(full, html);
      injected += 1;
    }
  }
}

await walk("dist");
console.log(`inject-analytics-head: ${injected} of ${visited} built pages now carry ${src} in <head>`);
