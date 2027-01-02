import home from "@/content/home-v2.json";
import { escapeHtml as esc, type Ci4Speciality } from "@/lib/server-page-data";
import type { HomeFacility } from "@/lib/home-v2";

const socialLinks = [
  { name: "Facebook", icon: "facebook", url: "https://www.facebook.com/arshsuperspeciality" },
  { name: "X / Twitter", icon: "twitter-x", url: "https://twitter.com/arshhospital" },
  { name: "Instagram", icon: "instagram", url: "https://www.instagram.com/arshsuperspeciality/" },
  { name: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/company/74732897/" },
  { name: "YouTube", icon: "youtube", url: "https://www.youtube.com/channel/UCnWo3_GGwVhdDN7zBaAiFIQ" },
];

export function renderSiteFooter(specialities: Ci4Speciality[], facilities: HomeFacility[]) {
  const template = home.body.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] || "";
  const wave = home.body.match(/<div class="wave"[^>]*>[\s\S]*?<\/div>/i)?.[0] || "";
  const departments = `<div><strong>Departments</strong>${specialities.slice(0, 8).map(item => `<p><a href="/specialities/${encodeURIComponent(item.slug)}">${esc(item.title || item.name || item.slug)}</a></p>`).join("")}<p><a href="/specialities">All specialities →</a></p></div>`;
  const services = `<div class="foot-facilities"><strong>Facilities &amp; services</strong>${facilities.filter(item => item.is_active !== false).slice(0, 6).map(item => `<p><a href="/facilities/${encodeURIComponent(item.slug)}">${esc(item.title)}</a></p>`).join("")}<p><a href="/facilities">All facilities →</a></p></div>`;
  const socials = `<nav class="foot-social" aria-label="Follow ARSH on social media">${socialLinks.map(link => `<a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" title="${esc(link.name)}" aria-label="ARSH on ${esc(link.name)} (opens in a new tab)"><i class="bi bi-${link.icon}" aria-hidden="true"></i></a>`).join("")}</nav>`;
  return wave + template.replace("<!--ARSH:FOOTER_DEPARTMENTS-->", departments)
    .replace("<!--ARSH:FOOTER_FACILITIES-->", services)
    .replace('<div><strong>Patient care</strong>', '<div class="foot-patient-care"><strong>Patient care</strong>')
    .replace(/(<div class="foot-brand">[\s\S]*?)(<\/div>)/, (_match, brand: string, closing: string) => brand + socials + closing)
    .replace('href="#stories"', 'href="/patient-stories"')
    .replace('href="#doctors"', 'href="/doctors"')
    .replace('<p><a href="/book-appointment">Appointments</a></p>', '<p><a href="/book-appointment">Appointments</a></p><p><a href="/appointment-status">Appointment Status</a></p>')
    .replace('<p><a href="/international-patients">International Patients</a></p>', '<p><a href="/international-patients">International Patients</a></p><p><a href="/careers">Careers</a></p><p><a href="/blog">Blog</a></p>')
    .replace('href="arsh-news-media.html"', 'href="/news-media"');
}

export const siteFooterCss = `
body>.source-page{padding-bottom:0}
body .shared-site-footer{--blue:#305293;flex-shrink:0;width:100%;margin:0;padding-top:24px;background:#fff;color:#dbe6f3;font-family:'DM Sans',sans-serif}
body:has(>.source-page-home-v2) .shared-site-footer{background:#f5f9fb radial-gradient(circle,rgba(48,82,147,.1),transparent 68%) no-repeat -160px -260px/420px 420px}
body:has(>.source-page-about) .shared-site-footer{background:#f5f6fa}
body .shared-site-footer .wave{height:46px;margin:0;padding:0;line-height:0;overflow:hidden}
body .shared-site-footer .wave svg{display:block;width:100%;height:46px}
body .shared-site-footer footer{position:static;margin:0;padding:20px 0;background:#305293;color:#dbe6f3;border:0;text-align:left;font-size:14.5px;line-height:1.5}
body .shared-site-footer .wrap{box-sizing:border-box;width:calc(100% - 40px);max-width:1500px;margin-inline:auto;padding-inline:0}
body .shared-site-footer .foot-grid{display:grid;grid-template-columns:1.5fr 1.2fr 1.2fr 1fr;gap:26px;padding-bottom:18px}
body .shared-site-footer .foot-grid>div{min-width:0}
body .shared-site-footer strong{display:block;margin:0 0 12px;color:#fff;font:700 14px/1.5 Manrope,sans-serif}
body .shared-site-footer p{margin:0 0 4px;color:#dbe6f3;font-size:14.5px;line-height:1.5}
body .shared-site-footer .foot-brand p{max-width:290px;margin:0 0 12px}
body .shared-site-footer a{color:#c5d8ea;font-size:14.5px;text-decoration:none;overflow-wrap:anywhere}
body .shared-site-footer .foot-grid a{display:inline-block;padding:2px 0}
body .shared-site-footer .foot-grid>div:not(.foot-brand) p{display:flex;align-items:flex-start}
body .shared-site-footer a:hover{color:#fff}
body .shared-site-footer a:focus-visible{outline:2px solid #dd9b39;outline-offset:4px;border-radius:2px}
body .shared-site-footer .home-static-icon{display:inline-block;vertical-align:-.125em;line-height:1;font-style:normal}
body .shared-site-footer .foot-social{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
body .shared-site-footer .foot-social a{display:grid;place-items:center;flex:none;width:38px;height:38px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:50%;background:rgba(255,255,255,.08);color:#fff;font-size:17px;line-height:1;transition:background .2s,border-color .2s,transform .2s}
body .shared-site-footer .foot-social a:hover{background:#d7192e;border-color:#d7192e;color:#fff;transform:translateY(-2px)}
body .shared-site-footer .foot-social i{line-height:1}
@media(prefers-reduced-motion:reduce){body .shared-site-footer .foot-social a{transition:none}}
body .shared-site-footer .foot-bottom{border-top:1px solid rgba(255,255,255,.12);padding-top:16px;color:#dbe6f3;font-size:13px;text-align:center}
body .shared-site-footer .foot-bottom a{color:#fff;font-size:13px;font-weight:700}
@media(min-width:992px){body .shared-site-footer .wrap{width:calc(100% - var(--site-content-inset,80px) - var(--site-content-inset,80px))}}
@media(max-width:1000px){body .shared-site-footer .foot-grid{grid-template-columns:1fr 1fr}}
@media(max-width:620px){body .shared-site-footer .foot-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 18px}body .shared-site-footer .foot-brand,body .shared-site-footer .foot-patient-care{grid-column:1/-1}body .shared-site-footer .foot-patient-care{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px}body .shared-site-footer .foot-patient-care strong{grid-column:1/-1}body .shared-site-footer .foot-grid a{padding-block:4px}body .shared-site-footer .foot-bottom{line-height:1.7}}
`;
