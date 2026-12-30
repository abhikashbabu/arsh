"use client";
import { localizeReactTree } from "@/lib/localize-react";
import { useLanguage } from "@/components/LanguageProvider";


import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function BackToTop() {
  const language = useLanguage().language;
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > 320);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  if (!visible) return null;

  return localizeReactTree(<button id="arsh-back-to-top" type="button" aria-label="Back to top" title="Back to top" onClick={() => {
    window.scrollTo({ top: 0, left: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6M12 8v12" /></svg></button>, language);
}

