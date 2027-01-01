import { escapeHtml as esc } from "@/lib/server-page-data";

export type HomePopup = {
  id: string | number;
  badge?: string;
  title?: string;
  location?: string;
  date_text?: string;
  time_text?: string;
  description?: string;
  button_text?: string;
  button_url?: string;
  is_active?: boolean | number | string;
  updated_at?: string;
};

export function renderHomePopup(items: HomePopup[] = []) {
  const item = items.find(entry => entry && [true, 1, "1"].includes(entry.is_active as boolean | number | string) && entry.title?.trim());
  if (!item) return "";
  const key = JSON.stringify([item.id, item.updated_at, item.badge, item.title, item.location, item.date_text, item.time_text, item.description, item.button_text, item.button_url]);
  const metadata = [item.location, item.date_text, item.time_text].filter(value => value?.trim()).map(value => `<li>${esc(value!)}</li>`).join("");
  const url = item.button_url?.trim() || "";
  const safeUrl = /^(?:https?:\/\/|\/(?!\/)|tel:|mailto:)/i.test(url);
  const cta = safeUrl && item.button_text?.trim() ? `<div class="tpa-cta"><a class="btn popup-cta" href="${esc(url)}"${/^https?:\/\//i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(item.button_text)}</a></div>` : "";
  return `<dialog id="prModal" class="cb pr" aria-labelledby="prTitle" data-popup-key="${esc(key)}"><div class="pr-in"><button type="button" class="cb-x" data-close aria-label="Dismiss hospital popup">✕</button>${item.badge?.trim() ? `<span class="pr-tag">${esc(item.badge)}</span>` : ""}<h3 id="prTitle">${esc(item.title!)}</h3>${metadata ? `<ul class="pr-meta">${metadata}</ul>` : ""}${item.description?.trim() ? `<p>${esc(item.description)}</p>` : ""}${cta}<button class="popup-query" type="button" data-cb="callback">Have a query about this? <span aria-hidden="true">→</span></button></div></dialog>`;
}
