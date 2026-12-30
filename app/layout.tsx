import { localizedMetadata } from "@/lib/localized-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { LanguageProvider } from "@/components/LanguageProvider";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import homePage from "@/content/home.json";
import { SharedSiteHeader } from "@/components/SharedSiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { siteFooterCss } from "@/lib/site-footer";
import { ApiIconTheme } from "@/components/ApiIconTheme";
import { ApiMediaFallback } from "@/components/ApiMediaFallback";
import { MobileBottomBar, mobileBottomBarCss } from "@/components/MobileBottomBar";
import { siteNavigationCss } from "@/lib/site-navigation";
import { backToTopCss, responsivePageSpacingCss } from "@/lib/site-layout";
import { BackToTop } from "@/components/BackToTop";

// The shared header must have its own base styles when a page scopes its CSS.
const pageHeroMarker = homePage.css.indexOf("/* Hero slider */");
const baseCss = pageHeroMarker >= 0 ? homePage.css.slice(0, pageHeroMarker) : homePage.css;
// Protect the Home header's styles from CSS bundled with legacy page templates.
const headerBasics = baseCss.slice(baseCss.indexOf("/* Header */"), baseCss.indexOf("/* Search modal */"))
  .replaceAll(".site-header", "#arsh-site-header")
  .replace(/\.(logo|main-nav|menu-btn|search-btn)\b/g, "#arsh-site-header .$1");
const headerButton = (baseCss.match(/\.btn-arsh\{[^}]+\}/)?.[0] || "").replace(".btn-arsh", "#arsh-site-header .header-cta");
const sharedHeaderCss = `${baseCss}\n${headerBasics}\n${headerButton}
body #arsh-ai-strip{display:none}
#arsh-site-header .header-cta{background:#305293;color:#fff;border-color:#305293}
#arsh-site-header .header-cta:hover{background:#244276;border-color:#244276}
#arsh-site-header,#drawer,#searchModal{--navy:#073d78;--navy-dark:#052f5e;--blue:#1267bd;--red:#d7192e;--pale:#eef7fd;--line:#dce9f4;--muted:#5f7387;font-family:'DM Sans',Arial,sans-serif;font-size:1rem;line-height:1.5;letter-spacing:normal;color:#173c63}
#arsh-site-header .wrap{box-sizing:border-box;width:100%;max-width:1320px;margin-inline:auto;padding-inline:1.25rem}
@media(min-width:1920px){#arsh-site-header .wrap{max-width:1560px}}
@media(min-width:2560px){#arsh-site-header .wrap{max-width:1900px}}
@media(min-width:3200px){#arsh-site-header .wrap{max-width:2200px}}
${siteNavigationCss}
body img.doctor-photo{object-fit:contain!important;object-position:center;transform:none!important}
body .doctor-card{position:relative;isolation:isolate}
body .doctor-card .doctor-profile-link{position:static;transform:none}
body .doctor-card .doctor-profile-link::after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit}
body .doctor-card a:not(.doctor-profile-link),body .doctor-card button{position:relative;z-index:2}
body .doctor-card:has(.doctor-profile-link:focus-visible){outline:3px solid #073d78;outline-offset:3px}
${mobileBottomBarCss}
${backToTopCss}
${responsivePageSpacingCss}
${siteFooterCss}
html[lang="hi"] body,html[lang="hi"] :is(button,input,select,textarea,h1,h2,h3,h4,h5,h6,p,label,summary,strong,small,a,.kicker,.cap){font-family:'Noto Sans Devanagari','DM Sans',sans-serif!important;letter-spacing:normal}
.arsh-language-switch{display:flex;align-items:center;gap:4px;flex:none;font:600 11px/1.5 'DM Sans','Noto Sans Devanagari',sans-serif}
.arsh-language-switch button{border:0;border-radius:6px;padding:6px;background:transparent;color:#305293;cursor:pointer;white-space:nowrap}
.arsh-language-switch button[aria-pressed="true"]{background:#edf2fa;color:#073d78}
.arsh-language-switch button:focus-visible{outline:2px solid #de343a}
.drawer .arsh-language-switch{padding:12px 20px;font-size:15px;border-bottom:1px solid #dce9f4;justify-content:center}
.arsh-language-status{font-size:12px;color:#66788d;padding:4px 20px;margin:0}
@media(max-width:1199.98px){.site-header>.wrap>.arsh-language-switch{display:none}}
@media(min-width:1200px) and (max-width:1399.98px){#arsh-site-header>.wrap{gap:5px}#arsh-site-header .main-nav a,#arsh-site-header .mega-trigger{padding-inline:5px;font-size:13px}#arsh-site-header .logo img{width:100px}#arsh-site-header .header-emergency{padding:6px;gap:5px;font-size:11px}#arsh-site-header .header-cta{padding-inline:10px;font-size:12px}.arsh-language-switch{gap:1px}.arsh-language-switch button{padding:5px 3px;font-size:10px}}
html[lang="hi"] #arsh-site-header .main-nav{gap:0}
html[lang="hi"] #arsh-site-header .main-nav a,html[lang="hi"] #arsh-site-header .mega-trigger{padding-inline:7px;font-size:13px}
html[lang="hi"] .consultation-name small,html[lang="en"] .consultation-name small{display:none}
html[lang="hi"] .arsh-menu-item b,html[lang="hi"] .dsubmenu a{overflow-wrap:anywhere;white-space:normal;line-height:1.6}

`;

export async function generateMetadata():Promise<Metadata> { return localizedMetadata({
  title: "ARSH Super Speciality Hospital",
  description: "ARSH Super Speciality Hospital, Gaya, Bihar",
}); }

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = await getRequestLanguage();
  return (
    <html lang={language}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: sharedHeaderCss }} />
      </head>
      <body>
        <ApiIconTheme />
        <ApiMediaFallback />
        <LanguageProvider initialLanguage={language}>
        <SharedSiteHeader />
        {children}
        <SiteFooter />
        <MobileBottomBar />
        <BackToTop />
        </LanguageProvider>
      </body>
    </html>
  );
}
