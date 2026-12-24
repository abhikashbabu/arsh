import home from "@/content/home-v2.json";
import { escapeHtml as esc, type Ci4Speciality } from "@/lib/server-page-data";
import type { HomeFacility } from "@/lib/home-v2";

export function renderSiteFooter(specialities: Ci4Speciality[], facilities: HomeFacility[]) {
  const template = home.body.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] || "";
  const wave = home.body.match(/<div class="wave"[^>]*>[\s\S]*?<\/div>/i)?.[0] || "";
  const departments = `<div><strong>Departments</strong>${specialities.slice(0, 8).map(item => `<p><a href="/specialities/${encodeURIComponent(item.slug)}">${esc(item.title || item.name || item.slug)}</a></p>`).join("")}<p><a href="/specialities">All specialities →</a></p></div>`;
  const services = `<div><strong>Facilities &amp; services</strong>${facilities.filter(item => item.is_active !== false).map(item => `<p><a href="/facilities/${encodeURIComponent(item.slug)}">${esc(item.title)}</a></p>`).join("")}<p><a href="/facilities">All facilities →</a></p><p><a href="/doctors">Our doctors</a></p><p><a href="/blog">Health articles</a></p><p><a href="/contact">Contact our team</a></p></div>`;
  return wave + template.replace("<!--ARSH:FOOTER_DEPARTMENTS-->", departments)
    .replace("<!--ARSH:FOOTER_FACILITIES-->", services)
    .replace('href="#stories"', 'href="/patient-stories"')
    .replace('href="#doctors"', 'href="/doctors"')
    .replace('<p><a href="/international-patients">International Patients</a></p>', '<p><a href="/international-patients">International Patients</a></p><p><a href="/careers">Careers</a></p>')
    .replace('href="arsh-news-media.html"', 'href="/news-media"');
}

export const siteFooterCss = `
body>.source-page{padding-bottom:0}
body .shared-site-footer{--blue:#305293;flex-shrink:0;width:100%;margin:0;padding-top:40px;background:#fff;color:#dbe6f3;font-family:'DM Sans',sans-serif}
body:has(>.source-page-home-v2) .shared-site-footer{background:#f5f9fb radial-gradient(circle,rgba(48,82,147,.1),transparent 68%) no-repeat -160px -260px/420px 420px}
body:has(>.source-page-about) .shared-site-footer{background:#f5f6fa}
body .shared-site-footer .wave{height:70px;margin:0;padding:0;line-height:0;overflow:hidden}
body .shared-site-footer .wave svg{display:block;width:100%;height:70px}
body .shared-site-footer footer{position:static;margin:0;padding:26px 0 28px;background:#305293;color:#dbe6f3;border:0;text-align:left;font-size:14.5px;line-height:1.6}
body .shared-site-footer .wrap{box-sizing:border-box;width:calc(100% - 40px);max-width:1500px;margin-inline:auto;padding-inline:0}
body .shared-site-footer .foot-grid{display:grid;grid-template-columns:1.5fr 1.2fr 1.2fr 1fr;gap:30px;padding-bottom:24px}
body .shared-site-footer .foot-grid>div{min-width:0}
body .shared-site-footer strong{display:block;margin:0 0 12px;color:#fff;font:700 14px/1.5 Manrope,sans-serif}
body .shared-site-footer p{margin:0 0 7px;color:#dbe6f3;font-size:14.5px;line-height:1.6}
body .shared-site-footer .foot-brand p{max-width:290px;margin:0 0 12px}
body .shared-site-footer a{color:#c5d8ea;font-size:14.5px;text-decoration:none;overflow-wrap:anywhere}
body .shared-site-footer .foot-grid a{display:inline-block;padding:3px 0}
body .shared-site-footer a:hover{color:#fff}
body .shared-site-footer a:focus-visible{outline:2px solid #dd9b39;outline-offset:4px;border-radius:2px}
body .shared-site-footer .home-static-icon{display:inline-block;vertical-align:-.125em;line-height:1;font-style:normal}
body .shared-site-footer .foot-bottom{border-top:1px solid rgba(255,255,255,.12);padding-top:16px;color:#dbe6f3;font-size:13px;text-align:center}
body .shared-site-footer .foot-bottom a{color:#fff;font-size:13px;font-weight:700}
@media(min-width:992px){body .shared-site-footer .wrap{width:calc(100% - var(--site-content-inset,80px) - var(--site-content-inset,80px))}}
@media(max-width:1000px){body .shared-site-footer .foot-grid{grid-template-columns:1fr 1fr}}
@media(max-width:620px){body .shared-site-footer .foot-grid{grid-template-columns:1fr}}
`;
