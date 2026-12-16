import { doctorLabel } from "@/public/page-scripts/doctor-label.js";
import { orderSpecialities } from "@/public/page-scripts/display-order.js";
import { patientStoryCard } from "@/lib/patient-story-card";
import type { PatientStory } from "@/lib/speciality-page";
import { getHeaderMenuIcon, type HeaderIconFields } from "@/lib/header-menu-icon";

export type Ci4Speciality = HeaderIconFields & {
  id: string | number;
  name: string;
  title?: string;
  slug: string;
  description?: string;
  floor?: string;
  content?: { services?: { items?: { title?: string }[] } };
};

export type Ci4Slider = {
  id: string | number;
  image_url: string;
  click_url?: string | null;
  sort_order?: string | number;
  is_active?: boolean;
};

// Reserve the API banner's 33:14 frame before its image has downloaded.
export const HOME_SLIDER_WIDTH = 3168;
export const HOME_SLIDER_HEIGHT = 1344;

export function activeHomeSliders(sliders: Ci4Slider[]) {
  return sliders.filter(slider => slider.is_active !== false && Boolean(slider.image_url))
    .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
}

export type Ci4Blog = {
  id: string | number;
  title: string;
  slug: string;
  category?: string;
  excerpt?: string;
  content_html?: string;
  main_image?: string;
  main_image_alt?: string;
  publish_date?: string;
  seo_title?: string;
  meta_description?: string;
};

const COPY: Record<string, { title: string; description: string; services: string[] }> = {
  "3": { title: "Orthopaedics & Spine", description: "Care for bone, joint, muscle and spine conditions, from injuries to planned treatment.", services: ["Joint replacement", "Trauma and fracture care", "Spine and sports injury care"] },
  "1": { title: "Cardiology", description: "Heart assessment, treatment and follow-up with support from the hospital's cardiac team.", services: ["ECG, Echo and TMT", "Angiography and angioplasty", "Heart emergency care"] },
  "4": { title: "Neurology & Neurosurgery", description: "Diagnosis and treatment for conditions affecting the brain, spine and nerves.", services: ["Stroke and paralysis care", "Seizure and headache care", "Brain and spine surgery"] },
  "15": { title: "Gastroenterology", description: "Care for digestive, liver and pancreatic conditions with endoscopy services.", services: ["Endoscopy and colonoscopy", "Liver and gallbladder care", "Digestive disorders"] },
  "2": { title: "Gynaecology", description: "Women's health services, including pregnancy care and gynaecological treatment.", services: ["Pregnancy consultations", "Menstrual and hormonal care", "Gynaecological procedures"] },
  "6": { title: "Paediatrics", description: "Medical care for newborns, children and adolescents, with family-focused support.", services: ["Newborn and child care", "Vaccination", "Growth and nutrition"] },
  "8": { title: "General Medicine", description: "First point of care for common illnesses, long-term conditions and preventive check-ups.", services: ["Fever and infection care", "Diabetes and thyroid care", "Preventive health checks"] },
  "16": { title: "Critical Care", description: "Round-the-clock hospital care for patients who need urgent treatment and close monitoring.", services: ["ICU and HDU support", "Emergency stabilisation", "Continuous patient monitoring"] },
};

export function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export async function getCi4(path: string) {
  const base = (process.env.CI4_API_BASE_URL || "https://arsh.appsredx.com/api/v1").replace(/\/+$/, "");
  const response = await fetch(`${base}/${path.replace(/^\/+/, "")}`, {
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(8000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`CI4 API returned ${response.status}`);
  const payload = await response.json();
  if (payload?.ok === false) throw new Error("CI4 API returned an error");
  return path.replace(/^\/+/, "").split("?")[0] === "specialities" && Array.isArray(payload.data) ? orderSpecialities(payload.data) : payload.data;
}

function replaceDivAfter(html: string, marker: string, classTest: (className: string) => boolean, replacement: string) {
  const markerAt = html.indexOf(marker);
  if (markerAt < 0) return html;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = markerAt + marker.length;
  let start = -1;
  let opening = "";
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    if (match[0].startsWith("</")) continue;
    const className = match[0].match(/\bclass="([^"]*)"/)?.[1] || "";
    if (classTest(className)) { start = match.index; opening = match[0]; break; }
  }
  if (start < 0) return html;
  let depth = 1;
  tags.lastIndex = start + opening.length;
  while ((match = tags.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, start) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

function takeSectionById(html: string, id: string) {
  const opening = new RegExp(`<section\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>`, "i");
  const match = opening.exec(html);
  if (!match) return { html, section: "" };
  const tags = /<section\b[^>]*>|<\/section\s*>/gi;
  tags.lastIndex = match.index;
  let depth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) {
      const section = html.slice(match.index, tags.lastIndex);
      return { html: html.slice(0, match.index) + html.slice(tags.lastIndex), section };
    }
  }
  return { html, section: "" };
}

function replaceSectionByClass(html: string, className: string, replacement: string) {
  const opening = new RegExp(`<section\\b(?=[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`, "i");
  const match = opening.exec(html);
  if (!match) return html;
  const tags = /<section\b[^>]*>|<\/section\s*>/gi;
  tags.lastIndex = match.index;
  let depth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, match.index) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

function replaceDivByClass(html: string, className: string, replacement: string) {
  const opening = new RegExp(`<div\\b(?=[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`, "i");
  const match = opening.exec(html);
  if (!match) return html;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = match.index;
  let depth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(0, match.index) + replacement + html.slice(tags.lastIndex);
  }
  return html;
}

function specialityCard(speciality: Ci4Speciality) {
  const id = String(speciality.id);
  const copy = COPY[id] || { title: speciality.name, description: speciality.description || "", services: [] };
  const title = speciality.title || speciality.name || speciality.slug;
  const description = speciality.description || copy.description;
  const serviceTitles = speciality.content?.services?.items?.map(item => item.title?.trim()).filter((title): title is string => Boolean(title));
  const services = (serviceTitles?.length ? serviceTitles.slice(0, 3) : copy.services).map((service) => `<li><i class="bi bi-check-circle-fill"></i>${escapeHtml(service)}</li>`).join("");
  const floor = speciality.floor ? `<li><i class="bi bi-geo-alt-fill"></i>${escapeHtml(speciality.floor)} floor</li>` : "";
  const slug = encodeURIComponent(speciality.slug);
  const icon = getHeaderMenuIcon(speciality);
  const marker = icon.url ? `<img class="api-icon-image" src="${escapeHtml(icon.url)}" alt="" width="32" height="32" loading="lazy">` : `<i class="${escapeHtml(icon.className)} api-icon-glyph" aria-hidden="true"></i>`;
  return `<div class="col-md-6 col-xl-4" id="department-${escapeHtml(id)}"><article class="sp-card"><a class="sp-card-hitarea" href="/specialities/${slug}" aria-label="Open ${escapeHtml(title)} details"></a><div class="sp-top"><span class="sp-icon">${marker}</span><h3>${escapeHtml(title)}</h3></div><p>${escapeHtml(description)}</p><ul class="sp-list">${services}${floor}</ul><div class="sp-foot"><a href="/doctors?speciality_id=${encodeURIComponent(id)}">View doctors <i class="bi bi-arrow-right"></i></a><a class="book" href="/book-appointment?speciality_id=${encodeURIComponent(id)}">Book visit</a></div></article></div>`;
}

export function renderSpecialitiesBody(body: string, items: Ci4Speciality[]) {
  items = orderSpecialities(items);
  const cards = items.map(specialityCard).join("");
  const row = `<div class="row g-3 g-lg-4" data-api-rendered="true">${cards}</div>`;
  const pills = items.map(item => `<a href="#department-${escapeHtml(item.id)}">${escapeHtml(item.title || item.name || item.slug)}</a>`).join("");
  const updated = body.replace(/(<div class="hero-pills">)[\s\S]*?(<\/div>)/, `$1${pills}$2`)
    .replace(/<strong>8\+<\/strong><span>Specialities<\/span>/, `<strong>${items.length}</strong><span>Specialities</span>`);
  return replaceDivAfter(updated, "Clinical Departments", (className) => className === "row g-3 g-lg-4", row);
}

function blogSummary(post: Ci4Blog) {
  const source = (post.excerpt?.trim() || post.content_html?.replace(/<[^>]*>/g, " ") || "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return source.length > 158 ? `${source.slice(0, 155).replace(/\s+\S*$/, "")}…` : source;
}

function blogDate(date?: string) {
  if (!date) return "";
  const parsed = new Date(date.replace(" ", "T"));
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function blogReadTime(post: Ci4Blog) {
  const words = (post.content_html || post.excerpt || "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function homeBlogCard(post: Ci4Blog) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;
  const image = post.main_image || "/images/blog-placeholder.svg";
  const excerpt = blogSummary(post);
  return `<div class="col-12 col-md-6 col-lg-4"><article class="card-p life-card"><a class="ph" href="${href}" aria-label="Read ${escapeHtml(post.title)}"><img src="${escapeHtml(image)}" alt="${escapeHtml(post.main_image_alt || post.title)}" loading="lazy" decoding="async"></a><div class="body"><div class="blog-meta"><span class="blog-category">${escapeHtml(post.category || "Health")}</span><span>${escapeHtml(blogDate(post.publish_date))}</span></div><h3><a href="${href}">${escapeHtml(post.title)}</a></h3>${excerpt ? `<div class="meta">${escapeHtml(excerpt)}</div>` : ""}<a class="link-sm" href="${href}">Read article <i class="bi bi-arrow-right"></i></a></div></article></div>`;
}

export function renderHomeBody(body: string, data: { specialities?: Ci4Speciality[]; doctors?: any[]; blogs?: Ci4Blog[] }) {
  let result = body;
  // Put the doctor finder directly beneath the hero and remove the redundant quick-link strip.
  const finder = takeSectionById(result, "find-doctor");
  if (finder.section) {
    const withoutFinder = takeSectionById(result, "find-doctor").html;
    result = replaceSectionByClass(withoutFinder, "quick", finder.section);
  }
  // The old blue top strip repeated the emergency number; keep the contact in the main header.
  result = replaceDivByClass(result, "topbar", "");
  result = result.replace(
    '<a class="btn btn-arsh header-cta" href="/book-appointment">',
    '<a class="header-emergency" href="tel:+917321831111" aria-label="Call 24x7 emergency at +91 73218 31111"><i class="bi bi-telephone-fill"></i><span><small>24x7 Emergency</small>+91 73218 31111</span></a>\n    <a class="btn btn-arsh header-cta" href="/book-appointment">',
  );
  const specs = (data.specialities || []).slice(0, 8).map((speciality) => {
    const title = speciality.title || speciality.name || speciality.slug;
    const icon = getHeaderMenuIcon(speciality);
    const marker = icon.url ? `<img class="api-icon-image" src="${escapeHtml(icon.url)}" alt="" width="32" height="32" loading="lazy">` : `<i class="${escapeHtml(icon.className)} api-icon-glyph" aria-hidden="true"></i>`;
    return `<div class="col"><div class="spec"><a class="spec-hitarea" href="/specialities/${encodeURIComponent(speciality.slug)}" aria-label="View ${escapeHtml(title)}"></a><div class="spec-icon">${marker}</div><div class="spec-name">${escapeHtml(title)}</div></div></div>`;
  }).join("");
  if (Array.isArray(data.specialities)) result = replaceDivAfter(result, 'id="specialities"', (className) => className.includes("snap") && className.includes("row"), `<div class="row row-cols-2 row-cols-md-3 row-cols-xl-4 snap" data-api-rendered="true">${specs}</div>`);
  const doctors = (data.doctors || []).slice(0, 8).map((doctor) => `<div class="col-6 col-lg-3"><article class="card-p doctor-card"><div class="ph"><img class="doctor-photo" src="${escapeHtml(doctor.photo_url || "/images/doctor-placeholder.svg")}" alt="${escapeHtml(doctor.name)}" loading="lazy"></div><div class="body"><h3>${escapeHtml(doctor.name)}</h3>${doctorLabel(doctor) ? `<div class="sub">${escapeHtml(doctorLabel(doctor))}</div>` : ""}<div class="meta"><i class="bi bi-award me-1"></i>${doctor.experience ? `${escapeHtml(doctor.experience)}+ years experience` : escapeHtml(doctor.qualification || "Available for appointments")}</div><a class="link-sm doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View profile <i class="bi bi-arrow-right"></i></a></div></article></div>`).join("");
  if (Array.isArray(data.doctors)) result = replaceDivAfter(result, 'id="doctors"', (className) => className === "row snap", `<div class="row snap" data-api-rendered="true">${doctors}</div>`);
  const blogCards = (data.blogs || []).slice(0, 9).map(homeBlogCard).join("");
  if (blogCards) {
    result = replaceDivAfter(result, 'id="life"', (className) => className === "row snap", `<div class="row snap" data-api-rendered="true">${blogCards}</div>`);
    result = result.replace('<a class="view d-none d-sm-inline" href="#">View all updates', '<a class="view d-none d-sm-inline" href="/blog">View all articles');
  }
  const select = /(<select\b[^>]*\bid="speciality"[^>]*>)[\s\S]*?(<\/select>)/.exec(result);
  if (select && Array.isArray(data.specialities)) {
    const opening = select[1].replace(/\sdata-api-rendered="true"/g, "").replace(/>$/, ' data-api-rendered="true">');
    const options = data.specialities.map((speciality) => `<option value="${escapeHtml(speciality.id)}">${escapeHtml(speciality.title || speciality.name)}</option>`).join("");
    const replacement = `${opening}<option value="">Select speciality</option>${options}${select[2]}`;
    result = result.slice(0, select.index) + replacement + result.slice(select.index + select[0].length);
  }
  return result;
}

export function renderHomePatientStories(body: string, stories: PatientStory[]) {
  const cards = stories
    .filter(story => story.is_published !== false && story.is_published !== 0 && story.is_published !== "0")
    .slice(0, 5)
    .map(story => patientStoryCard(story, story.department?.name || "ARSH Hospital", "col-12 col-sm-6 col-md-4 col-lg-3 col-xl"))
    .join("");
  const content = cards || '<div class="col-12"><div class="card-p p-4"><p class="mb-0 text-secondary">No patient stories are available right now.</p></div></div>';
  const result = replaceDivAfter(body, 'id="patients"', className => className === "row snap", `<div class="row snap" data-api-rendered="true">${content}</div>`);
  return result.replace('<a class="view d-none d-sm-inline" href="#">View all videos', '<a class="view d-none d-sm-inline" href="/patient-stories">View all videos');
}

function extractDivBlock(html: string, start: number) {
  const opening = /<div\b[^>]*>/gi;
  opening.lastIndex = start;
  const first = opening.exec(html);
  if (!first || first.index !== start) return null;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = start;
  let depth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (!depth) return { html: html.slice(start, tags.lastIndex), end: tags.lastIndex };
  }
  return null;
}

export function renderHomeSlider(body: string, sliders: Ci4Slider[]) {
  let active = activeHomeSliders(sliders);
  const slides: string[] = [];
  const slideOpening = /<div\b[^>]*class="[^"]*\bslide\b[^"]*"[^>]*>/gi;
  const searchFrom = body.indexOf('id="heroSlider"');
  if (searchFrom < 0) return body;
  slideOpening.lastIndex = searchFrom;
  let match: RegExpExecArray | null;
  while ((match = slideOpening.exec(body))) {
    const block = extractDivBlock(body, match.index);
    if (!block) break;
    slides.push(block.html);
    slideOpening.lastIndex = block.end;
  }
  if (!slides.length) return body;
  if (!active.length) {
    active = slides.map((slide, index) => ({
      id: `fallback-${index}`,
      image_url: slide.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1] || "",
      sort_order: index,
      is_active: true,
    })).filter(slider => slider.image_url);
  }
  if (!active.length) return body;

  const rendered = active.map((slider, index) => `<div class="slide${index === 0 ? " active" : ""}" aria-hidden="${index !== 0}"><img class="home-slider-image" src="${escapeHtml(slider.image_url)}" width="${HOME_SLIDER_WIDTH}" height="${HOME_SLIDER_HEIGHT}" alt="ARSH Hospital banner ${index + 1}"${index === 0 ? ' loading="eager" fetchpriority="high"' : ' loading="lazy" fetchpriority="low"'} decoding="async"></div>`).join("\n");

  return body.replace(
    /(<div\b[^>]*class="[^"]*\bslides\b[^"]*"[^>]*>)[\s\S]*?(<\/div>\s*<div class="hero-ctrl">)/i,
    (_full, opening: string) => `${opening}${rendered}</div><div class="hero-ctrl">`,
  );
}
