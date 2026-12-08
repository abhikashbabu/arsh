import type { Metadata } from "next";
import type { ReactNode } from "react";
import homePage from "@/content/home.json";
import { SiteHeader } from "@/components/SiteHeader";
import { ApiIconTheme } from "@/components/ApiIconTheme";
import { NavigationCache } from "@/components/NavigationCache";
import { siteNavigationCss } from "@/lib/site-navigation";

const pageHeroMarker = homePage.css.indexOf("/* Page hero */");
const sharedHeaderCss = `${pageHeroMarker >= 0 ? homePage.css.slice(0, pageHeroMarker) : ""}\n${siteNavigationCss}
body img.doctor-photo{object-fit:contain!important;object-position:center;transform:none!important}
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
        <NavigationCache />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
