// Public data belongs to this browser document: internal navigation reuses it,
// while a browser reload (including Ctrl+F5) creates a fresh cache.
const responses = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
const PUBLIC_RESOURCE = /^(?:home|sliders|specialities|facilities|doctors|blogs|patient-stories)(?:\/[a-z0-9-]+)?$/i;

export type ApiParams = Record<string, string | number | undefined>;

export function ci4Url(path: string, params: ApiParams = {}) {
  const [resource, search = ""] = path.replace(/^\/+/, "").split("?", 2);
  const query = new URLSearchParams(search);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  query.sort();
  return `/api/ci4/${resource}${query.size ? `?${query}` : ""}`;
}

async function download(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || payload?.ok === false) {
    const errors = Array.isArray(payload?.errors) ? payload.errors.join(" ") : payload?.message;
    throw new Error(errors || `Request failed (${response.status})`);
  }
  return JSON.stringify(payload);
}

export async function getBrowserApi(path: string, params: ApiParams = {}) {
  const url = ci4Url(path, params);
  const resource = url.slice("/api/ci4/".length).split("?")[0];
  // Search, appointment availability and submissions must stay live.
  if (typeof window === "undefined" || !PUBLIC_RESOURCE.test(resource)) {
    return JSON.parse(await download(url));
  }
  const saved = responses.get(url);
  if (saved !== undefined) return JSON.parse(saved);

  let request = pending.get(url);
  if (!request) {
    request = download(url).then((body) => {
      responses.set(url, body);
      return body;
    }).finally(() => { pending.delete(url); });
    pending.set(url, request);
  }
  // Each caller gets its own value, so legacy page scripts cannot mutate the cache.
  return JSON.parse(await request);
}
