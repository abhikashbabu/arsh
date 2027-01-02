"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";
import type { AppointmentReceiptData } from "@/lib/appointment-status-client";
import receipt from "@/content/appointment-thank-you.json";

const css = receipt.css.replaceAll(".source-page-book-appointment #thanksView", ".appointment-history-receipt") + `
.appointment-history-receipt .ty{width:100%}
.appointment-history-receipt .ty-head{text-align:left}
.appointment-history-receipt .ty-head h2{color:#fff;margin:0;border:0;padding:0;scroll-margin-top:calc(var(--header-h,94px) + 16px)}
.appointment-history-receipt .ty-error{padding:12px;border:1px solid #edbdc5;border-radius:8px;color:#a4152c;background:#fff1f3;font-size:14px}
.appointment-history-receipt .ty-btn:disabled{opacity:.6}
@media(max-width:560px){.appointment-history-receipt .ty{margin:12px 0}}
@media print{body:has(.appointment-history-receipt) :is(#arsh-site-header,#arsh-ai-strip,.shared-site-footer,.site-mobile-bar,#arsh-back-to-top,#arsh-language-toggle){display:none!important}}
`;

export function AppointmentHistoryReceipt({ appointment, phone, busy, error, back, reload }: {
  appointment: AppointmentReceiptData; phone: string; busy: boolean; error: string; back: () => void; reload: () => void;
}) {
  const { language } = useLanguage(), t = (text: string) => localizeText(text, language);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); title.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, []);
  const status = String(appointment.status).toLowerCase();
  const statusText = t(({ pending: "Pending confirmation", confirmed: "Confirmed appointment", cancelled: "Cancelled", completed: "Completed" } as Record<string, string>)[status] || appointment.status);
  const date = appointment.date ? new Date(`${appointment.date.slice(0, 10)}T00:00:00`) : null;
  const dateText = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : t("To be assigned");
  const fee = appointment.consultation_fee;
  const money = fee != null && Number.isFinite(Number(fee)) && Number(fee) >= 0 ? new Intl.NumberFormat(language === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(fee)) : t("Fee confirmed at hospital");
  const contact = appointment.phone || phone;
  const genderAge = [appointment.gender ? t(appointment.gender) : "", appointment.age != null ? `${appointment.age} ${t("years")}` : ""].filter(Boolean).join(", ");
  return <div className="appointment-history-receipt">
    <style dangerouslySetInnerHTML={{ __html: css }} />
    <article className="ty" aria-busy={busy}>
      <header className="ty-head"><div className="ty-check" aria-hidden="true"><i className="bi bi-calendar2-check" /></div><div><h2 ref={title} tabIndex={-1}>{t("Appointment details")}</h2><p>{t("Appointment reference")}: {appointment.id}</p></div></header>
      <div className="ty-body">
        {busy && <p role="status">{t("Loading appointment details…")}</p>}
        {error && <div className="ty-error" role="alert">{t(error)} <button type="button" className="ty-btn" onClick={reload} disabled={busy}>{t("Try again")}</button></div>}
        <div className="ty-token"><dl><dt>{t("Token number")}</dt><dd>{appointment.token_number || t("To be assigned")}</dd></dl><span className="ty-badge">{statusText}</span></div>
        <dl className="ty-slot"><div><dt>{t("Doctor")}</dt><dd>{appointment.doctor_name || t("To be assigned")}</dd></div><div><dt>{t("Date")}</dt><dd>{dateText}</dd></div><div><dt>{t(status === "confirmed" ? "Time slot" : "Preferred time")}</dt><dd>{appointment.start ? appointment.start.slice(0, 5) : t("To be assigned")}</dd></div></dl>
        {(appointment.name || genderAge) && <section><h3>{t("Patient details")}</h3><dl className="ty-grid"><div><dt>{t("Name")}</dt><dd>{appointment.name || "—"}</dd></div><div><dt>{t("Mobile")}</dt><dd>{contact.startsWith("+") ? contact : `+91 ${contact}`}</dd></div><div><dt>{t("Gender and age")}</dt><dd>{genderAge || "—"}</dd></div></dl></section>}
        {(appointment.speciality_name || appointment.type || fee != null) && <section><h3>{t("Visit and payment")}</h3><dl className="ty-grid"><div><dt>{t("Speciality")}</dt><dd>{appointment.speciality_name || "—"}</dd></div><div><dt>{t("Visit type")}</dt><dd>{appointment.type ? t(appointment.type) : "—"}</dd></div><div><dt>{t("Consultation fee")}</dt><dd>{money} {fee != null && `(${t("Pay at hospital")})`}</dd></div></dl></section>}
        {String(appointment.type).toLowerCase() === "emergency" && !["completed", "cancelled"].includes(status) && <p className="ty-alert"><strong>{t("Medical emergency?")}</strong> {t("Do not wait for confirmation. Go to the nearest emergency department or call 112 now.")}</p>}
        {status === "pending" && <section><h3>{t("What happens next")}</h3><ol className="ty-next"><li>{t("Our team calls you on your mobile number.")}</li><li>{t("We confirm your doctor and time.")}</li><li>{t("You visit the hospital and pay at the counter.")}</li></ol></section>}
        <div className="ty-actions"><button type="button" className="ty-btn" onClick={back}>{t("Back to appointments")}</button><button type="button" className="ty-btn primary" onClick={() => window.print()} disabled={busy}>{t("Print or save as PDF")}</button><Link className="ty-btn" href="/book-appointment">{t("Book another appointment")}</Link></div>
      </div>
    </article>
  </div>;
}
