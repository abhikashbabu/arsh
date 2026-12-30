import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import blogPage from "@/content/blog.json";
import { SourcePage } from "@/components/SourcePage";
import { getCi4 } from "@/lib/server-page-data";
import { renderBlogListBody } from "@/lib/blog-pages";
import { blogStyles } from "@/lib/blog-styles";

export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: blogPage.title, description: "Health tips, treatment guides and hospital news from ARSH Super Speciality Hospital, Gaya." }); }
export const revalidate = 60;

export default async function BlogPage() {
  let body = renderBlogListBody(blogPage.body, []);
  let initialApiData: unknown = { blogs: [] };
  try {
    const posts = await getCi4("blogs?per_page=100");
    if (Array.isArray(posts)) {
      body = renderBlogListBody(body, posts);
      initialApiData = { blogs: posts };
    }
  } catch {
    // The shell stays available without restoring demo articles.
  }
  return <SourcePage data={{ ...blogPage, body, css: `${blogPage.css}\n${blogStyles}`, initialApiData }} />;
}
