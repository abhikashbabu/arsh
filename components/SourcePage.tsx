import { getRequestLanguage, getLanguageReport } from "@/lib/request-language";
import { ApiLanguageStatus } from "@/components/LanguageProvider";
import { localizeHtml } from "@/lib/language";
import { PageBehavior } from "@/components/PageBehavior";
import { stripLegacySiteChrome } from "@/lib/site-navigation";

type SourcePageData = {
  title: string;
  body: string;
  css: string;
  jsonLd: string[];
  slug: string;
  needsBootstrap: boolean;
  initialApiData?: unknown;
};

export async function SourcePage({ data }: { data: SourcePageData }) {
  const language = await getRequestLanguage();
  const body = localizeHtml(stripLegacySiteChrome(data.body), language);
  return (
    <>
      {data.css ? <style dangerouslySetInnerHTML={{ __html: data.css }} /> : null}
      <link rel="preload" href={`/page-scripts/${data.slug}.js`} as="script" />
      {data.needsBootstrap ? (
        <link rel="preload" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js" as="script" />
      ) : null}
      <ApiLanguageStatus initialStatus={getLanguageReport()} />
      <div className={`source-page source-page-${data.slug}`} dangerouslySetInnerHTML={{ __html: body }} />
      {data.initialApiData ? (
        <script
          id="arshInitialApiData"
          type="application/json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data.initialApiData).replace(/</g, "\\u003c") }}
        />
      ) : null}
      {data.jsonLd.map((json, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      ))}
      <PageBehavior key={`${data.slug}-${language}`} slug={data.slug} language={language} />
    </>
  );
}
