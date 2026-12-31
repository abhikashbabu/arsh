"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";
import { hasSurgeriesPerformed } from "@/public/page-scripts/doctor-surgeries.js";

export function DoctorSurgeryBadge({doctor}: {doctor:{surgeries_performed?:boolean | number | string | null}}) {
  const {language} = useLanguage();
  return hasSurgeriesPerformed(doctor) ? <span className="doctor-surgeries"><i className="bi bi-check2-circle" aria-hidden="true" /><span>{localizeText("Surgeries performed",language)}</span></span> : null;
}
