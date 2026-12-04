import { siteConfig } from "../../lib/site-config";

type AnalyticsTags = NonNullable<
  typeof siteConfig.analyticsTags
>;

/**
 * The site's own analytics tags (owner-accounts.md, "Analytics"):
 * read from lib/site-config.json's `analyticsTags` and rendered into
 * <head> on production builds only — a preview stays out of every
 * measurement. Nothing else on the site loads script from another origin.
 */
export function AnalyticsHead({ preview }: { preview: boolean }) {
  if (preview) return null;
  const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
  if (!tags) return null;
  return (
    <>
      {tags.ga4 ? (
        <>
          <script
            async
            src={`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`}
          />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${tags.ga4}');`,
            }}
          />
        </>
      ) : null}
      {tags.gtm ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${tags.gtm}');`,
          }}
        />
      ) : null}
      {tags.clarity ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script','${tags.clarity}');`,
          }}
        />
      ) : null}
      {tags.plausible ? (
        <script
          async
          defer
          data-domain={siteConfig.domain}
          src="https://plausible.io/js/script.js"
        />
      ) : null}
      {tags.cloudflare ? (
        <script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: tags.cloudflare })}
        />
      ) : null}
    </>
  );
}
