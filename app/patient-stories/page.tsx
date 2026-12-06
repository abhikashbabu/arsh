import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import patientStoriesPage from "@/content/patient-stories.json";
import { getCi4 } from "@/lib/server-page-data";

export const revalidate = 60;
export const metadata: Metadata = { title: patientStoriesPage.title };

async function loadStories() {
  const stories: unknown[] = [];
  for (let page = 1; page <= 20; page++) {
    try {
      const data = await getCi4(`patient-stories?per_page=50&page=${page}`);
      if (!Array.isArray(data)) break;
      stories.push(...data);
      if (data.length < 50) break;
    } catch {
      break;
    }
  }
  return stories;
}

export default async function PatientStoriesPage() {
  const stories = await loadStories();

  const body = patientStoriesPage.body.replace('<strong>8+</strong>', '<strong id="specialityCount">0</strong>');
  return <SourcePage data={{ ...patientStoriesPage, body, css: `${patientStoriesPage.css}\n${portraitStoryCss}`, initialApiData: { stories } }} />;
}

const portraitStoryCss = `
.source-page-patient-stories .v-card{max-width:300px;margin-inline:auto}
.source-page-patient-stories .v-thumb{aspect-ratio:9/16}
.source-page-patient-stories .v-thumb img{object-fit:cover;object-position:center}
#videoModal .modal-dialog{width:min(420px,calc(56.25dvh - 67.5px));max-width:calc(100vw - 24px);margin-inline:auto}
#videoModal .modal-header{padding:12px 16px}
#videoBox{--bs-aspect-ratio:177.7777778%;aspect-ratio:9/16}
#videoBox video{object-fit:cover;object-position:center}
#videoBox iframe{border:0}
`;
