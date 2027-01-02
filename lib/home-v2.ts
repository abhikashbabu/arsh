import { doctorSurgeriesBadge } from "@/public/page-scripts/doctor-surgeries.js";
import { renderTpaInsurance } from "@/lib/tpa-insurance";
import { doctorLabel } from "@/public/page-scripts/doctor-label.js";
import { orderDoctors, orderSpecialities } from "@/public/page-scripts/display-order.js";
import template from "@/content/home-v2.json";
import { escapeHtml as esc, HOME_SLIDER_HEIGHT, HOME_SLIDER_WIDTH, type Ci4Blog, type Ci4Slider, type Ci4Speciality } from "@/lib/server-page-data";
import { getHeaderMenuIcon } from "@/lib/header-menu-icon";
import { patientStoryCard } from "@/lib/patient-story-card";
import type { PatientStory } from "@/lib/speciality-page";
import type { DoctorProfileData } from "@/lib/doctor-profile";
import { hasNewNewsMedia, newsNewBadge, newsHighlightCss, type NewsMediaData } from "@/lib/news-media-page";
import { renderHomePopup, type HomePopup } from "@/lib/home-popup";
import { ARSH_AI_URL } from "@/lib/site-links";

export type HomeFacility = { id: string | number; slug: string; title: string; bottom_subheading?: string; banner_url?: string; is_active?: boolean };
type HomeData = { specialities: Ci4Speciality[]; doctors: DoctorProfileData[]; finderDoctors?: DoctorProfileData[]; facilities: HomeFacility[]; blogs: Ci4Blog[]; stories: PatientStory[]; sliders: Ci4Slider[]; newsMedia?: NewsMediaData; popups?: HomePopup[]; tpaInsurance?:unknown };
const title = (item: Ci4Speciality) => item.title || item.name || item.slug;
const empty = (label: string, href: string) => `<p class="feed-empty">${esc(label)} <a href="${href}">Explore more →</a></p>`;
const plain = (text = "", limit = 125) => {
  const value = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return value.length > limit ? `${value.slice(0, limit).replace(/\s+\S*$/, "")}…` : value;
};

const statIcons: Record<string, string> = {
  hospital: '<path d="M3 5v15m18-8v8M3 16h18M11 10h7a3 3 0 0 1 3 3v3M3 12h8v4"/><circle cx="7" cy="8" r="2"/>',
  clock: '<path d="M3 6h11v11H3zM14 10h4l3 4v3h-3m-7 0h4M7 9v5m-2-2.5h4"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  grid: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M10 21v-5h4v5M12 5v4m-2-2h4M8 12h2m4 0h2"/>',
  'person-badge': '<circle cx="10" cy="7" r="3"/><path d="M3 21v-3a7 7 0 0 1 11-5.7M7 14v3m6-3v3M7 17a3 3 0 0 0 6 0M18 13v6m-3-3h6"/>',
};

function specialityIcon(item: Ci4Speciality) {
  const icon = getHeaderMenuIcon(item);
  return icon.url ? `<img class="api-icon-image" src="${esc(icon.url)}" width="30" height="30" alt="" loading="lazy">` : `<span class="${esc(icon.className)} api-icon-glyph" aria-hidden="true"></span>`;
}

function hero(sliders: Ci4Slider[]) {
  if (!sliders.length) return "";
  const cards = sliders.map((slide, index) => {
    const image = `<img class="home-slider-image" src="${esc(slide.image_url)}" alt="ARSH Hospital banner ${index + 1}" width="${HOME_SLIDER_WIDTH}" height="${HOME_SLIDER_HEIGHT}" loading="${index ? "lazy" : "eager"}" fetchpriority="${index ? "low" : "high"}" decoding="async">`;
    const link = slide.click_url && /^(?:https?:\/\/|\/(?!\/))/i.test(slide.click_url) ? `<a href="${esc(slide.click_url)}" aria-label="Explore ARSH Hospital banner ${index + 1}">${image}</a>` : image;
    return `<div class="slide${index ? "" : " on"}" role="group" aria-label="Slide ${index + 1} of ${sliders.length}" aria-hidden="${index !== 0}"${index ? " inert" : ""}>${link}</div>`;
  }).join("");
  const dots = sliders.map((_, index) => `<button type="button" class="dot${index ? "" : " on"}" data-go="${index}" aria-label="Go to slide ${index + 1}" aria-pressed="${index === 0}"><span></span></button>`).join("");
  return `<section class="hero hero--api" id="heroSlider" aria-roledescription="carousel" aria-label="ARSH Hospital highlights"><div class="slides">${cards}</div>${sliders.length > 1 ? `<div class="hero-overlay-controls"><button type="button" class="slide-arrow" data-slide-prev aria-label="Previous slide">‹</button><div class="dots">${dots}</div><button type="button" class="slide-arrow" data-slide-next aria-label="Next slide">›</button></div>` : ""}</section>`;
}

function doctorCard(doctor: DoctorProfileData, index: number) {
  const label = doctorLabel(doctor);
  return `<article class="doc doctor-card${index >= 8 ? " extra" : ""}" data-doctor-department="${esc(doctor.speciality_id || "")}"><div class="ava"><img class="doctor-photo" src="${esc(doctor.photo_url || "/images/doctor-placeholder.svg")}" alt="${esc(doctor.name)}" loading="lazy" width="260" height="220"></div><div class="doc-b"><h3>${esc(doctor.name)}</h3>${label ? `<div class="sp">${esc(label)}</div>` : ""}${doctor.qualification ? `<p>${esc(doctor.qualification)}</p>` : ""}${doctorSurgeriesBadge(doctor)}<div class="doc-actions"><a class="doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View profile →</a><a class="doctor-book" href="/book-appointment?doctor=${encodeURIComponent(doctor.id)}${doctor.speciality_id != null ? `&amp;speciality_id=${encodeURIComponent(doctor.speciality_id)}` : ""}">Book appointment</a></div></div></article>`;
}


function doctorFinder(specialities: Ci4Speciality[], doctors: DoctorProfileData[]) {
  return `<section class="doctor-finder" id="find-doctor" aria-labelledby="doctorFinderTitle"><div class="wrap"><div class="find-box"><div class="finder-heading"><span class="find-icon bi bi-search" aria-hidden="true"></span><div><h2 id="doctorFinderTitle">Find the right care</h2><p>Pick a speciality and doctor to book your visit.</p></div></div><form id="doctorForm" action="/doctors" method="get"><div class="finder-field"><label for="speciality">Speciality</label><select id="speciality" name="speciality_id"><option value="">Select speciality</option>${specialities.map(item => `<option value="${esc(item.id)}">${esc(title(item))}</option>`).join("")}</select></div><div class="finder-field"><label for="doctor">Doctor</label><select id="doctor" name="doctor"><option value="">Select doctor</option>${doctors.map(doctor => `<option value="${esc(doctor.id)}" data-speciality-id="${esc(doctor.speciality_id || "")}" data-slug="${esc(doctor.slug)}">${esc(doctor.name)}</option>`).join("")}</select></div><div class="finder-field"><label for="doctorSearch">Search by name (optional)</label><input id="doctorSearch" name="q" type="search" placeholder="Doctor name"></div><button class="btn red finder-search" type="submit"><span class="bi bi-search" aria-hidden="true"></span> Search</button></form></div></div></section>`;
}

function article(post: Ci4Blog) {
  const parsed = post.publish_date ? new Date(post.publish_date.replace(" ", "T")) : null;
  const date = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  const excerpt = plain(post.excerpt || post.content_html, 150);
  return `<a class="art" href="/blog/${encodeURIComponent(post.slug)}"><div class="art-img"><img src="${esc(post.main_image || "/images/blog-placeholder.svg")}" alt="${esc(post.main_image_alt || post.title)}" width="480" height="270" loading="lazy" decoding="async"><span>${esc(post.category || "Health")}</span></div><div class="art-b"><small>${esc(date)}</small><h3>${esc(post.title)}</h3>${excerpt ? `<p>${esc(excerpt)}</p>` : ""}<span>Read article →</span></div></a>`;
}

function connectTemplateLinks(body: string, specialities: Ci4Speciality[], facilities: HomeFacility[]) {
  const aliases: Record<string, string> = { "orthopaedic-department": "orthopaedics", "international-patients": "international-patients", "news-media": "news-media" };
  return body.replace(/href="(?:service-pages\/)?arsh-([a-z0-9-]+)\.html"/g, (_match, name: string) => {
    if (name === "international-patients" || name === "news-media") return `href="/${name}"`;
    const slug = aliases[name] || name;
    const facility = facilities.find(item => item.slug === slug);
    if (facility) return `href="/facilities/${encodeURIComponent(facility.slug)}"`;
    const speciality = specialities.find(item => item.slug === slug);
    return speciality ? `href="/specialities/${encodeURIComponent(speciality.slug)}"` : 'href="/facilities"';
  });
}

export function renderHomeV2(data: HomeData, now = Date.now()) {
  const { blogs, stories, sliders } = data;
  const specialities = orderSpecialities(data.specialities);
  const doctors = orderDoctors(data.finderDoctors?.length ? data.finderDoctors : data.doctors);
  const facilities = data.facilities.filter(item => item.is_active !== false);
  const departments = specialities.slice(0, 8).map(item => `<a class="dept" href="/specialities/${encodeURIComponent(item.slug)}"><i aria-hidden="true">${specialityIcon(item)}</i><span>${esc(title(item))}</span>${item.description ? `<small>${esc(plain(item.description, 85))}</small>` : ""}<em>Explore <b>→</b></em></a>`).join("");
  const groups = [...new Map(doctors.filter(doctor => doctor.speciality_id != null && doctor.speciality?.trim()).map(doctor => [String(doctor.speciality_id), doctor.speciality?.trim() || ""])).entries()];
  const filters = `<div class="gtabs dfilter" aria-label="Filter doctors by speciality"><button class="gtab on" type="button" data-doctor-filter="all" aria-pressed="true">All</button>${groups.map(([id, name]) => `<button class="gtab" type="button" data-doctor-filter="${esc(id)}" aria-pressed="false">${esc(name)}</button>`).join("")}</div>`;
  const videos = stories.filter(story => story.is_published !== false && story.is_published !== 0 && story.is_published !== "0").slice(0, 5).map(story => patientStoryCard(story, story.department?.name || "ARSH Hospital", "story-column")).join("");
  const slots: Record<string, string> = {
    HERO: hero(sliders),
    NEWS_POPUP: renderHomePopup(data.popups),
    DOCTOR_FINDER: doctorFinder(specialities, orderDoctors(data.finderDoctors || doctors)),
    DEPARTMENTS: `<div class="dept-grid">${departments || empty("Departments are temporarily unavailable.", "/specialities")}<a class="dept all" href="/specialities"><i aria-hidden="true">→</i><span>Explore all specialities</span><small>Find the right department and specialist for your care.</small></a></div>`,
    DOCTOR_FILTERS: filters,
    DOCTOR_SECTION_TITLE: `${doctors.length} doctors across ${groups.length} specialities — one hospital`,
    DOCTORS: `<div class="doc-grid">${doctors.map(doctorCard).join("") || empty("Doctor profiles are temporarily unavailable.", "/doctors")}</div>`,
    FACILITIES: `<div class="fac-grid">${facilities.slice(0, 4).map(item => `<a class="fac" href="/facilities/${encodeURIComponent(item.slug)}"><div class="fac-img">${item.banner_url ? `<img src="${esc(item.banner_url)}" alt="${esc(item.title)}" width="480" height="320" loading="lazy">` : '<i class="bi bi-hospital" aria-hidden="true"></i>'}</div><div class="fac-b"><h3>${esc(item.title)}</h3>${item.bottom_subheading ? `<p>${esc(plain(item.bottom_subheading))}</p>` : ""}<span>Learn more →</span></div></a>`).join("") || empty("Facility details are temporarily unavailable.", "/facilities")}</div>`,
    STORIES: `<div class="vid-row">${videos || empty("Patient stories are temporarily unavailable.", "/patient-stories")}</div><div class="panel-actions"><a class="more" href="/patient-stories">View all patient stories →</a></div>`,
    ARTICLES: `<div class="art-grid">${blogs.map(article).join("") || empty("Articles are temporarily unavailable.", "/blog")}</div><div class="panel-actions"><a class="more" href="/blog">View all articles →</a></div>`,
    OPTIONS: '<option value="">Select speciality</option>' + specialities.map(item => `<option value="${esc(item.id)}">${esc(title(item))}</option>`).join(""),
    DEPARTMENT_COUNT: String(specialities.length),
    DOCTOR_COUNT: "23",
  };
  let body = template.body.replace(/<!--ARSH:([A-Z_]+)-->/g, (_marker, name: string) => slots[name] || "").replace("Doctors in our team", "Featured doctors");
  body = body.replace(/<span class="si"><span class="bi bi-(hospital|clock|grid|person-badge) home-static-icon" aria-hidden="true"><\/span><\/span>/g, (_match, icon: string) => `<span class="si"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${statIcons[icon]}</svg></span>`);
  body = body.replace('<a class="more" href="/doctors">Find a doctor →</a>', "")
    .replace('<section class="section intl-sec" id="international">', '<section class="section intl-sec" id="international" hidden>');
  body = body.replace(/<dialog\b[^>]*\bid="tpaModal"[\s\S]*?<\/dialog>/, () => renderTpaInsurance(data.tpaInsurance));
  body = body.replace('<b>arshhospitals.ai</b><small>Open in a new tab</small>', '<b>Know Your Health Instantly</b><small>arshhospitals.ai</small>');
  body = body.replace(/<a class="cn( help)?"[^>]*>/g, (_opening, help: string | undefined) => `<a class="cn${help || ""}" href="${ARSH_AI_URL}" target="_blank" rel="noopener noreferrer">`);
  body = body.replace("<main>", '<main><h1 class="visually-hidden">ARSH Super Speciality Hospital, Gaya</h1>');
  if (hasNewNewsMedia(data.newsMedia || {}, now)) {
    body = body.replace('<b>News &amp; Media</b>', `<b class="news-fresh-title">News &amp; Media ${newsNewBadge}</b>`)
      .replace('<button class="gtab" data-g="2">News &amp; Events</button>', `<button class="gtab" data-g="2">News &amp; Events ${newsNewBadge}</button>`);
  }
  return connectTemplateLinks(body, specialities, facilities);
}

export const homeV2Css = `
${newsHighlightCss}
.source-page-home-v2{min-width:0;overflow-x:clip}
.source-page-home-v2 .wrap{width:calc(100% - 40px);max-width:1500px;margin-inline:auto;padding-inline:0}
.source-page-home-v2 .wrap.appt{padding-inline:clamp(20px,3vw,44px)}
.source-page-home-v2 [hidden]{display:none!important}
.source-page-home-v2 :is(a,button,input,select,textarea):focus-visible{outline:3px solid #dd9b39;outline-offset:3px}
.source-page-home-v2 section{scroll-margin-top:calc(var(--header-h,94px) + 12px)}
.source-page-home-v2 .dept-grid .dept:nth-last-child(2){grid-column:auto}
.source-page-home-v2 .dept.all{grid-column:1/-1}
.source-page-home-v2 .dept i img{display:block;width:30px;height:30px;object-fit:contain}
.source-page-home-v2 .dept i .bi{font-size:28px}
.source-page-home-v2 .home-static-icon{display:inline-block;flex:none;vertical-align:-.125em;line-height:1;font-style:normal}
.source-page-home-v2 :is(.qk,.cn) i .home-static-icon{font-size:26px}
.source-page-home-v2 .si .home-static-icon{font-size:24px!important}
.source-page-home-v2 .chip-f .home-static-icon{color:var(--blue)}
.source-page-home-v2 .hero--api{padding:0;background:#eaf2fb;--dur:3000ms}
.source-page-home-v2 .hero--api::after{z-index:4;height:3px;pointer-events:none}
.source-page-home-v2 .hero--api .slides{display:block;position:relative;padding:0;width:100%;aspect-ratio:${HOME_SLIDER_WIDTH}/${HOME_SLIDER_HEIGHT};overflow:hidden}
.source-page-home-v2 .hero--api .slide{position:absolute;inset:0;display:block;padding:0;min-height:0;width:100%;height:100%;transition:none}
.source-page-home-v2 .hero--api .slide.on{z-index:2}
.source-page-home-v2 .hero--api .slide.is-leaving{opacity:1;visibility:visible;z-index:1}
.source-page-home-v2 .hero--api .slide a{display:block;width:100%;height:100%}
.source-page-home-v2 .hero--api .home-slider-image{display:block;width:100%;height:100%;object-fit:contain}
.source-page-home-v2 .hero-overlay-controls{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(10px,2vw,32px);pointer-events:none;z-index:4}
.source-page-home-v2 .hero-overlay-controls .dots{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:9px 12px;border-radius:30px;background:rgba(7,35,65,.48);pointer-events:auto}
.source-page-home-v2 .slide-arrow{display:grid;place-items:center;width:44px;height:44px;border:1px solid #dce7ee;border-radius:50%;background:rgba(255,255,255,.92);color:#073d78;font-size:28px;line-height:1;cursor:pointer;pointer-events:auto;transition:background .2s,color .2s,transform .2s}
.source-page-home-v2 .slide-arrow:hover{background:#de343a;color:#fff;border-color:#de343a;transform:scale(1.06)}
.source-page-home-v2 .hero--api+.quick-sec{margin-top:-28px;padding-top:0!important}
.source-page-home-v2 .hero-overlay-controls .dots{bottom:42px}
.source-page-home-v2 .doctor-finder{padding:26px 0 0}
.source-page-home-v2 .find-box{display:grid;grid-template-columns:minmax(230px,1fr) minmax(0,2.4fr);gap:28px;align-items:center;padding:24px;background:#fff;border:1px solid var(--line);border-radius:22px;box-shadow:0 10px 30px rgba(7,61,120,.07)}
.source-page-home-v2 .finder-heading{display:flex;align-items:center;gap:14px}
.source-page-home-v2 .find-icon{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:14px;background:#eaf2fb;color:#073d78;font-size:22px}
.source-page-home-v2 .find-box h2{font-size:20px;line-height:1.3;margin:0 0 4px;letter-spacing:0;color:#073d78}
.source-page-home-v2 .find-box p{font-size:13px;line-height:1.5;margin:0;color:var(--muted)}
.source-page-home-v2 #doctorForm{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:end;min-width:0}
.source-page-home-v2 .finder-field{min-width:0}
.source-page-home-v2 .finder-field label{display:block;margin-bottom:6px;color:#506680;font-weight:600;line-height:1.4}
.source-page-home-v2 .finder-field :is(select,input){display:block;width:100%;min-width:0;height:46px;border:1px solid #d3e3f1;border-radius:10px;background-color:#f8fbfe;color:#073d78;padding:10px 12px;font:inherit;font-size:14px}
.source-page-home-v2 .finder-field select{padding-right:28px}
.source-page-home-v2 .finder-search{height:46px;justify-content:center;padding:10px 18px;gap:8px;white-space:nowrap}
@media(max-width:1199.98px){.source-page-home-v2 .find-box{grid-template-columns:1fr;gap:20px}}
@media(max-width:767.98px){.source-page-home-v2 .hero--api+.quick-sec{margin-top:-10px}.source-page-home-v2 .hero-overlay-controls .dots{bottom:22px}.source-page-home-v2 .find-box{padding:20px}.source-page-home-v2 #doctorForm{grid-template-columns:repeat(2,minmax(0,1fr))}.source-page-home-v2 .finder-search{width:100%}}
@media(max-width:479.98px){.source-page-home-v2 #doctorForm{grid-template-columns:1fr}.source-page-home-v2 .find-box h2{font-size:19px}}
.source-page-home-v2 .dfilter{justify-content:flex-start;max-width:100%;overflow:auto;flex-wrap:nowrap;padding:3px 3px 12px}
.source-page-home-v2 .dfilter .gtab{flex:none;white-space:nowrap}
.source-page-home-v2 .ava{height:220px;display:flex;align-items:flex-end;justify-content:center;padding:0 12px}
.source-page-home-v2 .ava img{position:relative;z-index:1;display:block;width:100%;height:100%;min-width:0;min-height:0;max-width:100%;max-height:100%;object-fit:contain!important;object-position:center bottom;transform:none!important}
.source-page-home-v2 .doc-b{min-width:0}
.source-page-home-v2 .doc h3{overflow-wrap:anywhere}
.source-page-home-v2 .doc-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:auto}
.source-page-home-v2 .doc-actions a{font-size:12px;padding:8px 11px;margin:0}
.source-page-home-v2 .doc-actions .doctor-book{background:#eaf2fb;color:#073d78}
.source-page-home-v2 .fac{display:flex;flex-direction:column;height:100%}
.source-page-home-v2 .fac-img{position:relative;flex:none;padding:0;height:180px;display:block;overflow:hidden}
.source-page-home-v2 .fac-img img{position:absolute;inset:0;display:block;width:100%;height:100%;min-width:0;min-height:0;object-fit:cover}
.source-page-home-v2 .fac-img>.bi{height:100%;display:grid;place-items:center;font-size:64px;color:white}
.source-page-home-v2 .fac-b{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;padding:16px 18px 18px;background:#fff;color:#102d46}
.source-page-home-v2 .fac-b h3{color:#073d78;line-height:1.4}
.source-page-home-v2 .fac-b>span{margin-top:auto;padding-top:10px;color:#073d78}
.source-page-home-v2 .fac-grid{align-items:stretch}
.source-page-home-v2 .fac p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.source-page-home-v2 .story-column{min-width:0}
.source-page-home-v2 .speciality-story-card{border-radius:18px;box-shadow:0 6px 20px rgba(48,82,147,.1)}
.source-page-home-v2 .speciality-story-card .cap{position:absolute;inset:auto 0 0;padding:40px 16px 16px;color:white;z-index:2;font:700 14px/1.5 Manrope;background:linear-gradient(transparent,rgba(10,25,50,.85))}
.source-page-home-v2 .speciality-story-card .play{font-size:24px}
.source-page-home-v2 .art-img{height:auto;aspect-ratio:16/9;background:#f5f9fb;overflow:hidden}
.source-page-home-v2 .art-img img{display:block;width:100%;height:100%;object-fit:contain}
.source-page-home-v2 .art-img span{top:12px;left:12px}
.source-page-home-v2 .art h3{color:#073d78;line-height:1.6;overflow-wrap:anywhere}
.source-page-home-v2 .art p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.source-page-home-v2 .panel-actions{text-align:center;margin-top:28px}
.source-page-home-v2 .panel-actions .more{display:inline-flex}
.source-page-home-v2 .feed-empty{grid-column:1/-1;padding:20px;border:1px solid var(--line);border-radius:14px;color:var(--muted)}
.source-page-home-v2 .feed-empty a{color:#073d78;font-weight:700}
.source-page-home-v2 .emg-band h2{color:#fff}
.source-page-home-v2 .stat-panel .stat .si{display:grid;place-items:center;flex:none;color:#ffd34e}
.source-page-home-v2 .stat-panel .stat .si svg{display:block;width:28px;height:28px;flex:none}
.source-page-home-v2 .success.is-error{background:#fff0f0;color:#ad2330}
.source-page-home-v2 .submit:disabled{opacity:.65;cursor:wait}
.source-page-home-v2 .appt,.source-page-home-v2 .form,.source-page-home-v2 .field{min-width:0}
.source-page-home-v2 .site-footer{padding-bottom:28px}
@media(max-width:1000px){.source-page-home-v2 .vid-row .story-column{flex:0 0 190px;scroll-snap-align:start}.source-page-home-v2 .doc-actions{align-items:flex-start}}
@media(max-width:620px){.source-page-home-v2{padding-bottom:0}.source-page-home-v2 .slide-arrow{width:32px;height:32px;font-size:23px}.source-page-home-v2 .hero-overlay-controls .dots{bottom:22px;gap:6px;padding:6px 8px}.source-page-home-v2 .hero-overlay-controls .dot{width:22px;height:4px}.source-page-home-v2 .quick-sec .quick-row{border-radius:20px}.source-page-home-v2 .ava{height:220px}.source-page-home-v2 .doc-grid,.source-page-home-v2 .fac-grid,.source-page-home-v2 .vid-row{overflow-y:hidden}.source-page-home-v2 .appt{gap:24px}.source-page-home-v2 .form{padding:20px}.source-page-home-v2 .art-b{padding:16px 18px}}
@media(prefers-reduced-motion:reduce){.source-page-home-v2 *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(max-width:620px){.source-page-home-v2 .doc{flex-basis:88%}.source-page-home-v2 .doc .ava{height:240px}.source-page-home-v2 .doc-b{padding:18px 20px 20px}.source-page-home-v2 .doc h3{font-size:18px}.source-page-home-v2 .doc-actions a{padding:10px 12px}}

/* Match the supplied design while retaining API media and shared site chrome. */
body:has(.source-page-home-v2) #arsh-ai-strip{display:none}
body:has(.source-page-home-v2) #arsh-site-header .header-cta{background:#305293;color:#fff}
body:has(.source-page-home-v2) #arsh-site-header .header-cta:hover{background:#244276}
.source-page-home-v2 .hero--api+.quick-sec{margin-top:-30px}
.source-page-home-v2 .quick-row{position:relative}
.source-page-home-v2 .quick-sec>.wrap{max-width:1240px;width:calc(100% - clamp(40px,12vw,180px));margin-inline:auto}
.source-page-home-v2 .quick-row{gap:10px;padding:12px}
.source-page-home-v2 .qk{gap:10px;padding:14px 12px}
.source-page-home-v2 .qk i{width:44px;height:44px;border-radius:14px}
.source-page-home-v2 #tpaModal{width:min(400px,calc(100% - 48px));max-height:calc(100dvh - 64px);overflow-y:auto;padding:0;border:1px solid #d6e1f1;border-radius:16px;background:#fff;color:#305293}
.source-page-home-v2 #tpaModal::backdrop{background:rgba(28,58,108,.48)}
.source-page-home-v2 #tpaModal .tpa-in{padding:20px;gap:8px}
.source-page-home-v2 #tpaModal h3{padding-right:28px;margin:0;font-size:18px;line-height:1.4}
.source-page-home-v2 #tpaModal p{font-size:12.5px;line-height:1.5}
.source-page-home-v2 #tpaModal .tpa-note{font-size:12px}
.source-page-home-v2 #tpaModal input[type=search]{min-width:0;padding:9px 10px;font-size:14px}
.source-page-home-v2 #tpaModal .tpa-list{max-height:180px;gap:6px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.source-page-home-v2 #tpaModal .tpa-list li{flex-shrink:0;padding:8px 10px;font-size:13px;overflow-wrap:anywhere;line-height:1.5}
.source-page-home-v2 #tpaModal .tpa-cta{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.source-page-home-v2 #tpaModal .tpa-cta a{background:#dd9b39;color:#173c63;white-space:normal}
.source-page-home-v2 #tpaModal .tpa-cta .btn{min-width:0;min-height:44px;padding:9px 7px;font-size:12px;line-height:1.5;white-space:normal}
@media(max-width:767.98px){
 .source-page-home-v2 .quick-sec>.wrap{max-width:560px;width:calc(100% - 56px)}
 .source-page-home-v2 #tpaModal{width:min(340px,calc(100% - 48px))}
 .source-page-home-v2 #tpaModal .tpa-in{padding:18px 14px}
 .source-page-home-v2 #tpaModal h3{font-size:17px}
 .source-page-home-v2 #tpaModal input[type=search]{font-size:16px}
 .source-page-home-v2 #tpaModal .tpa-list{max-height:min(144px,22dvh)}
}
.source-page-home-v2 .btn.blue,.source-page-home-v2 .finder-search{background:#305293!important;color:#fff!important;border-color:#305293!important}
.source-page-home-v2 .submit{background:#305293!important;color:#fff!important;border-color:#305293!important}
.source-page-home-v2 .btn.blue:hover,.source-page-home-v2 .finder-search:hover,.source-page-home-v2 .submit:hover{background:#244276!important;color:#fff!important}
.source-page-home-v2 .btn.red{background:#de343a!important;color:#fff!important;border-color:#de343a!important}
.source-page-home-v2 .btn.red:hover,.source-page-home-v2 .submit:hover{background:#bd252e!important;color:#fff!important;border-color:#bd252e!important}
.source-page-home-v2 .btn.red.finder-search{background:#305293!important;border-color:#305293!important}
.source-page-home-v2 .btn.red.finder-search:hover{background:#244276!important;border-color:#244276!important}
.source-page-home-v2 .emg-band .btn.red{background:#fff!important;color:#de343a!important;border-color:#fff!important}
.source-page-home-v2 .doc-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:8px;width:100%;margin-top:auto;padding-top:14px}
.source-page-home-v2 .doc .doc-actions a{display:flex;align-self:stretch;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;height:100%;min-height:46px;padding:10px 8px!important;border:1px solid transparent;border-radius:10px;font-size:13px;line-height:1.4;text-align:center;white-space:normal}
.source-page-home-v2 .doc .doctor-book{background:#305293!important;color:#fff!important}
.source-page-home-v2 .doc .doctor-profile-link{background:#edf1f8!important;color:#305293!important;border:1px solid #d3deed}
.source-page-home-v2 .doc .doctor-book:hover{background:#244276!important}
.source-page-home-v2 .doc .ava{padding:8px 12px 0;height:240px}
.source-page-home-v2 .doc .ava img{object-position:center bottom!important}
.source-page-home-v2 .doc-b{display:flex;flex-direction:column;flex:1;padding:20px}
.source-page-home-v2 .doc p{min-height:21px;flex:0 0 auto;margin:6px 0 4px}
.source-page-home-v2 .doc{display:flex;flex-direction:column}
.source-page-home-v2 .doc h3{line-height:1.4}
.source-page-home-v2 .qk.gold i{background:#fff4dc;color:#9b6719}
.source-page-home-v2 .qk b,.source-page-home-v2 .qk small{overflow-wrap:anywhere}
.source-page-home-v2 #prModal{z-index:1024;background:#fff;color:#305293;border:1px solid #d3deed;bottom:20px}
.source-page-home-v2 #prModal:not([open]){display:none}
.source-page-home-v2 #prModal[open]{display:block}
.source-page-home-v2 #prModal .cb-x{background:#edf1f8;color:#305293;border:0;cursor:pointer}
.source-page-home-v2 .tpa-cta button{font-family:inherit}
/* Red supports the blue brand through small accents. */
.source-page-home-v2 .kicker{background:#fdf0f1!important;color:#b92832!important}
.source-page-home-v2 .kicker:before{background:#de343a!important}
.source-page-home-v2 .head h2:after{background:linear-gradient(90deg,#de343a,#305293)!important}
.source-page-home-v2 .qk.red i{background:#fdecee!important;color:#de343a!important}
.source-page-home-v2 .qk.red:hover i{background:#de343a!important;color:#fff!important}
.source-page-home-v2 .dept:before,.source-page-home-v2 .dept:nth-child(3n+2):before,.source-page-home-v2 .dept:nth-child(3n):before{background:linear-gradient(90deg,#305293,#de343a)!important}
.source-page-home-v2 .dept:hover,.source-page-home-v2 .doc:hover{border-color:#de343a}
.source-page-home-v2 .ava.ph{border-bottom-color:#de343a!important}
.source-page-home-v2 .form,.source-page-home-v2 .appt .form{border-top-color:#de343a!important}
.source-page-home-v2 .pr-tag{background:#fdecee!important;color:#b92832!important}
@media(max-width:767.98px){
 .source-page-home-v2 #prModal{left:12px;bottom:calc(90px + env(safe-area-inset-bottom,0px));width:min(320px,calc(100% - 64px))}
 .source-page-home-v2 .doc .doc-actions a{font-size:12px;min-height:48px}
 .source-page-home-v2 .hero--api+.quick-sec{margin-top:0}
 .source-page-home-v2 .hero-overlay-controls .dots{bottom:12px}
 .source-page-home-v2 .quick-row{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:12px;gap:8px;padding:8px}
 .source-page-home-v2 .qk{min-width:0;padding:12px 10px;gap:8px;border-radius:14px}
 .source-page-home-v2 .qk i{width:36px;height:36px;border-radius:11px}
 .source-page-home-v2 .qk i svg{width:20px;height:20px}
 .source-page-home-v2 .qk b{font-size:13px;line-height:1.35}
 .source-page-home-v2 .qk small{display:block;font-size:11px!important;line-height:1.4}
 .source-page-home-v2 .qk u{right:8px;top:10px;width:22px;height:22px;font-size:11px}
}

/* Keep the original doctor card treatment; booking actions use blue. */
.source-page-home-v2 .doc .ava{background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.28),transparent 60%),#305293;border-bottom:4px solid #dd9b39}
.source-page-home-v2 .doc .sp{color:#305293;font-weight:700;margin-top:3px}
@media(max-width:767.98px){
 .source-page-home-v2 #doctors .doc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;overflow:visible;scroll-snap-type:none;padding-bottom:0}
 .source-page-home-v2 #doctors .doc{width:auto;min-width:0;border-radius:14px;scroll-snap-align:none}
 .source-page-home-v2 #doctors .doc .ava{height:clamp(145px,42vw,220px);padding:6px 6px 0}
 .source-page-home-v2 #doctors .doc-b{padding:12px 10px}
 .source-page-home-v2 #doctors .doc h3{font-size:14px;line-height:1.4}
 .source-page-home-v2 #doctors .doc .sp{font-size:12px!important;line-height:1.45;overflow-wrap:anywhere}
 .source-page-home-v2 #doctors .doc p{font-size:12px!important;line-height:1.5;overflow-wrap:anywhere}
 .source-page-home-v2 #doctors .doc-actions{grid-template-columns:minmax(0,1fr);gap:6px;padding-top:10px}
 .source-page-home-v2 #doctors .doc .doc-actions a{min-width:0;min-height:44px;padding:8px 6px!important;font-size:12px}
}
.source-page-home-v2 #doctors .head{align-items:flex-start}
.source-page-home-v2 #doctors .head>div{max-width:850px}
.source-page-home-v2 #doctors .doctors-intro{max-width:760px;margin:16px 0 0;color:var(--muted);font-size:16px;line-height:1.7}
.source-page-home-v2 a.btn[href^="/book-appointment"],.source-page-home-v2 .submit{background:#305293!important;color:#fff!important;border-color:#305293!important}
.source-page-home-v2 a.btn[href^="/book-appointment"]:hover,.source-page-home-v2 .submit:hover{background:#244276!important;color:#fff!important;border-color:#244276!important}
.source-page-home-v2 .qk.red i{background:#eaf0fb!important;color:#305293!important}
.source-page-home-v2 .qk.red:hover i{background:#305293!important;color:#fff!important}
body:has(.source-page-home-v2) .site-mobile-bar>.site-mobile-book{background:#305293;color:#fff}
body:has(.source-page-home-v2) .site-mobile-bar>.site-mobile-book:hover{background:#244276}

.source-page-home-v2 #prModal{left:16px;right:auto;width:min(320px,calc(100vw - 32px));border-radius:16px;box-shadow:0 14px 40px rgba(48,82,147,.24);max-height:calc(100dvh - 130px);overflow:auto}
.source-page-home-v2 #prModal .pr-in{padding:16px;gap:8px}
.source-page-home-v2 #prModal h3{font-size:15px;line-height:1.35;padding-right:20px;color:#305293}
.source-page-home-v2 #prModal p{font-size:12.5px;line-height:1.5;color:#305293;margin:0}
.source-page-home-v2 #prModal .pr-meta{display:flex;gap:4px;flex-wrap:wrap;list-style:none;margin:0;padding:0}
.source-page-home-v2 #prModal .pr-meta li{padding:5px 9px;border-radius:999px;background:#f0f3f8;font-size:11px;font-weight:700;line-height:1.4;color:#305293}
.source-page-home-v2 #prModal .pr-tag{background:#fbedd7!important;color:#305293!important;font-size:10.5px;padding:4px 10px}
.source-page-home-v2 #prModal a.popup-cta{background:#dd9b39!important;color:#173c63!important;border:0;min-height:36px;padding:8px 14px;font-size:12px;border-radius:10px}
.source-page-home-v2 #prModal a.popup-cta:hover{background:#c98a29!important}
.source-page-home-v2 #prModal .cb-x{position:absolute;top:8px;right:8px;width:26px;height:26px;font-size:12px}
@media(max-width:767.98px){.source-page-home-v2 #prModal{left:12px;bottom:calc(90px + env(safe-area-inset-bottom,0px));width:min(320px,calc(100vw - 64px))}}

/* Insurance partners keep their brand colours and fit a readable card grid. */
.source-page-home-v2 #tpaModal{width:min(720px,calc(100vw - 40px));max-height:calc(100dvh - 40px);border-radius:22px}
.source-page-home-v2 #tpaModal .tpa-in{padding:28px;gap:14px}
.source-page-home-v2 #tpaModal h3{font-size:24px}
.source-page-home-v2 #tpaModal p{font-size:14px}
.source-page-home-v2 #tpaModal .tpa-list{grid-template-columns:repeat(2,minmax(0,1fr));max-height:min(360px,42dvh);gap:10px}
.source-page-home-v2 #tpaModal .tpa-list li{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:10px;padding:16px;min-width:0;border-radius:14px;background:#f7f9fd;font-size:14px}
.source-page-home-v2 #tpaModal .tpa-list li:before{content:none}
.source-page-home-v2 #tpaModal .tpa-logo{display:flex;align-items:center;justify-content:center;width:140px;max-width:100%;height:64px;padding:5px 8px;background:#fff;border-radius:8px}
.source-page-home-v2 #tpaModal .tpa-logo img{width:100%;height:100%;object-fit:contain;filter:none!important}
.source-page-home-v2 #tpaModal .tpa-logo>i{font-size:28px}
.source-page-home-v2 #tpaModal .tpa-check{position:absolute;right:12px;top:12px;color:#1c865f}
.source-page-home-v2 #tpaModal .tpa-cta .btn{font-size:14px;min-height:46px}

/* Keep the announcement visible on every new page load, above the mobile bar. */
.source-page-home-v2 #prModal{width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - var(--header-h,100px) - 40px)}
.source-page-home-v2 #prModal .pr-in{padding:24px;gap:12px}
.source-page-home-v2 #prModal h3{font-size:20px;line-height:1.4;padding-right:26px}
.source-page-home-v2 #prModal p{font-size:14px;line-height:1.6}
.source-page-home-v2 #prModal .pr-meta li{font-size:12px}
.source-page-home-v2 #prModal .cb-x{position:sticky;top:0;justify-self:end;width:32px;height:32px;margin-bottom:-34px;z-index:1}
.source-page-home-v2 #prModal .tpa-cta{display:grid;grid-template-columns:minmax(0,1fr);width:100%;margin:0}
.source-page-home-v2 #prModal a.popup-cta,.source-page-home-v2 #prModal .popup-query{display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:10px 12px;border-radius:10px;font-family:inherit;font-size:13px;font-weight:700;line-height:1.5;text-align:center;white-space:normal}
.source-page-home-v2 #prModal .popup-query{border:1px solid #cad8ed;background:#edf3fc;color:#073d78;cursor:pointer}
.source-page-home-v2 .side-book{overflow:hidden;isolation:isolate;background-color:#d71932;background-image:linear-gradient(135deg,rgba(255,255,255,.24),transparent 40%,rgba(255,255,255,.1) 70%,transparent);background-size:200% 200%;color:#fff;border:2px solid #ffd34e;animation:appointment-attention 3.6s cubic-bezier(.45,0,.55,1) infinite}
.source-page-home-v2 .side-book::after{content:"";position:absolute;inset:-40% -120%;pointer-events:none;background:linear-gradient(115deg,transparent 43%,rgba(255,255,255,.32) 50%,transparent 57%);transform:translateY(-70%);animation:appointment-shine 3.6s ease-in-out infinite}
.source-page-home-v2 .side-book:hover{filter:brightness(.96)}
@keyframes appointment-attention{0%,100%{background-color:#d71932;background-position:0% 0%;color:#fff;box-shadow:0 4px 18px rgba(215,25,50,.3),0 0 0 0 rgba(255,202,53,0)}50%{background-color:#ffd34e;background-position:100% 100%;color:#073d78;box-shadow:0 5px 24px rgba(255,183,35,.55),0 0 0 4px rgba(255,202,53,.18)}}
@keyframes appointment-shine{0%,20%{transform:translateY(-70%);opacity:0}35%{opacity:1}65%,100%{transform:translateY(70%);opacity:0}}
@media(max-width:767.98px){
 .source-page-home-v2 #tpaModal{width:min(340px,calc(100vw - 40px));max-height:calc(100dvh - 48px)}
 .source-page-home-v2 #tpaModal .tpa-in{padding:16px 14px;gap:10px}
 .source-page-home-v2 #tpaModal h3{font-size:19px}
 .source-page-home-v2 #tpaModal p{font-size:12px}
 .source-page-home-v2 #tpaModal .tpa-list{grid-template-columns:minmax(0,1fr);max-height:24dvh}
 .source-page-home-v2 #tpaModal .tpa-list li{flex-direction:row;align-items:center;padding:9px 26px 9px 8px;font-size:12px}
 .source-page-home-v2 #tpaModal .tpa-logo{flex:none;width:80px;height:44px}
 .source-page-home-v2 #tpaModal .tpa-check{right:8px;top:50%;transform:translateY(-50%)}
 .source-page-home-v2 #tpaModal .tpa-cta .btn{font-size:12px}
 .source-page-home-v2 #prModal{left:12px;width:min(300px,calc(100vw - 48px));max-height:min(360px,calc(100dvh - var(--header-h,100px) - 164px));bottom:calc(90px + env(safe-area-inset-bottom,0px));border-radius:14px}
 .source-page-home-v2 #prModal .pr-in{padding:14px;gap:8px}
 .source-page-home-v2 #prModal h3{font-size:15px;line-height:1.4}
 .source-page-home-v2 #prModal p{font-size:12px;line-height:1.5}
 .source-page-home-v2 #prModal .pr-meta{gap:4px}
 .source-page-home-v2 #prModal .pr-meta li{font-size:10.5px;padding:4px 7px}
 .source-page-home-v2 #prModal a.popup-cta,.source-page-home-v2 #prModal .popup-query{font-size:12px;padding:8px;min-height:44px}
}
@media(prefers-reduced-motion:reduce){.source-page-home-v2 .side-book,.source-page-home-v2 .side-book::after{animation:none!important}.source-page-home-v2 .side-book::after{display:none}}
`;
