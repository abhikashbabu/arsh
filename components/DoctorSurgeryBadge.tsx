"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";
import { doctorSurgeryCount } from "@/public/page-scripts/doctor-surgeries.js";

export function DoctorSurgeryBadge({doctor}: {doctor:{surgeries_performed?:boolean | number | string | null}}) {
  const {language} = useLanguage();
  const count = doctorSurgeryCount(doctor);
  return count ? <span className="doctor-surgeries"><i className="bi bi-check2-circle" aria-hidden="true" /><span>{count} {localizeText("Surgeries performed",language)}</span></span> : null;
}
