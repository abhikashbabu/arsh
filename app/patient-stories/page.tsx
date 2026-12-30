import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import patientStoriesPage from "@/content/patient-stories.json";
import { getCi4 } from "@/lib/server-page-data";

export const revalidate = 60;
export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: patientStoriesPage.title }); }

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

  const body = patientStoriesPage.body.replace('<strong>8+</strong>', '<strong id="specialityCount">0</strong>')
    .replace(/<div class="modal fade" id="videoModal"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/, "");
  return <SourcePage data={{ ...patientStoriesPage, body, needsBootstrap: false, css: `${patientStoriesPage.css}\n${portraitStoryCss}`, initialApiData: { stories } }} />;
}

const portraitStoryCss = `
.source-page-patient-stories .v-card{max-width:300px;margin-inline:auto}
.source-page-patient-stories .v-thumb{aspect-ratio:9/16}
.source-page-patient-stories .v-thumb img{object-fit:cover;object-position:center}
.source-page-patient-stories .v-start{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:transparent;cursor:pointer;z-index:1;text-align:left}
.source-page-patient-stories .v-start:focus-visible{outline:3px solid #1267bd;outline-offset:-4px}
.source-page-patient-stories .v-start::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 45%,rgba(4,24,44,.55));pointer-events:none}
.source-page-patient-stories .v-thumb.is-playing::after,.source-page-patient-stories .v-thumb.is-playing .v-start{display:none}
.source-page-patient-stories .v-thumb .v-inline-player{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:center;background:#000;border:0;z-index:3}
`;
