import type { Metadata } from "next";
import { notFound } from "next/navigation";
import blogDetailPage from "@/content/blog-detail.json";
import { SourcePage } from "@/components/SourcePage";
import { getCi4, type Ci4Blog } from "@/lib/server-page-data";
import { renderBlogDetailBody } from "@/lib/blog-pages";
import { blogStyles } from "@/lib/blog-styles";

export const revalidate = 60;

async function getPost(slug: string): Promise<Ci4Blog | null> {
  try {
    return await getCi4(`blogs/${encodeURIComponent(slug)}`) as Ci4Blog;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article unavailable | ARSH Health Blog" };
  return {
    title: post.seo_title || `${post.title} | ARSH Health Blog`,
    description: post.meta_description || post.excerpt || undefined,
    alternates: { canonical: `/blog/${encodeURIComponent(post.slug)}` },
    openGraph: { title: post.seo_title || post.title, description: post.meta_description || post.excerpt || undefined, images: post.main_image ? [post.main_image] : undefined, type: "article" },
  };
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, list] = await Promise.all([getPost(slug), getCi4("blogs?per_page=100").catch(() => [])]);
  if (!post) notFound();
  const posts = Array.isArray(list) ? list as Ci4Blog[] : [];
  const body = renderBlogDetailBody(blogDetailPage.body, post, posts);
  return <SourcePage data={{ ...blogDetailPage, title: post.seo_title || post.title, body, css: `${blogDetailPage.css}\n${blogStyles}`, initialApiData: { post, blogs: posts } }} />;
}
