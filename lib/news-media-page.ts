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
  const title = item.title || itemTitle(item), image = publicUrl(item.image_url), href = publicUrl(item.article_url), date = dateLabel(item);
  const fresh = isNewNewsItem(item, now);
  const description = item.description || item.subheading || "";
  const picture = image ? `<a class="ph gallery-photo" href="${esc(image)}" target="_blank" rel="noopener noreferrer" data-gallery-photo data-title="${esc(title)}" data-description="${esc(description)}" data-date="${esc(date)}" aria-label="View photo: ${esc(title)}"><img src="${esc(image)}" alt="${esc(title)}" loading="lazy" decoding="async"><span class="gallery-expand" aria-hidden="true"><i class="bi bi-arrows-fullscreen"></i></span><span class="gallery-view" aria-hidden="true">View photo <i class="bi bi-arrow-up-right"></i></span></a>` : '<div class="ph gallery-placeholder" aria-hidden="true"><i class="bi bi-image"></i></div>';
  return `<article class="gcard">${picture}<div class="body"><div class="gallery-card-meta"><span>ARSH moments</span>${date ? `<time datetime="${esc((item.published_on || item.date || "").slice(0, 10))}">${esc(date)}</time>` : ""}</div><h3${fresh ? ' class="news-fresh-title"' : ""}>${esc(title)}${fresh ? ` ${newsNewBadge}` : ""}</h3>${description ? `<p class="gallery-description">${esc(description)}</p>` : ""}${href ? `<a class="read" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Read more <i class="bi bi-arrow-right" aria-hidden="true"></i></a>` : ""}</div></article>`;
}

function photoGallery(items: NewsMediaItem[], unavailable: boolean, now: number) {
  const photos = published(items), imageCount = photos.filter(item => publicUrl(item.image_url)).length;
  return `<section class="section gallery" id="gallery" aria-labelledby="gallery-title"><div class="wrap"><div class="gallery-heading"><div><div class="kicker">Photo gallery</div><h2 class="title" id="gallery-title">Health camps &amp; hospital events</h2><p>A closer look at life at ARSH, our people and our community.</p></div>${imageCount ? `<span class="gallery-count"><i class="bi bi-images" aria-hidden="true"></i> ${imageCount} ${imageCount === 1 ? "photo" : "photos"}</span>` : ""}</div>${photos.length ? `<p class="gallery-hint"><i class="bi bi-arrows-fullscreen" aria-hidden="true"></i> Select a photo to view it in full.</p><div class="gallery-grid" data-api-rendered="true">${photos.map(item => galleryCard(item, now)).join("")}</div>` : `<div class="gallery-empty" role="status"><i class="bi bi-images" aria-hidden="true"></i><h3>${unavailable ? "Photos will be back soon" : "More moments coming soon"}</h3><p>${unavailable ? "The photo gallery is temporarily unavailable. Please try again later." : "Visit again for photos from our health camps and hospital events."}</p></div>`}</div></section>
  <dialog class="gallery-lightbox" id="galleryLightbox" aria-labelledby="galleryLightboxTitle"><div class="gallery-lightbox-shell"><div class="gallery-lightbox-toolbar"><span class="gallery-lightbox-counter" aria-live="polite"></span><button type="button" class="gallery-lightbox-close" aria-label="Close photo viewer"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div><div class="gallery-lightbox-stage"><button type="button" class="gallery-lightbox-prev" aria-label="Previous photo"><i class="bi bi-chevron-left" aria-hidden="true"></i></button><img class="gallery-lightbox-image" alt=""><button type="button" class="gallery-lightbox-next" aria-label="Next photo"><i class="bi bi-chevron-right" aria-hidden="true"></i></button></div><div class="gallery-lightbox-caption"><div><h3 id="galleryLightboxTitle"></h3><p class="gallery-lightbox-description"></p></div><span class="gallery-lightbox-date"></span></div></div></dialog>`;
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
  result = result.replace(/<section\b[^>]*\bid="gallery"[^>]*>[\s\S]*?<\/section>/, photoGallery(data.photo_gallery || [], unavailable, now));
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
.source-page-news-media .media-img{display:block;width:100%;height:100%;min-height:170px;max-height:240px;object-fit:contain;background:#f5f9fc}
.source-page-news-media .gallery .snap{align-items:flex-start}
.source-page-news-media .gcard{height:auto}
.source-page-news-media .gcard .ph{display:block;aspect-ratio:auto;background:#eef7fd}
.source-page-news-media .gcard .ph img{display:block;width:100%;height:auto;object-fit:contain;object-position:center;transform:none}
.source-page-news-media .gcard:hover .ph img{transform:none}
.source-page-news-media .gallery-description{font-size:.8rem;color:#5f7387;margin:.4rem 0 0}
.source-page-news-media .gcard .gallery-placeholder{display:grid;aspect-ratio:4/3;place-items:center;color:#5f7387;font-size:2.5rem}
.source-page-news-media .media-tabs .nav-link{display:inline-flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px}
.source-page-news-media .media-tabs .news-new-badge{margin-left:0}

.source-page-news-media .gallery{background:#f5f8fc;border-top:1px solid #e1e9f3}
.source-page-news-media .gallery-heading{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:18px}
.source-page-news-media .gallery-heading .title{margin:12px 0;color:#073d78;font-size:clamp(28px,3vw,42px);line-height:1.25;letter-spacing:-.025em}
.source-page-news-media .gallery-heading p{color:#5f7387;margin:0;max-width:620px;font-size:16px;line-height:1.65}
.source-page-news-media .gallery-count{flex:none;display:inline-flex;align-items:center;gap:9px;border:1px solid #d9e4f2;padding:10px 16px;background:#fff;color:#305293;border-radius:999px;font-size:14px;font-weight:700}
.source-page-news-media .gallery-hint{display:flex;align-items:center;gap:8px;margin:0 0 26px;font-size:13px;color:#65778d}
.source-page-news-media .gallery-grid{columns:3;column-gap:24px}
.source-page-news-media .gallery-grid .gcard{display:inline-block;width:100%;break-inside:avoid;margin:0 0 24px;border:1px solid #dce6f1;border-radius:20px;box-shadow:0 6px 22px rgba(7,61,120,.045);transition:box-shadow .25s,border-color .25s,transform .25s;overflow:hidden;vertical-align:top}
.source-page-news-media .gallery-grid .gcard:hover{transform:translateY(-3px);border-color:#adc5e4;box-shadow:0 14px 32px rgba(7,61,120,.11)}
.source-page-news-media .gallery-grid .ph{position:relative;display:block;background:#eaf0f8;overflow:hidden}
.source-page-news-media .gallery-grid .ph img{display:block;width:100%;height:auto;object-fit:contain;transform:none}
.source-page-news-media .gallery-expand{position:absolute;right:14px;top:14px;display:grid;place-items:center;width:36px;height:36px;background:rgba(255,255,255,.94);border:1px solid rgba(7,61,120,.12);border-radius:50%;color:#073d78;box-shadow:0 3px 12px rgba(0,0,0,.06)}
.source-page-news-media .gallery-view{position:absolute;bottom:14px;left:14px;display:inline-flex;gap:10px;align-items:center;background:#fff;color:#073d78;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:700;opacity:0;transform:translateY(4px);transition:opacity .2s,transform .2s}
.source-page-news-media .gallery-photo:hover .gallery-view,.source-page-news-media .gallery-photo:focus-visible .gallery-view{opacity:1;transform:none}
.source-page-news-media .gallery-photo:focus-visible{outline:3px solid #de343a;outline-offset:-4px}
.source-page-news-media .gallery-grid .body{padding:20px 22px 22px;border-top:1px solid #edf1f6}
.source-page-news-media .gallery-card-meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:11px;letter-spacing:.035em;margin-bottom:10px;color:#768598}
.source-page-news-media .gallery-card-meta>span{color:#b12e38;font-weight:700;text-transform:uppercase}
.source-page-news-media .gallery-grid h3{font-size:18px;line-height:1.5;color:#073d78;margin:0;font-weight:700}
.source-page-news-media .gallery-grid .gallery-description{font-size:14px;line-height:1.7;margin:9px 0 0;color:#5f7387}
.source-page-news-media .gallery-grid .read{display:inline-flex;gap:8px;align-items:center;margin-top:14px;font-size:13px;font-weight:700;color:#305293}
.source-page-news-media .gallery-grid:has(>.gcard:nth-child(2):last-child){columns:2}
.source-page-news-media .gallery-grid:has(>.gcard:only-child){columns:1;max-width:1100px;margin-inline:auto}
.source-page-news-media .gallery-grid>.gcard:only-child{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.source-page-news-media .gallery-grid>.gcard:only-child .ph{height:440px}
.source-page-news-media .gallery-grid>.gcard:only-child .ph img{height:100%;object-fit:contain}
.source-page-news-media .gallery-grid>.gcard:only-child .body{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:36px;border-top:0;border-left:1px solid #edf1f6}
.source-page-news-media .gallery-grid>.gcard:only-child h3{font-size:24px}
.source-page-news-media .gallery-empty{padding:50px 24px;text-align:center;background:#fff;border:1px dashed #cad8e8;border-radius:20px;color:#5f7387}
.source-page-news-media .gallery-empty>i{display:block;font-size:36px;color:#305293;margin-bottom:16px}
.source-page-news-media .gallery-empty h3{font-size:22px;color:#073d78}
.source-page-news-media .gallery-empty p{margin:10px auto 0;max-width:460px}
.source-page-news-media .gallery-lightbox{width:min(1120px,calc(100vw - 48px));max-width:none;max-height:calc(100dvh - 40px);padding:0;border:1px solid #dce6f1;border-radius:20px;background:#fff;color:#073d78;overflow:auto;box-shadow:0 32px 100px rgba(0,0,0,.3)}
.source-page-news-media .gallery-lightbox::backdrop{background:rgba(3,15,31,.86);backdrop-filter:blur(5px)}
.source-page-news-media .gallery-lightbox-toolbar{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid #e5ecf4}
.source-page-news-media .gallery-lightbox-counter{font-size:13px;font-weight:700;color:#64778e}
.source-page-news-media .gallery-lightbox button{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid #dce6f1;background:#fff;color:#073d78;cursor:pointer;flex:none}
.source-page-news-media .gallery-lightbox button:hover{background:#305293;color:#fff;border-color:#305293}
.source-page-news-media .gallery-lightbox button[hidden]{display:none}
.source-page-news-media .gallery-lightbox button:focus-visible{outline:3px solid #de343a;outline-offset:3px}
.source-page-news-media .gallery-lightbox-stage{position:relative;display:flex;align-items:center;justify-content:center;min-height:160px;background:#f0f4f8;padding:12px 64px}
.source-page-news-media .gallery-lightbox-image{display:block;max-width:100%;width:auto;height:auto;max-height:calc(100dvh - 270px);object-fit:contain}
.source-page-news-media .gallery-lightbox-prev,.source-page-news-media .gallery-lightbox-next{position:absolute;top:50%;transform:translateY(-50%);z-index:1}
.source-page-news-media .gallery-lightbox-prev{left:12px}.source-page-news-media .gallery-lightbox-next{right:12px}
.source-page-news-media .gallery-lightbox-caption{display:flex;justify-content:space-between;gap:24px;padding:20px 24px}
.source-page-news-media .gallery-lightbox-caption h3{font-size:18px;line-height:1.5;margin:0;overflow-wrap:anywhere}
.source-page-news-media .gallery-lightbox-caption p{font-size:14px;line-height:1.65;color:#5f7387;margin:6px 0 0;white-space:pre-line;overflow-wrap:anywhere}
.source-page-news-media .gallery-lightbox-date{font-size:12px;color:#64778e;white-space:nowrap}
@media(max-width:991.98px){.source-page-news-media .gallery-grid{columns:2;column-gap:20px}}
@media(max-width:575.98px){.source-page-news-media .gallery-grid{columns:1}.source-page-news-media .gallery-heading{align-items:flex-start;flex-direction:column;gap:14px}.source-page-news-media .gallery-heading p{font-size:14px}.source-page-news-media .gallery-grid .gcard{margin-bottom:20px}.source-page-news-media .gallery-view{opacity:1;transform:none}.source-page-news-media .gallery-lightbox{width:calc(100vw - 20px);max-height:calc(100dvh - 24px);border-radius:14px}.source-page-news-media .gallery-lightbox-stage{padding:8px 42px}.source-page-news-media .gallery-lightbox button{width:34px;height:34px}.source-page-news-media .gallery-lightbox-prev{left:4px}.source-page-news-media .gallery-lightbox-next{right:4px}.source-page-news-media .gallery-lightbox-caption{flex-direction:column;gap:8px;padding:16px}.source-page-news-media .gallery-lightbox-toolbar{padding:8px 12px}.source-page-news-media .gallery-lightbox-image{max-height:calc(100dvh - 300px)}}
@media(prefers-reduced-motion:reduce){.source-page-news-media .gallery-grid .gcard,.source-page-news-media .gallery-view{transition:none;transform:none}}
@media(max-width:575.98px){.source-page-news-media .gallery-grid:has(>.gcard:nth-child(2):last-child){columns:1}.source-page-news-media .gallery-grid>.gcard:only-child{display:block}.source-page-news-media .gallery-grid>.gcard:only-child .ph{height:auto}.source-page-news-media .gallery-grid>.gcard:only-child .ph img{height:auto}.source-page-news-media .gallery-grid>.gcard:only-child .body{padding:20px 22px;border-left:0;border-top:1px solid #edf1f6}.source-page-news-media .gallery-grid>.gcard:only-child h3{font-size:18px}}
`;
