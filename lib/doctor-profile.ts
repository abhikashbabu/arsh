import { cache } from "react";
import { getCi4 } from "@/lib/server-page-data";

export type DoctorProfileData = {
  id: string | number;
  slug: string;
  name: string;
  surgeries_performed?: boolean | number | string | null;
  speciality_id?: string | number;
  speciality?: string | null;
  designation?: string | null;
  qualification?: string;
  experience?: number | string;
  status?: string;
  photo_url?: string | null;
  description?: string;
  search_text?: string;
  fees?: Record<string, number | string>;
  pay_at_hospital?: boolean;
  days?: Array<number | string>;
  schedule?: Array<{ start?: string; end?: string; mins?: number | string }>;
};

export const getDoctorProfile = cache(async (slug: string): Promise<DoctorProfileData | null> => {
  try {
    const doctor = await getCi4(`doctors/${encodeURIComponent(slug)}`);
    return doctor?.id != null && doctor?.name ? doctor as DoctorProfileData : null;
  } catch {
    return null;
  }
});

export function doctorBookingUrl(doctor: DoctorProfileData) {
  const params = new URLSearchParams({ doctor: String(doctor.id) });
  if (doctor.speciality_id != null) params.set("speciality_id", String(doctor.speciality_id));
  return `/book-appointment?${params}`;
}

export function consultationDays(days: DoctorProfileData["days"] = []) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return [...new Set(days.map(day => {
    const value = String(day).trim();
    if (!value) return "";
    const number = Number(value);
    return Number.isInteger(number) && number >= 0 && number <= 7 ? names[number % 7] : value;
  }).filter(Boolean))];
}

export function consultationTime(value?: string) {
  if (!value) return "";
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]), minute = Number(match[2]);
  if (hour > 23 || minute > 59) return value;
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

export function consultationFees(fees: DoctorProfileData["fees"] = {}) {
  return Object.entries(fees).flatMap(([key, value]) => {
    if (value == null || String(value).trim() === "") return [];
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 ? [{ key, label: key.replace(/[_-]+/g, " "), amount }] : [];
  });
}
