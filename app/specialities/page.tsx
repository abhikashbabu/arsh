import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import specialitiesPage from "@/content/specialities.json";
import { SourcePage } from "@/components/SourcePage";
import { Ci4Speciality, getCi4, renderSpecialitiesBody } from "@/lib/server-page-data";

export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: specialitiesPage.title }); }
export const revalidate = 60;

export default async function SpecialitiesPage() {
  let items: Ci4Speciality[] = [];
  try {
    const data = await getCi4("specialities");
    if (Array.isArray(data)) items = data as Ci4Speciality[];
  } catch {
    // Never replace missing API data with the original eight demo departments.
  }
  const body = renderSpecialitiesBody(specialitiesPage.body, items);
  return <SourcePage data={{ ...specialitiesPage, body, css: `${specialitiesPage.css}\n.source-page-specialities .sp-icon img{display:block;width:32px;height:32px;object-fit:contain}\n.source-page-specialities [id^="department-"]{scroll-margin-top:calc(var(--header-h,94px) + 20px)}` }} />;
}
