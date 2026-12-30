"use client";

import { createContext, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGE_COOKIE, localizeHtml, localizeText, normalizeLanguage, type Language, type ResponseLanguage } from "@/lib/language";
import { setApiLanguage } from "@/public/page-scripts/localized-api.js";

const Context = createContext({ language:"en" as Language, setLanguage:(_value:Language) => {}, pending:false });
export const useLanguage = () => useContext(Context);

export function LanguageProvider({ initialLanguage, children }: { initialLanguage:Language; children:ReactNode }) {
  const [language, update] = useState(initialLanguage), [pending, startTransition] = useTransition();
  const router = useRouter();
  const setLanguage = (value:Language) => {
    const next = normalizeLanguage(value);
    setApiLanguage(next);
    document.documentElement.lang = next;
    document.cookie = `${LANGUAGE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    try { localStorage.setItem(LANGUAGE_COOKIE, next); } catch {}
    update(next);
    startTransition(() => router.refresh());
  };
  useEffect(() => {
    document.documentElement.lang = language;
    setApiLanguage(language);
    const runtime = window as any;
    runtime.ArshI18n = { language, t:(text:string) => localizeText(text, language), html:(html:string) => localizeHtml(html, language) };
  }, [language]);
  useEffect(() => {
    try { const saved = localStorage.getItem(LANGUAGE_COOKIE); if (saved === "hi" && initialLanguage === "en" && !document.cookie.includes(`${LANGUAGE_COOKIE}=`)) setLanguage("hi"); } catch {}
    const sync = (event:StorageEvent) => { if (event.key === LANGUAGE_COOKIE && event.newValue && event.newValue !== document.documentElement.lang) setLanguage(normalizeLanguage(event.newValue)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return <Context.Provider value={{language,setLanguage,pending}}>{children}</Context.Provider>;
}

export function LanguageSwitcher() {
  const {language,setLanguage,pending} = useLanguage();
  return <div id="arsh-language-toggle" className="arsh-language-switch" role="group" aria-label="Language / भाषा" aria-busy={pending}>
    <button type="button" lang="en" title="English" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button><button type="button" lang="hi" title="हिन्दी" aria-pressed={language === "hi"} onClick={() => setLanguage("hi")}>हिन्दी</button>
  </div>;
}

export function ApiLanguageStatus({initialStatus}: {initialStatus?:ResponseLanguage}) {
  const {language} = useLanguage();
  const [status, setStatus] = useState<ResponseLanguage | null>(initialStatus || null);
  useEffect(() => {
    setStatus(initialStatus || null);
    const receive = (event:Event) => {
      const detail = (event as CustomEvent<ResponseLanguage>).detail;
      if (detail.requested === language) setStatus(previous => previous?.status === "fallback" ? previous : detail);
    };
    window.addEventListener("arsh:api-language", receive);
    return () => window.removeEventListener("arsh:api-language", receive);
  }, [language, initialStatus]);
  return language === "hi" && status && status.status !== "complete" ? <p className="arsh-language-status" role="status">कुछ सामग्री अभी अंग्रेज़ी में उपलब्ध है।</p> : null;
}
