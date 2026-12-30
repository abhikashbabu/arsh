// Next bundles and legacy page modules share one cancellation registry in the browser.
const localState = {language:undefined,generation:0,pending:new Set()};
const state = () => typeof window === 'undefined' ? localState : (window.__arshLocalizedApiState ||= {language:undefined,generation:0,pending:new Set()});
export const currentLanguage = () => state().language || (typeof document !== 'undefined' && document.documentElement.lang === 'hi' ? 'hi' : 'en');
export function setApiLanguage(language) {
  const next = language === 'hi' ? 'hi' : 'en';
  const shared = state();
  if (next !== currentLanguage()) { shared.generation++; for (const controller of shared.pending) controller.abort(); shared.pending.clear(); }
  shared.language = next;
}
export function localizedApiUrl(path, params = {}, language = currentLanguage()) {
  const url = new URL(path, 'http://arsh.local');
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  url.searchParams.set('lang', language === 'hi' ? 'hi' : 'en');
  return /^https?:\/\//i.test(path) ? url.href : url.pathname + url.search;
}
/** GET only. No automatic retries or browser translation calls. POST URLs/values stay unchanged. */
export async function publicGet(path, params = {}, options = {}) {
  const shared = state(), requestGeneration = shared.generation, controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once:true });
  if (options.signal?.aborted) controller.abort();
  shared.pending.add(controller);
  try {
    const response = await fetch(localizedApiUrl(path, params), { ...options, method:'GET', headers:{Accept:'application/json',...options.headers}, credentials:'omit', cache:'no-store', signal:controller.signal });
    const payload = await response.json();
    if (controller.signal.aborted || requestGeneration !== shared.generation) throw new DOMException('Language changed', 'AbortError');
    if (!response.ok || payload?.ok === false) throw new Error(payload?.message || (response.status === 429 ? 'Please try again later.' : 'Unable to load data. Please try again.'));
    if (typeof window !== 'undefined' && payload?.language) window.dispatchEvent(new CustomEvent('arsh:api-language', {detail:payload.language}));
    return payload;
  } finally { shared.pending.delete(controller); options.signal?.removeEventListener('abort', abort); }
}
