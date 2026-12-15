import type { Metadata } from "next";
import type { ReactNode } from "react";
import homePage from "@/content/home.json";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { siteFooterCss } from "@/lib/site-footer";
import { ApiIconTheme } from "@/components/ApiIconTheme";
import { MobileBottomBar, mobileBottomBarCss } from "@/components/MobileBottomBar";
import { siteNavigationCss } from "@/lib/site-navigation";
import { responsivePageSpacingCss } from "@/lib/site-layout";

// The shared header must have its own base styles when a page scopes its CSS.
const pageHeroMarker = homePage.css.indexOf("/* Hero slider */");
const sharedHeaderCss = `${pageHeroMarker >= 0 ? homePage.css.slice(0, pageHeroMarker) : homePage.css}\n${siteNavigationCss}
body img.doctor-photo{object-fit:contain!important;object-position:center;transform:none!important}
body .doctor-card{position:relative;isolation:isolate}
body .doctor-card .doctor-profile-link{position:static;transform:none}
body .doctor-card .doctor-profile-link::after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit}
body .doctor-card a:not(.doctor-profile-link),body .doctor-card button{position:relative;z-index:2}
body .doctor-card:has(.doctor-profile-link:focus-visible){outline:3px solid #073d78;outline-offset:3px}
${mobileBottomBarCss}
${responsivePageSpacingCss}
${siteFooterCss}
`;

export const metadata: Metadata = {
  title: "ARSH Super Speciality Hospital",
  description: "ARSH Super Speciality Hospital, Gaya, Bihar",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: sharedHeaderCss }} />
      </head>
      <body>
        <ApiIconTheme />
        <SiteHeader />
        {children}
        <SiteFooter />
        <MobileBottomBar />
      </body>
    </html>
  );
}
