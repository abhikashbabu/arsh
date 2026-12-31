import { escapeHtml as esc } from "@/lib/server-page-data";

export function renderTpaInsurance(data:unknown) {
  const seen = new Set<string>();
  const items = (Array.isArray(data) ? data : []).filter(item => {
    if (!item || [false,0,"0"].includes(item.is_active) || typeof item.name !== "string" || !item.name.trim()) return false;
    const key = String(item.id ?? item.name.trim().toLowerCase());
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  const message = Array.isArray(data) ? "No insurers or TPAs are currently listed. Please contact our team." : "Insurance information is temporarily unavailable. Please contact our team.";
  return `<dialog id="tpaModal" class="cb tpa" aria-labelledby="tpa-title"><div class="tpa-in"><button type="button" class="cb-x" data-close aria-label="Close insurance information">✕</button><h3 id="tpa-title">Empanelled TPA &amp; insurance</h3><p>Cashless treatment may be available with the insurers and TPAs below.</p><label class="visually-hidden" for="tpaSearch">Search insurer or TPA</label><input type="search" id="tpaSearch" placeholder="Search your insurer or TPA..." autocomplete="off" aria-controls="tpaList"${items.length ? "" : " disabled"}><ul class="tpa-list" id="tpaList" aria-label="Empanelled insurers and TPAs">${items.map(item => `<li data-tpa-search="${esc(`${item.name} ${typeof item.value === "string" ? item.value : ""}`)}">${esc(item.name.trim())}</li>`).join("")}</ul><p class="tpa-none" id="tpaEmpty" role="status"${items.length ? " hidden" : ""}>${items.length ? "No matching insurer or TPA found." : message}</p><p class="tpa-note">Cashless approval depends on your policy and the insurer’s terms. Please carry your insurance card and a photo ID. Our team helps with pre-authorisation and claim paperwork.</p><div class="tpa-cta"><a class="btn" href="tel:+919262260554"><i class="bi bi-telephone-fill" aria-hidden="true"></i> Call +91 92622 60554</a><button class="btn outline" type="button" data-cb="callback">Request call back</button></div></div></dialog>`;
}
