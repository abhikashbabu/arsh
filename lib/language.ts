import en from "@/lib/locales/en.json";
import hi from "@/lib/locales/hi.json";

export type Language = "en" | "hi";
export type ResponseLanguage = { requested?: Language; status?: "complete" | "partial" | "fallback"; content?: "hi" | "mixed" | "en"; reason?: string; [key: string]: unknown };
export const LANGUAGE_COOKIE = "arsh-language";
export const dictionaries: Record<Language, Record<string, string>> = { en, hi };
const hindiByKey = Object.fromEntries(Object.entries(hi).map(([key,value]) => [key.toLowerCase().replace(/\s+/g," "),value]));
const hindiLabel = (value:string) => hindiByKey[value.toLowerCase().replace(/\s+/g," ")];
export const normalizeLanguage = (value: unknown): Language => value === "hi" ? "hi" : "en";

export function localizeText(raw: unknown, language: Language): string {
  const value = String(raw ?? "");
  if (!value.trim()) return value;
  const leading = value.match(/^\s*/)?.[0] || "", trailing = value.match(/\s*$/)?.[0] || "";
  let text = value.trim();
  // Older booking templates include both languages. Keep one display label only.
  if (/\s\/\s/.test(text) && /[\u0900-\u097f]/.test(text)) {
    const [english, ...hindi] = text.split(/\s\/\s/);
    if (!/[\u0900-\u097f]/.test(english) && hindi.join(" / ").match(/[\u0900-\u097f]/)) text = language === "hi" ? hindi.join(" / ") : english;
  }
  if (language === "en") return leading + (dictionaries.en[text] || text) + trailing;
  const exact = dictionaries.hi[text] || hindiLabel(text);
  if (exact) return leading + exact + trailing;
  const punctuation = /^(.*?)(\s*[→↗↓↑:(]+)$/.exec(text);
  if (punctuation && hindiLabel(punctuation[1].trim())) return leading + hindiLabel(punctuation[1].trim()) + punctuation[2] + trailing;
  const count = /^(\d+) doctors across (\d+) specialities — one hospital$/.exec(text);
  if (count) return `${leading}${count[1]} डॉक्टर, ${count[2]} विशेषज्ञताएँ — एक अस्पताल${trailing}`;
  const patterns: Array<[RegExp, (...values: string[]) => string]> = [
    [/^(\d+)\+? years experience$/i, n => `${n}+ वर्ष का अनुभव`],
    [/^(\d+) (photos?|departments|facilities|doctors)$/i, (n, unit) => `${n} ${{photo:"फोटो",photos:"फोटो",departments:"विभाग",facilities:"सुविधाएँ",doctors:"डॉक्टर"}[unit.toLowerCase()]}`],
    [/^Showing (\d+) of (\d+) doctors$/i, (n, total) => `${total} में से ${n} डॉक्टर दिखाए जा रहे हैं`],
    [/^Showing (\d+) of (\d+) articles$/i, (n, total) => `${total} में से ${n} लेख दिखाए जा रहे हैं`],
    [/^Showing (\d+) articles?$/i, n => `${n} लेख दिखाए जा रहे हैं`],
    [/^Go to slide (\d+)$/, n => `बैनर ${n} देखें`],
    [/^Slide (\d+) of (\d+)$/, (n,total) => `${total} में से बैनर ${n}`],
    [/^Play (.+)$/, title => `${title} चलाएं`],
    [/^Apply for (.+)$/, position => `${position} के लिए आवेदन करें`],
    [/^Book (?:a|an) (.+) Consultation in Gaya$/i, speciality => `गया में ${speciality} परामर्श बुक करें`],
    [/^Meet Our (.+) Doctors in Gaya$/i, speciality => `गया में हमारे ${speciality} डॉक्टरों से मिलें`],
    [/^What Our (.+) Patients in Gaya Say$/i, speciality => `गया में हमारे ${speciality} मरीजों के अनुभव`],
    [/^(\d+) min read$/, n => `${n} मिनट का लेख`],
    [/^(\d+) years(?: of experience)?$/, n => `${n} वर्ष का अनुभव`],
    [/^Call (\+?[\d\s]+)$/, phone => `${phone} पर कॉल करें`],
    [/^Call 24x7 emergency at (.+)$/, phone => `24×7 आपातकाल के लिए ${phone} पर कॉल करें`],
    [/^The (.+?) field is required\.$/, field => `कृपया ${localizeText(field.replace(/_/g," "),language)} भरें।`],
    [/^Please upload a (.+) file\.$/, extensions => `कृपया ${extensions} फ़ाइल अपलोड करें।`],
    [/^ARSH on (.+) \(opens in a new tab\)$/, service => `${service} पर अर्श (नए टैब में खुलेगा)`],
    [/^Please use (\d+) characters or fewer\.$/, n => `कृपया ${n} या कम अक्षर दर्ज करें।`],
    [/^Your resume must be (\d+) MB or smaller\.$/, n => `बायोडाटा ${n} MB या छोटा होना चाहिए।`],
    [/^Please enter your (.+)\.$/, field => `कृपया ${localizeText(field, language)} दर्ज करें।`],
  ];
  for (const [pattern, replace] of patterns) { const match = pattern.exec(text); if (match) return leading + replace(...match.slice(1)) + trailing; }
  return leading + text + trailing;
}

export function localizeMessage(value:string, language:Language, fallback:string) {
  const translated = localizeText(value, language);
  return language === "hi" && translated === value && /[a-zA-Z]{3}/.test(value) && !/[\u0900-\u097f]/.test(value) ? localizeText(fallback, language) : translated;
}

/** Local dictionaries translate visible UI only; names, IDs, values, links and scripts stay intact. */
export function localizeHtml(html: string, language: Language) {
  if (language === "hi") html = html.replace(/Book an\s*(<span\b[^>]*>)Appointment(<\/span>)/g, (_all,open,close) => `${open}अपॉइंटमेंट${close} बुक करें`);
  if (language === "hi") html = html.replace(/Showing\s*<b>(\d+)<\/b>\s*of\s*<b>(\d+)<\/b>\s*doctors/gi, (_all,n,total) => `कुल <b>${total}</b> डॉक्टरों में से <b>${n}</b> दिखाए जा रहे हैं`);
  // An option without value submits its text. Pin that original value before translating.
  html = html.replace(/<option(\s[^>]*)?>([^<]*)<\/option>/gi, (all,attrs = "",text) => /\bvalue\s*=/i.test(attrs) ? all : `<option${attrs} value="${text.replace(/"/g,"&quot;")}">${text}</option>`);
  html = html.replace(/([^<>]+?)\s\/\s<span lang="hi">([^<]+)<\/span>/g, (_all, english, hindi) => language === "hi" ? `${english.match(/^\s*/)?.[0] || ""}${english.trim().startsWith("(") ? "(" : ""}${hindi}` : english);
  let excluded = false;
  return html.split(/(<[^>]+>)/g).map(part => {
    if (part.startsWith("<")) {
      if (/^<(script|style)\b/i.test(part)) excluded = true;
      if (/^<\/(script|style)\b/i.test(part)) excluded = false;
      if (excluded || part.startsWith("<!--")) return part;
      return part.replace(/\b(placeholder|aria-label|title)="([^"]*)"/g, (_all, attr, value) => `${attr}="${localizeText(value, language).replace(/"/g, "&quot;")}"`);
    }
    if (excluded) return part;
    const decoded = part.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ");
    const translated = localizeText(decoded, language);
    return translated === decoded ? part : translated.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }).join("");
}
