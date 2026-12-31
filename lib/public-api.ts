import { getRequestLanguage, recordResponseLanguage } from "@/lib/request-language";
import { filterPublicApiPayload, getPublicApiSnapshot, isPublicApiResource, publicApiPath, withLocalMedia, type PublicApiPayload } from "@/lib/public-api-snapshot";

const base = (process.env.CI4_API_BASE_URL || "https://arsh.appsredx.com/api/v1").replace(/\/+$/, "");
const successful = new Map<string, PublicApiPayload>();
const completeLists = new Map<string, PublicApiPayload>();
const removed = new Set<string>();
function reported(payload:PublicApiPayload) { recordResponseLanguage(payload.language); return payload; }

export class PublicApiError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

function validPayload(resource: string, payload: any): payload is PublicApiPayload {
  if (!payload || typeof payload !== "object" || payload.ok === false || !Object.hasOwn(payload, "data")) return false;
  if (payload.data === null && resource.includes("/")) return true;
  if (["specialities", "facilities", "doctors", "blogs", "patient-stories", "sliders", "popups", "tpa-insurance"].includes(resource) || resource.startsWith("news-media/")) return Array.isArray(payload.data);
  return Boolean(payload.data && typeof payload.data === "object" && !Array.isArray(payload.data));
}

/** Public GET data only. Booking availability and submissions never use a fallback. */
export async function readPublicApi(path: string, revalidate = 60): Promise<PublicApiPayload> {
  const language = new URL(path, "https://api.invalid/").searchParams.get("lang") === "hi" ? "hi" : new URL(path, "https://api.invalid/").searchParams.has("lang") ? "en" : await getRequestLanguage();
  const localized = new URL(path.replace(/^\/+/, ""), "https://api.invalid/");
  localized.searchParams.set("lang", language);
  path = localized.pathname.slice(1) + localized.search;
  const { resource, params, key } = publicApiPath(path);
  const resourceKey = `${resource}:${language}`;
  const eligible = isPublicApiResource(resource);
  try {
    const response = await fetch(`${base}/${key}`, { next: { revalidate }, credentials:"omit", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
    if (!response.ok) {
      const transient = response.status >= 500 || [408, 425, 429].includes(response.status);
      if (!transient && eligible) { removed.add(resourceKey); successful.delete(key); }
      throw new PublicApiError(`Hospital API returned ${response.status}`, response.status);
    }
    const payload = await response.json();
    if (!validPayload(resource, payload)) throw new PublicApiError("Invalid public API response");
    if (eligible && resource !== "search") {
      successful.set(key, structuredClone(payload)); removed.delete(resourceKey);
      const unfiltered = !["q", "category", "speciality_id", "department_id"].some(name => params.get(name)) && (!params.has("page") || params.get("page") === "1");
      if (unfiltered && Array.isArray(payload.data) && (payload.meta?.total == null || payload.data.length >= Number(payload.meta.total))) completeLists.set(resourceKey, structuredClone(payload));
      if (successful.size > 256) successful.delete(successful.keys().next().value!);
    }
    return reported(payload);
  } catch (error) {
    if (error instanceof PublicApiError && error.status < 500 && ![408, 425, 429].includes(error.status)) throw error;
    if (!eligible || removed.has(resourceKey)) throw error;
    const cached = successful.get(key);
    if (cached) return reported(withLocalMedia(cached));
    const fullList = completeLists.get(resourceKey);
    // An English search must not be matched against translated display strings.
    if (fullList && Array.isArray(fullList.data) && !(language === "hi" && params.get("q"))) return reported(filterPublicApiPayload(path, fullList));
    const snapshot = getPublicApiSnapshot(path);
    if (snapshot) return reported(snapshot);
    throw error;
  }
}
