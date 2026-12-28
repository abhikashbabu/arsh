import { doctorLabel } from "@/public/page-scripts/doctor-label.js";
import { orderDoctors } from "@/public/page-scripts/display-order.js";
import type { Metadata } from "next";
import { getCi4 } from "@/lib/server-page-data";
import { patientStoryCard } from "@/lib/patient-story-card";
import { doctorBookingUrl } from "@/lib/doctor-profile";

export type SpecialityItem = {
  id: string | number;
  name?: string;
  title?: string;
  description?: string;
  floor?: string;
  slug: string;
  image_url?: string | null;
  icon_url?: string | null;
  content?: Record<string, any> | null;
  seo?: Record<string, any> | null;
};

export type SpecialityDoctor = {
  id: string | number;
  name: string;
  slug: string;
  speciality?: string | null;
  designation?: string | null;
  speciality_id?: string | number;
  qualification?: string;
  experience?: number | string;
  status?: string;
  photo_url?: string | null;
};

export type PatientStory = {
  id: string | number;
  title: string;
  department_id?: string | number;
  department?: { id?: string | number; name?: string; slug?: string } | null;
  department_slug?: string;
  thumbnail_url?: string | null;
  poster_url?: string | null;
  image_url?: string | null;
  video_url?: string;
  video?: string;
  url?: string;
  youtube_url?: string;
  youtube_id?: string;
  video_id?: string;
  video_source?: string;
  thumbnail?: string;
  video_mime?: string;
  is_published?: boolean | number | string;
};

export async function getSpeciality(slug: string): Promise<SpecialityItem | null> {
  try {
    const item = await getCi4(`specialities/${encodeURIComponent(slug)}`);
    return item && typeof item === "object" ? item as SpecialityItem : null;
  } catch {
    return null;
  }
}

export async function getSpecialityList(): Promise<SpecialityItem[]> {
  try {
    const data = await getCi4("specialities");
    return Array.isArray(data) ? data as SpecialityItem[] : [];
  } catch {
    return [];
  }
}

export type SpecialityConcerns = { items: string[]; unavailable: boolean };

export async function getSpecialityConcerns(specialityId: string | number): Promise<SpecialityConcerns> {
  try {
    const data = await getCi4(`specialities/${encodeURIComponent(String(specialityId))}/concerns`);
    if (!data || String(data.speciality_id) !== String(specialityId) || !Array.isArray(data.concerns)) return { items: [], unavailable: true };
    const items = data.concerns.filter((value: unknown): value is string => typeof value === "string").map((value: string) => value.trim()).filter(Boolean);
    return { items: [...new Set<string>(items)], unavailable: false };
  } catch {
    return { items: [], unavailable: true };
  }
}

export async function getSpecialityDoctors(specialityId: string | number): Promise<SpecialityDoctor[]> {
  try {
    const data = await getCi4(`doctors?speciality_id=${encodeURIComponent(String(specialityId))}&per_page=100&page=1`);
    return Array.isArray(data) ? orderDoctors(data as SpecialityDoctor[]) : [];
  } catch {
    return [];
  }
}

function slugKey(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").replace(/^\d+-/, "");
}

export async function getRelevantPatientStories(specialitySlug: string, specialityId: string | number): Promise<PatientStory[]> {
  try {
    const data = await getCi4("patient-stories");
    return Array.isArray(data)
      ? (data as PatientStory[]).filter(story => {
        const departmentId = story.department?.id ?? story.department_id;
        const departmentSlug = story.department?.slug || story.department_slug || "";
        const departmentName = story.department?.name || "";
        const slugMatch = departmentSlug ? slugKey(departmentSlug) === slugKey(specialitySlug) : false;
        const nameMatch = departmentName ? slugKey(departmentName) === slugKey(specialitySlug) : false;
        const idMatch = departmentId != null && String(departmentId) === String(specialityId);
        return story.is_published !== false && story.is_published !== 0 && story.is_published !== "0" && (slugMatch || nameMatch || idMatch);
      })
      : [];
  } catch {
    return [];
  }
}

export function specialityMetadata(item: SpecialityItem | null): Metadata {
  if (!item) return { title: "Speciality | ARSH Hospital" };
  const title = item.seo?.seo_title || item.title || item.name || "Speciality";
  const description = item.seo?.meta_description || item.description || "Specialist care at ARSH Super Speciality Hospital, Gaya.";
  return {
    title,
    description,
    alternates: item.seo?.canonical_url ? { canonical: item.seo.canonical_url } : undefined,
    robots: {
      index: item.seo?.robots_index !== "noindex",
      follow: item.seo?.robots_follow !== "nofollow",
    },
    openGraph: { title, description, images: item.image_url ? [item.image_url] : undefined },
  };
}

const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const text = (value: any) => typeof value === "string" || typeof value === "number" ? String(value) : "";
const list = (value: any): any[] => Array.isArray(value) ? value : [];
const field = (item: any, ...keys: string[]) => {
  for (const key of keys) {
    const result = text(item?.[key]);
    if (result.trim()) return result;
  }
  return "";
};
const titleOf = (item: SpecialityItem) => item.title || item.name || "Speciality";
const paragraphs = (value: string) => value.split(/\n\s*\n/).map(line => `<p>${esc(line)}</p>`).join("");

function specialityFallback(item: SpecialityItem) {
  const name = titleOf(item);
  const intro = item.description || `Specialist consultations and care planning for ${name.toLowerCase()} at ARSH Super Speciality Hospital, Gaya.`;
  return {
    banner: { heading: name, subheading: intro, points: ["Specialist consultation", "Individual care planning"] },
    highlights: ["Specialist consultation", "Assessment and diagnosis", "Individual care planning", "Follow-up support"],
    arsh: { title: `${name} care at ARSH Hospital`, description: intro, items: [{ title: "Consultation", subtitle: "Discuss your symptoms, medical history and concerns with the care team." }, { title: "Assessment", subtitle: "The clinician reviews findings and recommends next steps for your needs." }, { title: "Care planning", subtitle: "Understand suitable treatment options and follow-up." }] },
    hospital_facilities: { title: `Hospital support for ${name}`, description: "Hospital teams can help coordinate appointments, assessment and care when needed.", items: [{ title: "Emergency support", subtitle: "Urgent medical concerns can be assessed by the hospital team." }, { title: "Diagnostic coordination", subtitle: "Investigations are advised by the treating clinician." }, { title: "Inpatient care", subtitle: "Hospital care and monitoring when admission is recommended." }, { title: "Patient assistance", subtitle: "Help with appointments and care coordination." }] },
    what_we_treat: { title: `${name} concerns we assess`, description: `A specialist can assess symptoms and concerns related to ${name.toLowerCase()} and recommend appropriate next steps.`, items: [{ title: "New or persistent symptoms", subtitle: "Assessment of symptoms that are affecting daily life." }, { title: "Ongoing health concerns", subtitle: "Review of existing conditions and previous treatment." }, { title: "Diagnostic questions", subtitle: "Guidance on investigations when clinically appropriate." }] },
    why_choose: { title: `Care for ${name} at ARSH`, description: "Patients receive an individual assessment, an explanation of findings and guidance on appropriate care and follow-up." },
    services: { title: `${name} services`, description: "Care is planned according to each patient's symptoms, medical history and clinical findings.", items: [{ title: "Specialist consultation", subtitle: `Discuss your ${name.toLowerCase()} concerns with the care team.` }, { title: "Assessment and guidance", subtitle: "Understand recommended evaluations and next steps." }, { title: "Follow-up planning", subtitle: "Review progress and care needs over time." }] },
    approach: { title: "A clear path to care", description: "The care team explains each step and supports informed decisions.", items: [{ title: "Listen and assess", subtitle: "Review symptoms, history and health concerns." }, { title: "Evaluate", subtitle: "Review findings and arrange tests when needed." }, { title: "Discuss options", subtitle: "Explain suitable treatment choices and next steps." }, { title: "Follow up", subtitle: "Review progress and adjust the care plan as needed." }] },
    faqs: [{ q: `When should I consult a ${name.toLowerCase()} specialist?`, a: "Consult a clinician for persistent, worsening or concerning symptoms, or if a health issue is affecting daily activities." }, { q: "What should I bring to my appointment?", a: "Bring previous prescriptions, investigation reports, a list of medicines and a brief history of your symptoms." }, { q: "Will I need tests?", a: "Your clinician will decide whether tests are needed based on your symptoms and examination." }],
  };
}

function mergeApiContent(fallback: any, fromApi: any): any {
  if (Array.isArray(fallback)) return Array.isArray(fromApi) && fromApi.length ? fromApi : fallback;
  if (fallback && typeof fallback === "object") {
    const source = fromApi && typeof fromApi === "object" && !Array.isArray(fromApi) ? fromApi : {};
    const merged: Record<string, any> = { ...fallback };
    for (const [key, fallbackValue] of Object.entries(fallback)) {
      merged[key] = mergeApiContent(fallbackValue, source[key]);
    }
    for (const [key, apiValue] of Object.entries(source)) {
      if (!(key in merged) && apiValue != null && apiValue !== "") merged[key] = apiValue;
    }
    return merged;
  }
  if (fromApi != null && fromApi !== "") return fromApi;
  return fallback;
}

function sectionById(html: string, id: string, replacement: string) {
  const opening = new RegExp(`<section\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>`, "i").exec(html);
  if (!opening) return html;
  const tags = /<section\b[^>]*>|<\/section\s*>/gi;
  tags.lastIndex = opening.index;
  let depth = 0, match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, opening.index) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

function sectionByClass(html: string, className: string, replacement: string) {
  const opening = new RegExp(`<section\\b(?=[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`, "i").exec(html);
  if (!opening) return html;
  const tags = /<section\b[^>]*>|<\/section\s*>/gi;
  tags.lastIndex = opening.index;
  let depth = 0, match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, opening.index) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

function sectionHeading(data: any, kicker: string, kickerWidth = "col-lg-7", descriptionWidth = "col-lg-5") {
  const heading = field(data, "title", "heading") || kicker;
  const description = field(data, "description", "content");
  return `<div class="row g-3 align-items-end mb-4"><div class="${kickerWidth}"><div class="kicker">${esc(kicker)}</div><h2 class="title">${esc(heading)}</h2></div>${description ? `<div class="${descriptionWidth} lead-sm">${paragraphs(description)}</div>` : ""}</div>`;
}

function apiIconMarkup(item: any, size: number, fallback = "") {
  const url = field(item, "icon_url").trim();
  if (url) return `<img class="api-icon-image" src="${esc(url)}" alt="" width="${size}" height="${size}" loading="lazy">`;
  const icon = (field(item, "icon_class", "icon") || fallback).trim();
  if (!icon) return "";
  if (/^(https?:\/\/|\/)/i.test(icon)) return `<img class="api-icon-image" src="${esc(icon)}" alt="" width="${size}" height="${size}" loading="lazy">`;
  const name = icon.replace(/^bi\s+/, "");
  return `<i class="bi ${esc(name.startsWith("bi-") ? name : `bi-${name}`)} api-icon-glyph" aria-hidden="true"></i>`;
}

function iconMarkup(item: any, extraClass = "") {
  return `<span class="ico ${extraClass}">${apiIconMarkup(item, 32, "bi-heart-pulse")}</span>`;
}

function renderOverview(data: any, item: SpecialityItem) {
  const name = item.name || titleOf(item);
  const heading = field(data, "title", "heading") || `${name} care at ARSH Hospital`;
  const description = field(data, "description", "content");
  const cards = list(data?.items).map(entry => `<div class="col-sm-6 col-xl-3"><article class="card-p p-3 d-flex gap-3">${iconMarkup(entry)}<div><h3>${esc(field(entry, "title", "name", "heading"))}</h3>${field(entry, "subtitle", "description", "content") ? `<p>${esc(field(entry, "subtitle", "description", "content"))}</p>` : ""}</div></article></div>`).join("");
  return `<section class="section" id="overview"><div class="wrap"><div class="row g-4 g-xl-5"><div class="col-lg-5"><div class="kicker">${esc(name)} at ARSH, Gaya</div><h2 class="title">${esc(heading)}</h2></div><div class="col-lg-7 text-secondary">${paragraphs(description)}</div></div>${cards ? `<div class="row g-3 mt-3">${cards}</div>` : ""}</div></section>`;
}

function genericSection(id: string, data: any, kicker: string, classes = "section") {
  const items = list(data?.items);
  if (!field(data, "title", "heading") && !field(data, "description", "content") && !items.length) return "";
  if (id === "approach") {
    const steps = items.map((entry, index) => `<div class="col"><div class="card-p p-4"><div class="step-no">${index + 1}</div><h3>${esc(field(entry, "title", "name", "heading"))}</h3>${field(entry, "subtitle", "description", "content") ? `<p>${esc(field(entry, "subtitle", "description", "content"))}</p>` : ""}</div></div>`).join("");
    return `<section class="section" id="approach"><div class="wrap">${sectionHeading(data, kicker)}${steps ? `<div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">${steps}</div>` : ""}</div></section>`;
  }
  if (id === "conditions") {
    const cards = items.map(entry => `<div class="col"><article class="card-p p-4 d-flex gap-3">${iconMarkup(entry)}<div><h3>${esc(field(entry, "title", "name", "heading"))}</h3>${field(entry, "subtitle", "description", "content") ? `<p>${esc(field(entry, "subtitle", "description", "content"))}</p>` : ""}</div></article></div>`).join("");
    return `<section class="${classes}" id="${id}"><div class="wrap">${sectionHeading(data, kicker)}${cards ? `<div class="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">${cards}</div>` : ""}</div></section>`;
  }
  if (id === "treatments") {
    const cards = items.map(entry => `<div class="col"><article class="card-p p-3 p-md-4 d-flex flex-column">${iconMarkup(entry, "mb-3")}<h3>${esc(field(entry, "title", "name", "heading"))}</h3>${field(entry, "subtitle", "description", "content") ? `<p>${esc(field(entry, "subtitle", "description", "content"))}</p>` : ""}<a class="link-sm mt-auto pt-2" href="${esc(field(entry, "link") || "#contact")}">${esc(field(entry, "button_label") || "Learn more")} <i class="bi bi-arrow-right"></i></a></article></div>`).join("");
    return `<section class="${classes}" id="${id}"><div class="wrap">${sectionHeading(data, kicker)}${cards ? `<div class="row row-cols-2 row-cols-md-3 row-cols-xl-4 snap">${cards}</div>` : ""}</div></section>`;
  }
  const cards = items.map(entry => `<div class="col"><article class="card-p p-4 h-100">${iconMarkup(entry, "mb-3")}<h3>${esc(field(entry, "title", "name", "heading"))}</h3>${field(entry, "subtitle", "description", "content") ? `<p>${esc(field(entry, "subtitle", "description", "content"))}</p>` : ""}</article></div>`).join("");
  return `<section class="${classes}" id="${id}"><div class="wrap">${sectionHeading(data, kicker)}${cards ? `<div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">${cards}</div>` : ""}</div></section>`;
}

function renderBanner(banner: any, item: SpecialityItem) {
  const name = titleOf(item);
  const heading = field(banner, "heading", "title") || name;
  const subheading = field(banner, "subheading", "description") || item.description || `Specialist care at ARSH Super Speciality Hospital, Gaya.`;
  const image = field(banner, "image_url") || item.image_url || "";
  const alt = field(banner, "alt") || heading;
  const points = list(banner?.points).map(point => `<span><i class="bi bi-check-circle-fill"></i>${esc(field(point, "title", "name", "text") || point)}</span>`).join("");
  return `<section class="page-hero speciality-banner${image ? " speciality-banner--image" : ""}">${image ? `<div class="speciality-banner-media" aria-hidden="true"><img src="${esc(image)}" alt="${esc(alt)}" loading="eager" fetchpriority="high" decoding="async"></div>` : ""}<div class="wrap"><div class="speciality-banner-content"><span class="hero-tag"><i class="bi bi-heart-pulse-fill"></i> ARSH Hospital · Gaya</span><h1>${esc(heading)}</h1><p class="lead">${esc(subheading)}</p><div class="d-flex flex-wrap gap-2 gap-md-3"><a class="btn btn-arsh" href="/book-appointment?speciality_id=${encodeURIComponent(String(item.id))}"><i class="bi bi-calendar2-check me-2"></i>Book an appointment</a><a class="btn btn-ghost" href="tel:+917321831111"><i class="bi bi-telephone me-2"></i>Call the hospital</a></div>${points ? `<div class="hero-points">${points}</div>` : ""}</div></div></section>`;
}

function renderHighlights(items: any[]) {
  if (!items.length) return "";
  return `<div class="band speciality-highlights"><div class="wrap"><div class="row row-cols-2 row-cols-lg-4 g-0">${items.map((item, index) => {
    const label = field(item, "title", "name", "text", "label") || text(item);
    const icon = apiIconMarkup(item, 42);
    const number = (field(item, "number", "value") || String(index + 1)).padStart(2, "0");
    const marker = icon || `<span class="highlight-number" aria-hidden="true">${esc(number)}</span>`;
    return `<div class="col"><div class="it${icon ? " it--icon" : " it--number"}">${marker}<span class="highlight-label">${esc(label)}</span></div></div>`;
  }).join("")}</div></div></div>`;
}

function replaceHighlightsBand(html: string, replacement: string) {
  const opening = /<div\b(?=[^>]*\bclass=["'][^"']*\bband\b[^"']*["'])[^>]*>/i.exec(html);
  if (!opening) return html;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = opening.index;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (!depth) return html.slice(0, opening.index) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

export const specialityHighlightsCss = `
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;min-height:500px;padding:clamp(48px,6vw,88px) 0;background:linear-gradient(120deg,#082b53,#124d82);color:#fff}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner-media{position:absolute;inset:0;z-index:-2;pointer-events:none}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner-media img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;object-position:center}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner--image::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.82),rgba(0,0,0,.66) 52%,rgba(0,0,0,.3)),linear-gradient(0deg,rgba(0,0,0,.32),rgba(0,0,0,.08))}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner>.wrap{position:relative;width:calc(100% - 40px);padding-inline:0}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner-content{max-width:850px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner h1{color:#fff;font-size:clamp(32px,3.8vw,60px);line-height:1.12;text-wrap:balance;margin:0 0 20px;text-shadow:0 2px 14px rgba(0,0,0,.25)}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .lead{color:#f0f4f8;max-width:720px;font-size:clamp(16px,1.3vw,20px);line-height:1.65;margin-bottom:28px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .hero-tag{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);color:#fff;backdrop-filter:blur(4px)}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .btn-ghost{background:rgba(0,0,0,.24);border-color:rgba(255,255,255,.65);color:#fff}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .btn-ghost:hover{background:#fff;color:#073d78}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .hero-points{color:#fff;gap:16px 28px;margin-top:28px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .hero-points i{color:#ff9aa7}
@media(min-width:992px){.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner>.wrap{width:calc(100% - var(--site-content-inset,80px) - var(--site-content-inset,80px))}}
@media(max-width:575.98px){.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner{min-height:460px;padding:44px 0}.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner--image::before{background:linear-gradient(90deg,rgba(0,0,0,.76),rgba(0,0,0,.6)),linear-gradient(0deg,rgba(0,0,0,.3),transparent)}.source-page-orthopedic-doctor-in-gaya-bihar .speciality-banner .hero-points{font-size:14px;gap:14px}}
.speciality-highlights{background:#31528e}
.speciality-highlights .col{border-right:1px solid rgba(255,255,255,.14)}
.speciality-highlights .col:last-child{border-right:0}
.speciality-highlights .it{height:100%;min-height:116px;padding:24px 22px}
.speciality-highlights .it--number{flex-direction:column;align-items:flex-start;justify-content:center;gap:6px}
.speciality-highlights .highlight-number{font-size:32px;line-height:1.1;font-weight:800;color:#fff;font-variant-numeric:tabular-nums}
.speciality-highlights .highlight-label{font-size:13px;line-height:1.5;font-weight:400;color:#c4d6e9}
.speciality-highlights .it--icon .highlight-label{font-size:.86rem;font-weight:600}
.speciality-highlights .it img{width:42px;height:42px;object-fit:contain;flex:none;filter:none}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-card{display:flex;flex-direction:column;border-radius:22px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-card .doc-ph{position:relative;flex:none;height:230px;aspect-ratio:auto;padding:0 12px;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.25),transparent 65%),#305293;border-bottom:4px solid #dd9b39}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-card .doc-ph img{display:block;object-fit:contain!important;object-position:center bottom;transform:none!important}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-body{display:flex;flex:1;flex-direction:column;min-width:0;padding:18px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-body h3{font-size:16.5px;line-height:1.4;color:#073d78;margin:0 0 5px;overflow-wrap:anywhere}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-body .doctor-role{color:#305293;font-size:13px;line-height:1.5;font-weight:600;margin:0 0 9px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-body .doctor-qualification{color:#5b7086;font-size:13px;line-height:1.6;margin:0 0 12px;overflow-wrap:anywhere}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-body .doctor-experience{color:#5b7086;font-size:12px;line-height:1.5;margin:0 0 12px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions{display:flex;align-items:stretch;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:14px}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions a{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:38px;padding:9px 10px;border-radius:999px;font-size:12px;line-height:1.4;font-weight:700;text-decoration:none;text-align:center;white-space:normal;overflow-wrap:anywhere}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions .doctor-book{background:#eaf2fb;color:#073d78}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions .doctor-profile-link{background:#fff3f4;color:#d7192e}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions .doctor-book:hover{background:#073d78;color:#fff}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions .doctor-profile-link:hover{background:#d7192e;color:#fff}
.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions a:focus-visible{outline:3px solid #073d78;outline-offset:3px}
@media(max-width:767.98px){.source-page-orthopedic-doctor-in-gaya-bihar .doc-row{--bs-gutter-x:0;column-gap:16px;margin-inline:0}.source-page-orthopedic-doctor-in-gaya-bihar .doc-row>.col{flex:0 0 100%;width:100%;max-width:none}}
@media(max-width:575.98px){.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-card .doc-ph{height:240px}}
@media(max-width:359.98px){.source-page-orthopedic-doctor-in-gaya-bihar .speciality-doctor-actions{display:grid;grid-template-columns:1fr}}
@media(max-width:991.98px){.speciality-highlights .col:nth-child(2n){border-right:0}.speciality-highlights .col:nth-child(n+3){border-top:1px solid rgba(255,255,255,.14)}}
@media(max-width:575.98px){.speciality-highlights .it{padding:20px 14px;min-height:108px}.speciality-highlights .highlight-number{font-size:28px}}
`;

function renderFaqs(faqs: any[], item: SpecialityItem) {
  if (!faqs.length) return "";
  const name = item.name || titleOf(item);
  return `<section class="section pt-0" id="faq"><div class="wrap"><div class="row g-4 g-xl-5"><div class="col-lg-4"><div class="kicker">Patient questions</div><h2 class="title mb-3">${esc(name)} FAQs: ARSH Hospital, Gaya</h2><p class="lead-sm">For a diagnosis and personalised advice, please consult a qualified ${esc(name.toLowerCase())} specialist.</p></div><div class="col-lg-8"><div class="accordion" id="specialityFaq">${faqs.map((faq, i) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button ${i ? "collapsed" : ""}" type="button" data-bs-toggle="collapse" data-bs-target="#specialityFaq${i}" aria-expanded="${i ? "false" : "true"}">${esc(field(faq, "q", "question", "title", "name"))}<span class="acc-ic" aria-hidden="true"><i class="bi bi-plus-lg"></i><i class="bi bi-dash-lg"></i></span></button></h3><div id="specialityFaq${i}" class="accordion-collapse collapse ${i ? "" : "show"}" data-bs-parent="#specialityFaq"><div class="accordion-body">${esc(field(faq, "a", "answer", "description", "content"))}</div></div></div>`).join("")}</div></div></div></div></section>`;
}

function renderDoctors(doctors: SpecialityDoctor[], item: SpecialityItem) {
  if (!doctors.length) return "";
  const title = titleOf(item);
  const doctorCards = doctors.map(doctor => {
    const label = doctorLabel(doctor), qualification = doctor.qualification?.trim(), experience = Number(doctor.experience);
    const bookingUrl = doctorBookingUrl({ ...doctor, speciality_id: doctor.speciality_id ?? item.id });
    return `<div class="col"><article class="card-p doctor-card speciality-doctor-card"><div class="doc-ph"><img class="doctor-photo" src="${esc(doctor.photo_url || "/images/doctor-placeholder.svg")}" alt="${esc(doctor.name)}" loading="lazy"></div><div class="speciality-doctor-body"><h3>${esc(doctor.name)}</h3>${label ? `<p class="doctor-role">${esc(label)}</p>` : ""}${qualification ? `<p class="doctor-qualification">${esc(qualification)}</p>` : ""}${Number.isFinite(experience) && experience > 0 ? `<p class="doctor-experience"><i class="bi bi-award me-1" aria-hidden="true"></i>${esc(experience)} years of experience</p>` : ""}<div class="speciality-doctor-actions"><a class="doctor-book" href="${esc(bookingUrl)}">Book Appointment</a><a class="doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View Profile <i class="bi bi-arrow-right" aria-hidden="true"></i></a></div></div></article></div>`;
  }).join("");
  const body = doctorCards;
  return `<section class="section" id="doctors"><div class="wrap"><div class="d-flex justify-content-between align-items-end mb-4 gap-3"><div><div class="kicker">Meet the team</div><h2 class="title">Meet Our ${esc(title)} Doctors in Gaya</h2></div><a class="fw-semibold small d-none d-sm-inline text-nowrap" href="/doctors?speciality_id=${encodeURIComponent(String(item.id))}">All doctors <i class="bi bi-arrow-right"></i></a></div><div class="cx"><button class="cx-btn prev" aria-label="Previous"><i class="bi bi-chevron-left"></i></button><div class="row row-cols-2 row-cols-lg-3 snap doc-row">${body}</div><button class="cx-btn next" aria-label="Next"><i class="bi bi-chevron-right"></i></button></div></div></section>`;
}

function renderPatientStories(stories: PatientStory[], item: SpecialityItem) {
  const cards = stories.map(story => patientStoryCard(story, story.department?.name || titleOf(item))).join("");
  const body = cards || `<div class="col-12"><div class="card-p p-4"><p class="text-secondary mb-0">No patient stories are published for ${esc(titleOf(item))} yet.</p></div></div>`;
  return `<section class="section soft-bg pt-5" id="testimonials"><div class="wrap"><div class="d-flex justify-content-between align-items-end mb-4"><div><div class="kicker">Patient stories</div><h2 class="title">What Our ${esc(titleOf(item))} Patients in Gaya Say</h2></div><a class="fw-semibold small d-none d-sm-inline text-nowrap" href="/patient-stories">View all videos <i class="bi bi-arrow-right"></i></a></div><div class="cx"><button class="cx-btn prev" aria-label="Previous"><i class="bi bi-chevron-left"></i></button><div class="row row-cols-2 row-cols-lg-4 snap">${body}</div><button class="cx-btn next" aria-label="Next"><i class="bi bi-chevron-right"></i></button></div></div></section>`;
}

function updateConsultationSection(body: string, item: SpecialityItem, concerns: SpecialityConcerns) {
  const name = titleOf(item).trim(), article = /^[aeiou]/i.test(name) ? "an" : "a";
  const hasConcerns = concerns.items.length > 0;
  const help = concerns.unavailable ? "Concerns are temporarily unavailable. Please describe your concern in the message below." : "Please describe your concern in the message below.";
  return body.replace(/<section\b(?=[^>]*\bid="contact")[^>]*>[\s\S]*?<\/section>/i, section => section
    .replace(/(<h2\b[^>]*>)[\s\S]*?(<\/h2>)/i, (_, opening, closing) => `${opening}Book ${article} ${esc(name)} Consultation in Gaya${closing}`)
    .replace(/<form\b[^>]*\bid="form"[^>]*>/i, `<form class="form-box" id="form" action="/api/ci4/enquiries" method="post" data-speciality-id="${esc(item.id)}" data-speciality-name="${esc(name)}"><input type="hidden" name="speciality_id" value="${esc(item.id)}">`)
    .replace('id="fn"', 'id="fn" name="name" autocomplete="name" maxlength="120"')
    .replace('id="fp"', 'id="fp" name="phone" autocomplete="tel" maxlength="20"')
    .replace('id="fm"', 'id="fm" name="message" maxlength="5000"')
    .replace(/<select\b[^>]*\bid="fc"[^>]*>[\s\S]*?<\/select>/i, `<select class="form-select" id="fc" name="concern"${hasConcerns ? " required" : ' disabled aria-describedby="speciality-concern-help"'}><option value="">${hasConcerns ? "Select your concern" : "Describe your concern in Message"}</option>${concerns.items.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join("")}</select>${hasConcerns ? "" : `<p class="small text-secondary mt-2 mb-0" id="speciality-concern-help">${help}</p>`}`));
}

export function renderSpecialityBody(body: string, item: SpecialityItem, doctors: SpecialityDoctor[] = [], stories: PatientStory[] = [], concerns: SpecialityConcerns = { items: [], unavailable: false }) {
  const apiContent = item.content || {};
  const hasContent = Object.values(apiContent).some(value => value && (Array.isArray(value) ? value.length > 0 : typeof value === "object" ? Object.keys(value).length > 0 : Boolean(value)));
  if (!hasContent && titleOf(item).toLowerCase().includes("orthop")) {
    let template = sectionByClass(body, "page-hero", renderBanner(apiContent.banner || {}, item));
    template = sectionById(template, "doctors", renderDoctors(doctors, item));
    template = sectionById(template, "testimonials", renderPatientStories(stories, item));
    return updateConsultationSection(template, item, concerns);
  }
  const content = mergeApiContent(specialityFallback(item), apiContent);
  let result = sectionByClass(body, "page-hero", renderBanner(content.banner || {}, item));
  result = replaceHighlightsBand(result, renderHighlights(list(content.highlights)));
  result = sectionById(result, "overview", renderOverview(content.arsh, item));
  result = sectionById(result, "facilities", genericSection("facilities", content.hospital_facilities, "Hospital facilities", "section soft-bg"));
  result = sectionById(result, "conditions", genericSection("conditions", content.what_we_treat, "What we treat"));
  const why = content.why_choose || {};
  const specialityName = item.name || titleOf(item);
  const whyHtml = field(why, "title", "heading") || field(why, "description", "content") ? `<section class="section bg-white pt-4"><div class="wrap"><div class="mx-auto" style="max-width:780px"><div class="kicker">${esc(specialityName)} Care in Gaya</div><h2 class="title mb-3">${esc(field(why, "title", "heading") || `Why choose ${specialityName} care at ARSH`)}</h2>${paragraphs(field(why, "description", "content"))}</div></div></section>` : "";
  result = sectionByClass(result, "bg-white pt-4", whyHtml);
  result = sectionById(result, "treatments", genericSection("treatments", content.services, "Specialised services", "section treat"));
  result = sectionById(result, "doctors", renderDoctors(doctors, item));
  result = sectionById(result, "testimonials", renderPatientStories(stories, item));
  // The page template has a single section without an id for the care approach.
  const approachHtml = genericSection("approach", content.approach, "Our approach");
  result = result.replace(/<section class="section">[\s\S]*?<\/section>/i, approachHtml);
  result = sectionById(result, "faq", renderFaqs(list(content.faqs), item));
  return updateConsultationSection(result, item, concerns);
}
