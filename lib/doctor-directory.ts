import { getCi4, escapeHtml as escape } from "@/lib/server-page-data";
import { readPublicApi } from "@/lib/public-api";
import { getRequestLanguage } from "@/lib/request-language";
import type { Language, ResponseLanguage } from "@/lib/language";
import { normalizeDoctorDirectory, doctorDirectoryCard, DIRECTORY_PAGE_SIZE, type DoctorDirectory } from "@/public/page-scripts/doctor-directory.js";

async function fetchDoctors(language:Language) {
  const doctors: unknown[] = [], seen = new Set<string>();
  let responseLanguage:ResponseLanguage | undefined;
  for (let page = 1; ; page++) {
    const payload = await readPublicApi(`doctors?page=${page}&per_page=50&lang=${language}`, 300);
    if (payload.language && (!responseLanguage || payload.language.status !== "complete")) responseLanguage = payload.language;
    if (payload?.ok === false || !Array.isArray(payload.data)) throw new Error("Invalid doctors response");
    const before = doctors.length;
    for (const doctor of payload.data) {
      if (doctor && doctor.id != null && !seen.has(String(doctor.id))) { seen.add(String(doctor.id)); doctors.push(doctor); }
    }
    const total = Number(payload.meta?.total);
    if (!payload.data.length) {
      if (Number.isFinite(total) && doctors.length < total) throw new Error("Incomplete doctors response");
      break;
    }
    if ((Number.isFinite(total) && doctors.length >= total) || (!Number.isFinite(total) && payload.data.length < 50)) break;
    if (doctors.length === before) throw new Error("Incomplete doctors response");
  }
  return {doctors,responseLanguage};
}

export async function getDoctorDirectory(selectedLanguage?:Language): Promise<DoctorDirectory> {
  const language = selectedLanguage || await getRequestLanguage();
  const [result, departments, english, englishDepartments] = await Promise.all([fetchDoctors(language), getCi4(`specialities?lang=${language}`).catch(() => []), language === "hi" ? fetchDoctors("en").catch(() => null) : null, language === "hi" ? getCi4("specialities?lang=en").catch(() => []) : []]);
  // Search keeps its original English vocabulary; translated names are display-only.
  const originals = new Map((english?.doctors || []).map((doctor:any) => [String(doctor.id), doctor]));
  const doctors = result.doctors.map((doctor:any) => {
    const original = originals.get(String(doctor.id));
    return original ? {...doctor,search_text:[original.name,original.speciality,original.designation,original.qualification,original.description].filter(Boolean).join(" ")} : doctor;
  });
  const originalDepartments = new Map((Array.isArray(englishDepartments) ? englishDepartments : []).map((item:any) => [String(item.id),item]));
  const specialities = (Array.isArray(departments) ? departments : []).map((item:any) => {
    const original = originalDepartments.get(String(item.id));
    return original ? {...item,search_text:[original.name,original.title,original.description,...(original.concerns || [])].filter(Boolean).join(" ")} : item;
  });
  const directory = normalizeDoctorDirectory({ doctors, specialities, savedAt: Date.now(), language, responseLanguage:result.responseLanguage });
  if (!directory) throw new Error("Invalid doctors directory");
  if (!directory.specialities.length) {
    directory.specialities = [...new Map(directory.doctors.filter(d => d.speciality_id != null && d.speciality).map(d => [String(d.speciality_id), { id: d.speciality_id!, name: d.speciality!, slug: "" }])).values()];
  }
  return directory;
}

export function renderDoctorDirectoryBody(body: string, directory: DoctorDirectory | null) {
  if (!directory) return body.replace('<div class="count" id="count" aria-live="polite"></div>', '<div class="count" id="count" aria-live="polite">Doctors are temporarily unavailable. Please try again.</div>');
  const shown = directory.doctors.slice(0, DIRECTORY_PAGE_SIZE);
  return body
    .replace('<div class="row row-cols-1 g-3" id="grid"></div>', `<div class="row row-cols-1 g-3" id="grid">${shown.map(doctorDirectoryCard).join("")}</div>`)
    .replace('<div class="count" id="count" aria-live="polite"></div>', `<div class="count" id="count" aria-live="polite">Showing <b>${shown.length}</b> of <b>${directory.doctors.length}</b> doctors</div>`)
    .replace('<select class="form-select" id="dept"><option value="">All departments</option></select>', `<select class="form-select" id="dept"><option value="">All departments</option>${directory.specialities.map(s => `<option value="${escape(s.id)}" data-slug="${escape(s.slug)}">${escape(s.title || s.name)}</option>`).join("")}</select>`)
    .replace('<select class="form-select" id="doc"><option value="">Select doctor</option></select>', `<select class="form-select" id="doc"><option value="">Select doctor</option>${directory.doctors.map(d => `<option value="${escape(d.id)}">${escape(d.name)}</option>`).join("")}</select>`);
}

export const doctorDirectoryCss = `
.source-page-doctors #loader{display:none!important}
.source-page-doctors #grid{min-height:100px}
.source-page-doctors .dcard{animation:none}
`;
