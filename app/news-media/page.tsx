import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import newsMedia from "@/content/news-media.json";
import { getCi4 } from "@/lib/server-page-data";
import { renderNewsMediaBody, newsMediaCss, type NewsMediaData } from "@/lib/news-media-page";

export const revalidate = 60;
export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: newsMedia.title }); }

export default async function NewsMediaPage() {
  const [news, gallery] = await Promise.allSettled([
    getCi4("news-media"),
    getCi4("news-media/photo-gallery"),
  ]);
  const unavailable = news.status !== "fulfilled" || !news.value || typeof news.value !== "object" || Array.isArray(news.value);
  const data: NewsMediaData = unavailable ? {} : { ...news.value };
  // A successful empty gallery must also replace older aggregate data.
  // Keep the aggregate gallery as a fallback if its dedicated endpoint fails.
  if (gallery.status === "fulfilled" && Array.isArray(gallery.value)) {
    data.photo_gallery = gallery.value;
  }
  return <>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" />
    <SourcePage data={{ ...newsMedia, body: renderNewsMediaBody(newsMedia.body, data, unavailable), css: `${newsMedia.css}\n${newsMediaCss}` }} />
  </>;
}
