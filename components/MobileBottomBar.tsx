import { localizeReactTree } from "@/lib/localize-react";
import { getRequestLanguage } from "@/lib/request-language";
import Link from "next/link";

export async function MobileBottomBar() {
  const language = await getRequestLanguage();
  return localizeReactTree(<nav className="site-mobile-bar" aria-label="Quick patient links">
    <a className="site-mobile-action" href="tel:+919262260554"><span className="bi bi-telephone" aria-hidden="true" />Call</a>
    <Link className="site-mobile-action site-mobile-book" href="/book-appointment"><span className="bi bi-calendar2-check" aria-hidden="true" />Book</Link>
    <Link className="site-mobile-action" href="/doctors"><span className="bi bi-person-badge" aria-hidden="true" />Doctors</Link>
    <a className="site-mobile-action" href="https://www.google.com/maps/search/?api=1&query=ARSH+Super+Speciality+Hospital+Gaya" target="_blank" rel="noopener noreferrer"><span className="bi bi-geo-alt" aria-hidden="true" />Directions</a>
  </nav>, language);
}

export const mobileBottomBarCss = `
body>.site-mobile-bar{display:none}
@media(max-width:767.98px){
  body:has(>.site-mobile-bar){padding-bottom:calc(68px + env(safe-area-inset-bottom,0px))!important}
  body>.site-mobile-bar{position:fixed;inset:auto 0 0;z-index:1020;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;height:calc(68px + env(safe-area-inset-bottom,0px));box-sizing:border-box;padding:7px 8px calc(7px + env(safe-area-inset-bottom,0px));border-top:1px solid #dce7ee;background:#fff;font-family:'DM Sans',Arial,sans-serif;box-shadow:0 -3px 16px rgba(7,61,120,.06)}
  body>.site-mobile-bar>.site-mobile-action{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;min-height:48px;margin:0;padding:7px 2px;box-sizing:border-box;border:0;border-radius:9px;background:#eaf2fb;color:#305293;font-size:12.5px;font-weight:800;line-height:1.2;text-align:center;text-decoration:none;white-space:nowrap}
  body>.site-mobile-bar>.site-mobile-action>span{font-size:16px;line-height:20px}
  body>.site-mobile-bar>.site-mobile-book{background:#de343a;color:#fff}
  body>.site-mobile-bar>.site-mobile-action:hover{background:#dce9f7;color:#073d78}
  body>.site-mobile-bar>.site-mobile-book:hover{background:#c8252c;color:#fff}
  body>.site-mobile-bar>.site-mobile-action:focus-visible{outline:3px solid #073d78;outline-offset:2px}
}
`;
