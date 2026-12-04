import { escapeHtml, type Ci4Blog } from "@/lib/server-page-data";

function replaceElementInner(html: string, tagName: string, openingPattern: RegExp, value: string) {
  const openingPatternWithGlobal = new RegExp(openingPattern.source, "i");
  const opening = openingPatternWithGlobal.exec(html);
  if (!opening) return html;
  const tags = new RegExp(`<${tagName}\\b[^>]*>|<\\/${tagName}\\s*>`, "gi");
  tags.lastIndex = opening.index;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, opening.index + opening[0].length) + value + html.slice(tags.lastIndex - match[0].length);
  }
  return html;
}

function replaceById(html: string, id: string, value: string) {
  return replaceElementInner(html, "div", new RegExp(`<div\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>`, "i"), value);
}

function replaceByClass(html: string, tag: string, className: string, value: string) {
  return replaceElementInner(html, tag, new RegExp(`<${tag}\\b(?=[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`, "i"), value);
}

function removeElement(html: string, tagName: string, openingPattern: RegExp) {
  const opening = new RegExp(openingPattern.source, "i").exec(html);
  if (!opening) return html;
  const tags = new RegExp(`<${tagName}\\b[^>]*>|<\\/${tagName}\\s*>`, "gi");
  tags.lastIndex = opening.index;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, opening.index) + html.slice(tags.lastIndex);
  }
  return html;
}

function stripMarkup(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

function summary(post: Ci4Blog) {
  const text = stripMarkup(post.excerpt || post.content_html || "Read the latest health updates from ARSH Hospital.");
  return text.length > 150 ? `${text.slice(0, 147).replace(/\s+\S*$/, "")}…` : text;
}

function dateLabel(value?: string) {
  if (!value) return "";
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function readMinutes(post: Ci4Blog) {
  const words = stripMarkup(post.content_html || post.excerpt || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function blogCard(post: Ci4Blog) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;
  const image = post.main_image || "/images/blog-placeholder.svg";
  const category = post.category || "Health";
  return `<div class="col"><article class="bcard in"><a class="ph" href="${href}" tabindex="-1"><img src="${escapeHtml(image)}" alt="${escapeHtml(post.main_image_alt || post.title)}" loading="lazy"><span class="cat">${escapeHtml(category)}</span></a><div class="body"><div class="bmeta"><span><i class="bi bi-calendar3"></i>${escapeHtml(dateLabel(post.publish_date))}</span><span><i class="bi bi-clock"></i>${readMinutes(post)} min read</span></div><h3><a href="${href}">${escapeHtml(post.title)}</a></h3><p>${escapeHtml(summary(post))}</p><a class="read" href="${href}">Read more <i class="bi bi-arrow-right"></i></a></div></article></div>`;
}

function featuredCard(post: Ci4Blog) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;
  const image = post.main_image || "/images/blog-placeholder.svg";
  return `<article class="feat in"><div class="row g-0"><div class="col-lg-6"><a class="ph" href="${href}" tabindex="-1"><img src="${escapeHtml(image)}" alt="${escapeHtml(post.main_image_alt || post.title)}"><span class="cat">${escapeHtml(post.category || "Health")}</span></a></div><div class="col-lg-6"><div class="body"><div class="kicker">Latest article</div><div class="bmeta"><span><i class="bi bi-calendar3"></i>${escapeHtml(dateLabel(post.publish_date))}</span><span><i class="bi bi-clock"></i>${readMinutes(post)} min read</span></div><h2><a href="${href}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(summary(post))}</p><a class="btn btn-arsh" href="${href}">Read article</a></div></div></div></article>`;
}

export function renderBlogListBody(body: string, posts: Ci4Blog[]) {
  const featured = posts[0];
  let result = replaceById(body, "featBox", featured ? featuredCard(featured) : "");
  result = replaceById(result, "grid", posts.slice(1).map(blogCard).join(""));
  result = replaceById(result, "count", posts.length ? `Showing ${posts.length} article${posts.length === 1 ? "" : "s"}` : "No articles are available right now.");
  return result;
}

function safeArticleHtml(value: string) {
  const noExecutableTags = value.replace(/<(script|style|iframe|object|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  const allowed = new Set(["p", "h2", "h3", "h4", "strong", "b", "em", "i", "ul", "ol", "li", "blockquote", "br", "a"]);
  return noExecutableTags.replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi, (whole, rawName: string, attributes: string) => {
    const name = rawName.toLowerCase();
    if (!allowed.has(name)) return "";
    const closing = /^<\//.test(whole);
    if (closing) return `</${name}>`;
    if (name === "a") {
      const href = attributes.match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2] || "";
      if (/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return `<a href="${escapeHtml(href)}" rel="noopener noreferrer">`;
      return "<a>";
    }
    return name === "br" ? "<br>" : `<${name}>`;
  });
}

export function renderBlogDetailBody(body: string, post: Ci4Blog, related: Ci4Blog[] = []) {
  const category = post.category || "Health";
  const image = post.main_image || "/images/blog-placeholder.svg";
  let result = replaceByClass(body, "h1", "post-title", escapeHtml(post.title));
  result = result.replace(/(<a\b[^>]*class="[^"]*\bpost-cat\b[^\"]*"[^>]*>)[\s\S]*?(<\/a>)/i, `$1${escapeHtml(category)}$2`);
  result = result.replace(/<a\b([^>]*class="[^"]*\bpost-cat\b[^\"]*")[^>]*>/i, `<a$1 href="/blog?cat=${encodeURIComponent(category)}">`);
  const date = dateLabel(post.publish_date);
  const meta = `<span><i class="bi bi-calendar3"></i>${escapeHtml(date)}</span><span><i class="bi bi-clock"></i>${readMinutes(post)} min read</span>`;
  result = replaceByClass(result, "div", "post-meta", meta);
  result = result.replace(/<img\b(?=[^>]*\bclass="[^"]*\bpost-hero\b[^"]*")[^>]*>/i, `<img class="post-hero" src="${escapeHtml(image)}" alt="${escapeHtml(post.main_image_alt || post.title)}" decoding="async" fetchpriority="high">`);
  result = replaceByClass(result, "div", "post-body", safeArticleHtml(post.content_html || `<p>${escapeHtml(summary(post))}</p>`));
  // The static design's example author does not describe this API article.
  result = removeElement(result, "div", /<div\b(?=[^>]*\bclass=["'][^"']*\bauthor\b[^"']*["'])[^>]*>/i);
  const relatedMarkup = related.filter((item) => item.slug !== post.slug).slice(0, 3).map(blogCard).join("");
  result = replaceElementInner(result, "div", /<div\b(?=[^>]*\bclass=["'][^"']*\brow-cols-1\b[^"']*\brow-cols-sm-2\b[^"']*\brow-cols-lg-3\b[^"']*["'])[^>]*>/i, relatedMarkup);
  if (!relatedMarkup) result = removeElement(result, "div", /<div\b(?=[^>]*\bclass=["'][^"']*\bmt-5\s+pt-lg-3[^"']*["'])[^>]*>/i);
  return result;
}
