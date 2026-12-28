import { escapeHtml as esc } from "@/lib/server-page-data";

export type NewsMediaItem = {
  id?: number | string;
  title?: string;
  headline?: string;
  heading?: string;
  subheading?: string;
  description?: string;
  published_on?: string | null;
  date?: string | null;
  created_at?: string | null;
  publication?: string;
  article_url?: string | null;
  image_url?: string | null;
  is_published?: boolean | number | string;
};

export type NewsMediaData = {
  press_releases?: NewsMediaItem[];
  media_coverage?: NewsMediaItem[];
  events_csr?: NewsMediaItem[];
  photo_gallery?: NewsMediaItem[];
};

function published(items: unknown): NewsMediaItem[] {
  return Array.isArray(items) ? items.filter(item => item && typeof item === "object" && item.is_published !== false && item.is_published !== 0 && item.is_published !== "0") : [];
}

function publicUrl(value?: string | null) {
  const url = String(value || "").trim();
  return /^(?:https?:\/\/|\/(?!\/))/i.test(url) ? url : "";
}

function itemTitle(item: NewsMediaItem) {
  return item.headline || item.title || item.heading || "ARSH Hospital update";
}

function dateLabel(item: NewsMediaItem) {
  const match = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(item.published_on || item.date || "");
  if (!match) return "";
  const date = new Date(`${match[1]}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) return "";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function isNewNewsItem(item: NewsMediaItem, now = Date.now()) {
  const source = item.published_on?.trim() || item.date?.trim() || item.created_at?.trim() || "";
  const day = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(source)?.[1];
  if (!day) return false;
  // The hospital publishes calendar dates in India; keep the seven-day window independent of the server timezone.
  const timestamp = Date.parse(`${day}T00:00:00+05:30`);
  if (!Number.isFinite(timestamp) || new Date(timestamp + 330 * 60_000).toISOString().slice(0, 10) !== day) return false;
  const age = now - timestamp;
  return age >= 0 && age < 7 * 24 * 60 * 60_000;
}

export const newsNewBadge = '<span class="news-new-badge" aria-label="New update">NEW</span>';

export function hasNewNewsMedia(data: NewsMediaData, now = Date.now()) {
  return (["press_releases", "media_coverage", "events_csr", "photo_gallery"] as const)
    .some(key => published(data[key]).some(item => isNewNewsItem(item, now)));
}

function card(item: NewsMediaItem, tab: string, now: number) {
  const title = itemTitle(item), image = publicUrl(item.image_url), href = publicUrl(item.article_url), date = dateLabel(item);
  const fresh = isNewNewsItem(item, now);
  const heading = item.heading && item.heading !== title ? `<p class="media-subheading fw-semibold mb-2">${esc(item.heading)}</p>` : "";
  const subheading = item.subheading ? `<p class="media-subheading mb-2">${esc(item.subheading)}</p>` : "";
  const description = item.description ? `<p class="media-description">${esc(item.description)}</p>` : "";
  const read = href ? `<a class="read" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Read article <i class="bi bi-arrow-right" aria-hidden="true"></i></a>` : "";
  const metadata = [
    date ? `<span><b>Date:</b> <time datetime="${esc((item.published_on || item.date || "").slice(0, 10))}">${esc(date)}</time></span>` : "",
    item.publication ? `<span><b>Publication:</b> ${esc(item.publication)}</span>` : tab !== "coverage" ? '<span><b>ARSH Hospital:</b> Gaya, Bihar</span>' : "",
  ].filter(Boolean).join("");
  return `<div class="col-12${tab === "press" ? "" : " d-none"}" data-tab="${tab}"><article class="media-card"><div class="row g-0 align-items-stretch"><div class="${image ? "col-md-8" : "col-12"} p-3 p-md-4"><h3${fresh ? ' class="news-fresh-title"' : ""}>${esc(title)}${fresh ? ` ${newsNewBadge}` : ""}</h3>${heading}${subheading}${description}${read}</div>${image ? `<div class="col-md-4"><img class="media-img" src="${esc(image)}" alt="${esc(title)}" loading="lazy" decoding="async"></div>` : ""}</div>${metadata ? `<div class="media-meta">${metadata}</div>` : ""}</article></div>`;
}

function galleryCard(item: NewsMediaItem, now: number) {
  const title = itemTitle(item), image = publicUrl(item.image_url), href = publicUrl(item.article_url), date = dateLabel(item);
  const fresh = isNewNewsItem(item, now);
  const picture = image ? `<a class="ph" href="${esc(image)}" target="_blank" rel="noopener noreferrer" aria-label="View photo: ${esc(title)}"><img src="${esc(image)}" alt="${esc(item.heading || title)}" loading="lazy" decoding="async"></a>` : '<div class="ph gallery-placeholder" aria-hidden="true"><i class="bi bi-image"></i></div>';
  return `<div class="col"><article class="gcard">${picture}<div class="body"><h3${fresh ? ' class="news-fresh-title"' : ""}>${esc(title)}${fresh ? ` ${newsNewBadge}` : ""}</h3>${item.heading && item.heading !== title ? `<p class="gallery-heading">${esc(item.heading)}</p>` : ""}${item.subheading ? `<span>${esc(item.subheading)}</span>` : ""}${item.description ? `<p class="gallery-description">${esc(item.description)}</p>` : ""}${date ? `<time class="d-block small text-secondary mt-2" datetime="${esc((item.published_on || item.date || "").slice(0, 10))}">${esc(date)}</time>` : ""}${href ? `<a class="read d-inline-flex mt-2" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Read more <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>` : ""}</div></article></div>`;
}

function emptyTab(tab: string, message: string) {
  return `<div class="col-12${tab === "press" ? "" : " d-none"}" data-tab="${tab}"><div class="media-card p-3 p-md-4"><p role="status">${esc(message)}</p></div></div>`;
}

function replaceDiv(body: string, opening: RegExp, replacement: string) {
  const start = opening.exec(body)?.index;
  if (start == null) return body;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = start;
  let depth = 0, token;
  while ((token = tags.exec(body))) {
    depth += token[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return body.slice(0, start) + replacement + body.slice(tags.lastIndex);
  }
  return body;
}

export function renderNewsMediaBody(body: string, data: NewsMediaData, unavailable = false, now = Date.now()) {
  const groups = [
    { key: "press_releases", tab: "press", label: "press releases" },
    { key: "media_coverage", tab: "coverage", label: "media coverage updates" },
    { key: "events_csr", tab: "events", label: "events and CSR updates" },
  ] as const;
  const cards = groups.map(({ key, tab, label }) => published(data[key]).map(item => card(item, tab, now)).join("") || emptyTab(tab, unavailable ? "Updates are temporarily unavailable. Please try again later." : `No ${label} have been published yet.`)).join("");
  let result = replaceDiv(body, /<div\b[^>]*\bid="mediaFeed"[^>]*>/, `<div class="row g-3 g-lg-4" id="mediaFeed" data-api-rendered="true">${cards}</div>`);
  groups.forEach(({ key, tab }) => {
    if (published(data[key]).some(item => isNewNewsItem(item, now))) {
      result = result.replace(new RegExp(`(<button\\b[^>]*\\bdata-tab="${tab}"[^>]*>)([\\s\\S]*?)(</button>)`), `$1$2 ${newsNewBadge}$3`);
    }
  });
  const photos = published(data.photo_gallery).map(item => galleryCard(item, now)).join("");
  result = replaceDiv(result, /<div\b[^>]*\bclass="row row-cols-1 row-cols-md-2 row-cols-lg-4 snap"[^>]*>/, `<div class="row row-cols-1 row-cols-md-2 row-cols-lg-4 snap" data-api-rendered="true">${photos || `<div class="col-12 w-100"><p class="mb-0" role="status">${unavailable ? "Photo gallery is temporarily unavailable. Please try again later." : "No gallery photos have been published yet."}</p></div>`}</div>`);
  return result.replace(/<p class="tpl-note">[\s\S]*?<\/p>/, "");
}

export const newsHighlightCss = `
:is(.source-page-news-media,.source-page-home-v2) .news-new-badge{display:inline-flex;align-items:center;vertical-align:middle;margin-left:7px;padding:4px 7px;border-radius:6px;background:#d7192e;color:#fff;font:800 10px/1.2 Manrope,sans-serif;letter-spacing:.06em;white-space:nowrap;animation:arsh-news-new 3.2s ease-in-out infinite}
:is(.source-page-news-media,.source-page-home-v2) .news-fresh-title{animation:arsh-news-title 3.2s ease-in-out infinite}
@keyframes arsh-news-title{0%,100%{color:#073d78}40%{color:#d7192e}70%{color:#9a5c00}}
@keyframes arsh-news-new{0%,100%{background:#d7192e;box-shadow:0 0 0 0 rgba(215,25,46,.2)}50%{background:#073d78;box-shadow:0 0 0 4px rgba(7,61,120,.08)}}
@media(prefers-reduced-motion:reduce){:is(.source-page-news-media,.source-page-home-v2) :is(.news-new-badge,.news-fresh-title){animation:none!important}}
`;

export const newsMediaCss = `${newsHighlightCss}
.source-page-news-media .media-description,.source-page-news-media .gallery-description{white-space:pre-line;overflow-wrap:anywhere}
.source-page-news-media .media-card h3,.source-page-news-media .gcard h3{overflow-wrap:anywhere}
.source-page-news-media .media-img{display:block;width:100%;height:auto;min-height:0;max-height:none;object-fit:contain;background:#f5f9fc}
.source-page-news-media .gallery .snap{align-items:flex-start}
.source-page-news-media .gcard{height:auto}
.source-page-news-media .gcard .ph{display:block;aspect-ratio:auto;background:#eef7fd}
.source-page-news-media .gcard .ph img{display:block;width:100%;height:auto;object-fit:contain;object-position:center;transform:none}
.source-page-news-media .gcard:hover .ph img{transform:none}
.source-page-news-media .gallery-heading{font-size:.82rem;font-weight:600;color:#073d78;margin:.35rem 0 .2rem}
.source-page-news-media .gallery-description{font-size:.8rem;color:#5f7387;margin:.4rem 0 0}
.source-page-news-media .gcard .gallery-placeholder{display:grid;aspect-ratio:4/3;place-items:center;color:#5f7387;font-size:2.5rem}
.source-page-news-media .media-tabs .nav-link{display:inline-flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px}
.source-page-news-media .media-tabs .news-new-badge{margin-left:0}
`;
