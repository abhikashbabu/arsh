import { getCi4, escapeHtml as escape } from "@/lib/server-page-data";
import { normalizeDoctorDirectory, doctorDirectoryCard, DIRECTORY_PAGE_SIZE, type DoctorDirectory } from "@/public/page-scripts/doctor-directory.js";

const base = (process.env.CI4_API_BASE_URL || "https://arsh.appsredx.com/api/v1").replace(/\/+$/, "");

async function fetchDoctors() {
  const doctors: unknown[] = [], seen = new Set<string>();
  for (let page = 1; ; page++) {
    const response = await fetch(`${base}/doctors?page=${page}&per_page=50`, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Doctors API unavailable");
    const payload = await response.json();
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
  return doctors;
}

export async function getDoctorDirectory(): Promise<DoctorDirectory> {
  const [doctors, departments] = await Promise.all([fetchDoctors(), getCi4("specialities").catch(() => [])]);
  const directory = normalizeDoctorDirectory({ doctors, specialities: Array.isArray(departments) ? departments : [], savedAt: Date.now() });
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
