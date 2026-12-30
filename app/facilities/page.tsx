import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import facilitiesPage from "@/content/facilities.json";
import { facilitiesPageCss, renderFacilitiesBody, type Facility } from "@/lib/facilities-page";
import { getCi4 } from "@/lib/server-page-data";

export const revalidate = 60;

export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: facilitiesPage.title }); }

export default async function FacilitiesPage() {
  let facilities: Facility[] = [];
  try {
    const data = await getCi4("facilities");
    if (Array.isArray(data)) facilities = data as Facility[];
  } catch {
    // Public API reads already use the last successful response or published snapshot.
  }

  return (
    <SourcePage
      data={{
        ...facilitiesPage,
        body: renderFacilitiesBody(facilitiesPage.body, facilities),
        css: `${facilitiesPage.css}\n${facilitiesPageCss}`,
      }}
    />
  );
}
