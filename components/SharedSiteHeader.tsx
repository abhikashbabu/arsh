import { getRequestLanguage } from "@/lib/request-language";
import { SiteHeader } from "@/components/SiteHeader";
import { getCi4 } from "@/lib/server-page-data";
import { headerMenuEntries, type HeaderMenuData } from "@/lib/header-menu-cache";

export async function SharedSiteHeader() {
  const language = await getRequestLanguage();
  // getCi4 shares the existing 60-second server data cache with the page/footer.
  const results = await Promise.allSettled([getCi4("specialities"), getCi4("facilities")]);
  const initialMenu: HeaderMenuData = { specialities: null, facilities: null };
  (["specialities", "facilities"] as const).forEach((kind, index) => {
    const result = results[index];
    if (result.status === "fulfilled" && Array.isArray(result.value)) initialMenu[kind] = headerMenuEntries(result.value, kind);
  });
  return <SiteHeader initialMenu={initialMenu} initialLanguage={language} />;
}
