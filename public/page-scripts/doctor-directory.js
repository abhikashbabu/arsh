import { doctorLabel } from './doctor-label.js';
import { hasSurgeriesPerformed, doctorSurgeriesBadge } from './doctor-surgeries.js';
import { orderDoctors, orderSpecialities } from './display-order.js';

/** @typedef {import('../../lib/doctor-profile').DoctorProfileData} DirectoryDoctor */
/** @typedef {{id: string | number, name: string, title?: string, slug: string, description?: string, concerns?: string[], search_text?: string}} DirectorySpeciality */
/** @typedef {{doctors: DirectoryDoctor[], specialities: DirectorySpeciality[], savedAt: number, language?: string, responseLanguage?: import('../../lib/language').ResponseLanguage}} DoctorDirectory */

export const DIRECTORY_PAGE_SIZE = 12;
export const DIRECTORY_CACHE_TTL = 15 * 60 * 1000;
export const DIRECTORY_CACHE_KEY = 'arsh:doctor-directory:v1';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => typeof value === 'string' ? value.trim() : '';
const hasId = value => typeof value === 'string' || typeof value === 'number';

/** Keep only public directory fields in browser storage. @returns {DoctorDirectory | null} */
export function normalizeDoctorDirectory(value) {
  if (!value || !Array.isArray(value.doctors) || !Array.isArray(value.specialities) || !Number.isFinite(value.savedAt) || value.savedAt <= 0) return null;
  const seen = new Set();
  const doctors = value.doctors.filter(d => d && hasId(d.id) && text(d.name) && text(d.slug) && !seen.has(String(d.id)) && seen.add(String(d.id))).map(d => ({
    id: d.id, name: text(d.name), slug: text(d.slug), search_text:text(d.search_text),
    ...(hasId(d.speciality_id) ? {speciality_id:d.speciality_id} : {}),
    speciality: text(d.speciality), designation: text(d.designation), qualification: text(d.qualification),
    experience: typeof d.experience === 'number' || typeof d.experience === 'string' ? d.experience : '',
    status: text(d.status), photo_url: text(d.photo_url), description: text(d.description), surgeries_performed:hasSurgeriesPerformed(d),
  }));
  if (value.doctors.length && !doctors.length) return null;
  const specialities = value.specialities.filter(s => s && hasId(s.id) && (text(s.name) || text(s.title))).map(s => ({
    id:s.id, name:text(s.name) || text(s.title), title:text(s.title), slug:text(s.slug), description:text(s.description), search_text:text(s.search_text),
    concerns:Array.isArray(s.concerns) ? s.concerns.filter(c => typeof c === 'string').map(c => c.trim()) : [],
  }));
  return {doctors:orderDoctors(doctors),specialities:orderSpecialities(specialities),savedAt:value.savedAt,language:value.language === 'hi' ? 'hi' : 'en',...(value.responseLanguage ? {responseLanguage:value.responseLanguage} : {})};
}

const cacheKey = language => language === 'hi' ? `${DIRECTORY_CACHE_KEY}:hi` : DIRECTORY_CACHE_KEY;
export function readDoctorDirectoryCache(storage, language='en') {
  try {
    const cached = JSON.parse(storage?.getItem(cacheKey(language)) || 'null');
    const normalized = cached?.version === 2 ? normalizeDoctorDirectory(cached) : null;
    return normalized?.language === language ? normalized : null;
  } catch { return null; }
}

export function storeDoctorDirectoryCache(storage, directory) {
  try { storage?.setItem(cacheKey(directory.language), JSON.stringify({version:2,...directory})); } catch { /* Storage is optional. */ }
}

const pendingDirectories = new Map();
/** Reuse fresh data; stale data stays visible while one shared refresh runs. */
export async function loadDoctorDirectory({seed,storage,fetchDirectory,onUpdate,now=Date.now(),language='en'}) {
  const candidates = [normalizeDoctorDirectory(seed),readDoctorDirectoryCache(storage,language)].filter(Boolean).filter(d => d.language === language && d.savedAt <= now + 60_000);
  const current = candidates.sort((a,b) => b.savedAt - a.savedAt)[0];
  if (current) {
    onUpdate(current);
    storeDoctorDirectoryCache(storage,current);
    if (now - current.savedAt < DIRECTORY_CACHE_TTL) return current;
  }
  try {
    if (!pendingDirectories.has(language)) pendingDirectories.set(language, Promise.resolve().then(fetchDirectory).finally(() => { pendingDirectories.delete(language); }));
    const next = normalizeDoctorDirectory(await pendingDirectories.get(language));
    if (!next || next.language !== language) throw new Error('Invalid doctors directory response');
    storeDoctorDirectoryCache(storage,next);
    onUpdate(next);
    return next;
  } catch (error) {
    if (current) return current;
    throw error;
  }
}

/** @param {DoctorDirectory} directory */
export function filterDirectoryDoctors(directory, {query='',department='',doctor=''} = {}) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const departments = new Map(directory.specialities.map(s => [String(s.id),s]));
  return directory.doctors.filter(item => {
    if (department && String(item.speciality_id) !== department) return false;
    if (doctor && String(item.id) !== doctor) return false;
    if (!words.length) return true;
    const speciality = departments.get(String(item.speciality_id));
    const haystack = [item.search_text,item.name,item.speciality,item.designation,item.qualification,item.description,speciality?.search_text,speciality?.name,speciality?.title,speciality?.description,...(speciality?.concerns || [])].join(' ').toLocaleLowerCase();
    return words.every(word => haystack.includes(word));
  });
}

function imageAttributes(doctor) {
  const original = text(doctor.photo_url);
  const optimizable = /^https:\/\/arsh\.appsredx\.com\/api\/v1\/doctors\/[a-z0-9-]+\/photo$/i.test(original);
  const source = optimizable ? `/_next/image?url=${encodeURIComponent(original)}&w=384&q=75` : /^(https?:\/\/|\/(?!\/))/i.test(original) ? original : '/images/doctor-placeholder.svg';
  const responsive = optimizable ? ` srcset="${esc(`/_next/image?url=${encodeURIComponent(original)}&w=256&q=75`)} 256w, ${esc(`/_next/image?url=${encodeURIComponent(original)}&w=640&q=75`)} 640w" sizes="(max-width:575px) 108px, 230px"` : '';
  return `src="${esc(source)}"${responsive}`;
}

/** @param {DirectoryDoctor} doctor */
export function doctorDirectoryCard(doctor, index=0) {
  const label = doctorLabel(doctor);
  const booking = new URLSearchParams({doctor:String(doctor.id)});
  if (doctor.speciality_id != null) booking.set('speciality_id',String(doctor.speciality_id));
  const experience = String(doctor.experience ?? '').trim();
  const experienceLabel = /^\d+(?:\.\d+)?$/.test(experience) ? Number(experience) > 0 ? `${experience}+ years experience` : '' : experience;
  return `<div class="col"><article class="dcard doctor-card"><div class="dph"><img class="doctor-photo" ${imageAttributes(doctor)} alt="${esc(doctor.name)}" width="230" height="280" loading="${index < 2 ? 'eager' : 'lazy'}" decoding="async">${label ? `<span class="bar">${esc(label)}</span>` : ''}</div><div class="dbody"><h3>${esc(doctor.name)}</h3>${label ? `<div class="dsub">${esc(label)}</div>` : ''}<div class="dq"><b>Qualification:</b> ${esc(doctor.qualification || 'Details available at appointment')}</div>${doctorSurgeriesBadge(doctor)}<div class="dmeta"><span><i class="bi bi-award" aria-hidden="true"></i>${esc(experienceLabel || doctor.status || 'Appointments available')}</span><span><i class="bi bi-calendar-check" aria-hidden="true"></i>${esc(doctor.status || 'Appointments available')}</span></div><div class="dact"><a class="btn btn-arsh" href="/book-appointment?${esc(booking.toString())}">Book Appointment</a><a class="btn btn-ghost doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View Profile</a></div></div></article></div>`;
}
