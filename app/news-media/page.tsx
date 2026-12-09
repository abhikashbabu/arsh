import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import newsMedia from "@/content/news-media.json";
import { getCi4 } from "@/lib/server-page-data";
import { renderNewsMediaBody, newsMediaCss, type NewsMediaData } from "@/lib/news-media-page";

export const revalidate = 60;
export const metadata: Metadata = { title: newsMedia.title };

export default async function NewsMediaPage() {
  let data: NewsMediaData = {}, unavailable = false;
  try {
    const result = await getCi4("news-media");
    if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("Invalid news media response");
    data = result as NewsMediaData;
  } catch {
    unavailable = true;
  }
  return <SourcePage data={{ ...newsMedia, body: renderNewsMediaBody(newsMedia.body, data, unavailable), css: `${newsMedia.css}\n${newsMediaCss}` }} />;
}
