import { getRequestLanguage } from "@/lib/request-language";
import { localizeHtml } from "@/lib/language";
import { getCi4 } from "@/lib/server-page-data";
import { renderSiteFooter } from "@/lib/site-footer";

export async function SiteFooter() {
  const language = await getRequestLanguage();
  const [departments, facilities] = await Promise.allSettled([getCi4("specialities"), getCi4("facilities")]);
  const specialities = departments.status === "fulfilled" && Array.isArray(departments.value) ? departments.value : [];
  const services = facilities.status === "fulfilled" && Array.isArray(facilities.value) ? facilities.value : [];
  return <div className="shared-site-footer" dangerouslySetInnerHTML={{ __html: localizeHtml(renderSiteFooter(specialities, services), language) }} />;
}
