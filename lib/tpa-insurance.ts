import { escapeHtml as esc } from "@/lib/server-page-data";

// Official brand assets for the current feed, which does not yet include logos.
const insurerLogos: [RegExp, string][] = [
  [/aditya\s*birla/i, "aditya-birla.jpg"], [/bajaj/i, "bajaj.gif"],
  [/chola/i, "chola.png"], [/manipal\s*cigna/i, "manipal-cigna.png"],
  [/niva\s*bupa/i, "niva-bupa.svg"], [/tata\s*aig/i, "tata-aig.png"], [/zuno|edelweiss/i, "zuno.svg"],
];

function insurerCard(item: Record<string, unknown>) {
  const name = String(item.name).trim();
  const uploaded = [item.logo_url, item.image_url].find(value => typeof value === "string" && /^(https?:\/\/|\/(?!\/))/i.test(value));
  const brand = insurerLogos.find(([pattern]) => pattern.test(String(item.value || name)))?.[1];
  const logo = uploaded || (brand ? `/images/insurance/${brand}` : "");
  const mark = logo ? `<img src="${esc(String(logo))}" alt="" width="120" height="54" loading="lazy">` : '<i class="bi bi-shield-check" aria-hidden="true"></i>';
  return `<li data-tpa-search="${esc(`${name} ${typeof item.value === "string" ? item.value : ""}`)}"><span class="tpa-logo">${mark}</span><span class="tpa-name">${esc(name)}</span><i class="bi bi-check-circle-fill tpa-check" aria-hidden="true"></i></li>`;
}

export function renderTpaInsurance(data:unknown) {
  const seen = new Set<string>();
  const items = (Array.isArray(data) ? data : []).filter(item => {
    if (!item || [false,0,"0"].includes(item.is_active) || typeof item.name !== "string" || !item.name.trim()) return false;
    const key = String(item.id ?? item.name.trim().toLowerCase());
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  const message = Array.isArray(data) ? "No insurers or TPAs are currently listed. Please contact our team." : "Insurance information is temporarily unavailable. Please contact our team.";
  return `<dialog id="tpaModal" class="cb tpa" aria-labelledby="tpa-title"><div class="tpa-in"><button type="button" class="cb-x" data-close aria-label="Close insurance information">✕</button><h3 id="tpa-title">Empanelled TPA &amp; insurance</h3><p>Cashless treatment may be available with the insurers and TPAs below.</p><label class="visually-hidden" for="tpaSearch">Search insurer or TPA</label><input type="search" id="tpaSearch" placeholder="Search your insurer or TPA..." autocomplete="off" aria-controls="tpaList"${items.length ? "" : " disabled"}><ul class="tpa-list" id="tpaList" aria-label="Empanelled insurers and TPAs">${items.map(insurerCard).join("")}</ul><p class="tpa-none" id="tpaEmpty" role="status"${items.length ? " hidden" : ""}>${items.length ? "No matching insurer or TPA found." : message}</p><p class="tpa-note">Cashless approval depends on your policy and the insurer’s terms. Please carry your insurance card and a photo ID. Our team helps with pre-authorisation and claim paperwork.</p><div class="tpa-cta"><a class="btn" href="tel:+919262260554"><i class="bi bi-telephone-fill" aria-hidden="true"></i> Call +91 92622 60554</a><button class="btn outline" type="button" data-cb="callback">Request call back</button></div></div></dialog>`;
}
