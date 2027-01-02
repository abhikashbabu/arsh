"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";
import { appointmentStatusPost, AppointmentStatusError, type AppointmentHistoryItem } from "@/lib/appointment-status-client";
import styles from "./status.module.css";

export default function AppointmentStatus() {
  const { language } = useLanguage(), t = (value: string) => localizeText(value, language);
  const [phone, setPhone] = useState(""), [searchedPhone, setSearchedPhone] = useState("");
  const [records, setRecords] = useState<AppointmentHistoryItem[]>([]), [page, setPage] = useState(0), [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null), pending = useRef(false);
  function clear() {
    controller.current?.abort(); controller.current = null; pending.current = false;
    setBusy(false); setPhone(""); setSearchedPhone(""); setRecords([]); setPage(0); setMore(false); setError("");
  }
  useEffect(() => () => controller.current?.abort(), []);
  async function history(number: string, nextPage: number) {
    if (pending.current || !/^[6-9]\d{9}$/.test(number)) return;
    const request = new AbortController(); controller.current?.abort(); controller.current = request;
    pending.current = true; setBusy(true); setError("");
    if (nextPage === 1) { setRecords([]); setSearchedPhone(""); setPage(0); setMore(false); }
    try {
      const response = await appointmentStatusPost("history", { phone: number, page: nextPage, per_page: 10 }, request.signal);
      if (request.signal.aborted) return;
      if (!Array.isArray(response.data)) throw new AppointmentStatusError("Appointment status is currently unavailable. Please try again later or contact the hospital.");
      const items = response.data as AppointmentHistoryItem[];
      setRecords(previous => nextPage === 1 ? items : [...new Map([...previous, ...items].map(item => [String(item.id), item])).values()]);
      setSearchedPhone(number); setPage(nextPage); setMore(nextPage < Number(response.meta?.last_page || 1));
    } catch (failure) {
      if (request.signal.aborted) return;
      setError(failure instanceof AppointmentStatusError ? failure.message : "Appointment status is currently unavailable. Please try again later or contact the hospital.");
    } finally {
      if (controller.current === request) { pending.current = false; setBusy(false); }
    }
  }
  function search(event: FormEvent) { event.preventDefault(); void history(phone, 1); }
  const dateLabel = (value?: string | null) => {
    if (!value) return t("To be assigned");
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const statusLabel = (value: string) => t(({ pending: "Pending confirmation", confirmed: "Confirmed appointment", cancelled: "Cancelled", completed: "Completed" } as Record<string, string>)[String(value).toLowerCase()] || value);

  return <main className={`api-content-page ${styles.page}`}>
    <section className={styles.hero}><div className={`wrap ${styles.wrap}`}><span className={styles.kicker}>{t("Patient care")}</span><h1>{t("Appointment Status")}</h1><p>{t("Enter your mobile number to view your past and upcoming appointment status.")}</p></div></section>
    <section className={`wrap ${styles.wrap} ${styles.content}`}>
      <div className={styles.card} aria-busy={busy}>
        <div className={styles.heading}><i className="bi bi-calendar2-check" aria-hidden="true" /><div><h2>{t("Find your appointments")}</h2><p>{t("Use the mobile number entered when booking your appointment.")}</p></div></div>
        {error && <p className={styles.error} role="alert">{t(error)}</p>}
        <form onSubmit={search} className={styles.form}>
          <label htmlFor="status-phone">{t("Mobile number")}</label><div className={styles.phone}><span>+91</span><input id="status-phone" type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={event => { setPhone(event.target.value.replace(/\D/g, "").slice(0, 10)); setSearchedPhone(""); setRecords([]); setPage(0); setMore(false); setError(""); }} placeholder={t("10-digit mobile number")} disabled={busy} /></div>
          <button className={styles.primary} disabled={busy}>{t(busy ? "Please wait…" : "View appointment status")}</button>
        </form>
        {searchedPhone && <>
          <div className={styles.actions}><span>{t("Past and upcoming appointments")}</span><button type="button" onClick={clear}>{t("Close and clear details")}</button></div>
          {records.length === 0 && <p className={styles.empty}>{t("No appointments were found for this mobile number.")}</p>}
          <div className={styles.list}>{records.map(item => <article key={item.id} className={styles.appointment}>
            <div className={styles.recordHead}><strong>{item.token_number || `#${item.id}`}</strong><span className={styles.badge}>{statusLabel(item.status)}</span></div>
            <dl className={styles.details}>
              <div><dt>{t("Date")}</dt><dd>{dateLabel(item.date)}</dd></div><div><dt>{t("Time slot")}</dt><dd>{item.start ? item.start.slice(0, 5) : t("To be assigned")}</dd></div>

            </dl>
          </article>)}</div>
          {more && <button className={styles.primary} disabled={busy} onClick={() => void history(searchedPhone, page + 1)}>{t(busy ? "Please wait…" : "Load more appointments")}</button>}
        </>}
        <p className={styles.help}>{t("Need help?")} <a href="tel:+919262260554">{t("Call the hospital")} +91 92622 60554</a></p>
      </div><Link className={styles.book} href="/book-appointment">{t("Book Appointment")} →</Link>
    </section>
  </main>;
}
