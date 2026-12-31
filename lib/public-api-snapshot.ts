import type { ResponseLanguage } from "@/lib/language";
import saved from "@/content/api-snapshot/public-data.json";
import media from "@/content/api-snapshot/media.json";

export type PublicApiPayload = { ok?: boolean; data: any; meta?: Record<string, any>; language?: ResponseLanguage };
type Snapshot = { version: number; capturedAt: string; resources: Record<string, PublicApiPayload> };
const snapshot = saved as unknown as Snapshot;
const images = media as Record<string, string>;
const collections = new Set(["specialities", "facilities", "doctors", "blogs", "patient-stories", "sliders", "popups", "tpa-insurance"]);

export function publicApiPath(path: string) {
  const url = new URL(path.replace(/^\/+/, ""), "https://public-api.invalid/");
  url.searchParams.sort();
  return { resource: url.pathname.slice(1), params: url.searchParams, key: url.pathname.slice(1) + url.search };
}

export function isPublicApiResource(resource: string) {
  return collections.has(resource) || ["home", "news-media", "careers", "search"].includes(resource)
    || /^(?:specialities|facilities|doctors|blogs)\/[a-z0-9%-]+$/i.test(resource)
    || /^specialities\/\d+\/concerns$/.test(resource)
    || /^news-media\/(?:photo-gallery|press-releases|media-coverage|events-csr)$/.test(resource);
}

export function withLocalMedia(value: any): any {
  if (typeof value === "string") return images[value] || value;
  if (Array.isArray(value)) return value.map(withLocalMedia);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, withLocalMedia(entry)]));
  return value;
}

function matchesQuery(item: any, query: string) {
  const text = [item.name, item.title, item.headline, item.speciality, item.designation, item.description, item.excerpt, item.content_html].join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean).every(word => text.includes(word));
}

export function filterPublicApiPayload(path: string, source: PublicApiPayload): PublicApiPayload {
  const { resource, params } = publicApiPath(path);
  if (!Array.isArray(source.data)) return withLocalMedia(source);
  let items = source.data.filter(item => item && ![false, 0, "0"].includes(item.is_published) && ![false, 0, "0"].includes(item.is_active));
  const q = params.get("q") || "", department = params.get("speciality_id") || params.get("department_id");
  if (q) items = items.filter(item => matchesQuery(item, q));
  if (department) items = items.filter(item => String(item.speciality_id ?? item.department_id ?? item.department?.id) === department);
  const category = params.get("category");
  if (category) items = items.filter(item => String(item.category_value || item.category || "").toLowerCase() === category.toLowerCase());
  const paginated = params.has("page") || params.has("per_page") || resource === "doctors" || resource === "blogs";
  if (!paginated) return withLocalMedia({ ...source, ok: true, data: items });
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const perPage = Math.max(1, Math.min(resource === "doctors" ? 50 : 100, Math.floor(Number(params.get("per_page")) || (resource === "doctors" ? 12 : 6))));
  return withLocalMedia({ ...source, ok: true, data: items.slice((page - 1) * perPage, page * perPage), meta: { ...source.meta, total: items.length, page, per_page: perPage } });
}

export function getPublicApiSnapshot(path: string): PublicApiPayload | null {
  const { resource, params } = publicApiPath(path);
  if (!isPublicApiResource(resource)) return null;
  if (resource === "search") {
    const q = params.get("q") || "";
    return withLocalMedia({ ok: true, data: Object.fromEntries(["doctors", "specialities", "blogs"].map(kind => [kind, q ? (snapshot.resources[kind]?.data || []).filter((item: any) => matchesQuery(item, q)) : []])), ...(params.get("lang") === "hi" ? {language:{requested:"hi",status:"fallback",content:"en",reason:"frontend_snapshot"}} : {}) });
  }
  let result = snapshot.resources[resource];
  if (!result && resource.startsWith("specialities/") && !resource.endsWith("/concerns")) {
    const slug = decodeURIComponent(resource.slice("specialities/".length));
    const id = /^(\d+)-/.exec(slug)?.[1] || ({ orthopaedics: "3", cardiology: "1" } as Record<string, string>)[slug];
    const item = (snapshot.resources.specialities?.data || []).find((entry: any) => id ? String(entry.id) === id : entry.slug?.replace(/-hospital-in-gaya-bihar$/, "") === slug);
    if (item) result = snapshot.resources[`specialities/${encodeURIComponent(item.slug)}`];
  }
  if (!result) return null;
  const fallback = filterPublicApiPayload(path, result);
  return params.get("lang") === "hi" ? {...fallback, language:{requested:"hi",status:"fallback",content:"en",reason:"frontend_snapshot"}} : fallback;
}

export const publicSnapshotCapturedAt = snapshot.capturedAt;
