"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";
import { appointmentStatusPost, AppointmentStatusError, type AppointmentHistoryItem, type AppointmentReceiptData } from "@/lib/appointment-status-client";
import { AppointmentHistoryReceipt } from "@/components/AppointmentHistoryReceipt";
import styles from "./status.module.css";

export default function AppointmentStatus() {
  const { language } = useLanguage(), t = (value: string) => localizeText(value, language);
  const [phone, setPhone] = useState(""), [searchedPhone, setSearchedPhone] = useState("");
  const [records, setRecords] = useState<AppointmentHistoryItem[]>([]), [page, setPage] = useState(0), [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [selected, setSelected] = useState<AppointmentReceiptData | null>(null), [detailError, setDetailError] = useState("");
  const controller = useRef<AbortController | null>(null), pending = useRef(false);
  const openedId = useRef<string | null>(null);
  function clear() {
    controller.current?.abort(); controller.current = null; pending.current = false;
    setBusy(false); setPhone(""); setSearchedPhone(""); setRecords([]); setPage(0); setMore(false); setError(""); setSelected(null); setDetailError("");
  }
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (!selected && openedId.current) document.getElementById(`status-view-${openedId.current}`)?.focus({ preventScroll: true }); }, [selected]);
  function backToList() { controller.current?.abort(); controller.current = null; pending.current = false; setBusy(false); setSelected(null); setDetailError(""); }
  async function details(item: AppointmentHistoryItem) {
    if (pending.current || !searchedPhone) return;
    const request = new AbortController(); controller.current?.abort(); controller.current = request;
    openedId.current = String(item.id); pending.current = true; setBusy(true); setSelected(item); setDetailError("");
    try {
      const response = await appointmentStatusPost("details", { phone: searchedPhone, appointment_id: item.id, ...(item.token_number ? { token_number: item.token_number } : {}) }, request.signal);
      if (request.signal.aborted) return;
      if (!response.data || Array.isArray(response.data) || typeof response.data !== "object" || String(response.data.id) !== String(item.id)) throw new AppointmentStatusError("Appointment details are currently unavailable. Please try again later.");
      setSelected({ ...item, ...response.data });
    } catch (failure) {
      if (!request.signal.aborted) setDetailError(failure instanceof AppointmentStatusError ? failure.message : "Appointment details are currently unavailable. Please try again later.");
    } finally { if (controller.current === request) { pending.current = false; setBusy(false); } }
  }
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
  const statusTone = (value: string) => ({ pending: styles.pending, confirmed: styles.confirmed, cancelled: styles.cancelled, completed: styles.completed } as Record<string, string>)[String(value).toLowerCase()] || styles.neutral;
  const dateParts = (value?: string | null) => {
    const date = value ? new Date(`${value.slice(0, 10)}T00:00:00`) : null;
    return date && !Number.isNaN(date.getTime()) ? { day: date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "2-digit" }), month: date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { month: "short" }) } : null;
  };

  return <main className={`api-content-page ${styles.page}`}>
    <section className={styles.hero}><div className={`wrap ${styles.wrap} ${styles.heroInner}`}><div><span className={styles.kicker}><span />{t("Patient care")}</span><h1>{t("Appointment Status")}</h1><p>{t("Enter your mobile number to view your past and upcoming appointment status.")}</p><div className={styles.heroTags}><span><i className="bi bi-ticket-perforated" aria-hidden="true" />{t("Token number")}</span><span><i className="bi bi-calendar2-check" aria-hidden="true" />{t("Appointment details")}</span></div></div><div className={styles.heroArt} aria-hidden="true"><div className={styles.artTop}><span>ARSH</span><i className="bi bi-calendar2-week" /></div><div className={styles.artRow}><i className="bi bi-check2" /><span /></div><div className={styles.artRow}><i className="bi bi-clock" /><span /></div><div className={styles.artRow}><i className="bi bi-ticket-perforated" /><span /></div></div></div></section>
    <section className={`wrap ${styles.wrap} ${styles.content}`}>
      {selected ? <AppointmentHistoryReceipt appointment={selected} phone={searchedPhone} busy={busy} error={detailError} back={backToList} reload={() => void details(selected)} /> : <><div className={styles.card} aria-busy={busy}>
        <div className={styles.searchGrid}><div className={styles.lookupPanel}>
          <div className={styles.heading}><i className="bi bi-phone" aria-hidden="true" /><div><h2>{t("Find your appointments")}</h2><p>{t("Use the mobile number entered when booking your appointment.")}</p></div></div>
          {error && <p className={styles.error} role="alert">{t(error)}</p>}
          <form onSubmit={search} className={styles.form}>
            <label htmlFor="status-phone">{t("Mobile number")}</label><div className={styles.phone}><span>+91</span><input id="status-phone" type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={event => { setPhone(event.target.value.replace(/\D/g, "").slice(0, 10)); setSearchedPhone(""); setRecords([]); setPage(0); setMore(false); setError(""); }} placeholder={t("10-digit mobile number")} disabled={busy} /></div>
            <button className={styles.primary} disabled={busy}><span>{t(busy ? "Please wait…" : "View appointment status")}</span><i className={`bi bi-${busy ? "hourglass-split" : "arrow-right"}`} aria-hidden="true" /></button>
          </form>
        </div><aside className={styles.guide}><h3>{t("Your booking at a glance")}</h3><ul><li><i className="bi bi-clock-history" aria-hidden="true" /><div><strong>{t("Past and upcoming appointments")}</strong><span>{t("Find every visit linked to your mobile number.")}</span></div></li><li><i className="bi bi-receipt" aria-hidden="true" /><div><strong>{t("View your appointment receipt")}</strong><span>{t("Open a booking to see its details and print your receipt.")}</span></div></li></ul></aside></div>
        {searchedPhone && <>
          <div className={styles.actions}><h2>{t("Your appointments")}</h2><button type="button" onClick={clear}><i className="bi bi-x-circle" aria-hidden="true" /> {t("Close and clear details")}</button></div>
          {records.length === 0 && <div className={styles.empty}><i className="bi bi-calendar2-x" aria-hidden="true" /><p>{t("No appointments were found for this mobile number.")}</p></div>}
          <div className={styles.list}>{records.map(item => <article key={item.id} className={styles.appointment}>
            <div className={styles.dateTile} aria-hidden="true">{dateParts(item.date) ? <><strong>{dateParts(item.date)!.day}</strong><span>{dateParts(item.date)!.month}</span></> : <i className="bi bi-calendar2" />}</div>
            <div className={styles.recordBody}><div className={styles.recordHead}><div><small>{t("Token number")}</small><strong>{item.token_number || `#${item.id}`}</strong></div><span className={`${styles.badge} ${statusTone(item.status)}`}><span />{statusLabel(item.status)}</span></div>
            <dl className={styles.details}>
              <div><dt><i className="bi bi-calendar3" aria-hidden="true" /> {t("Date")}</dt><dd>{dateLabel(item.date)}</dd></div><div><dt><i className="bi bi-clock" aria-hidden="true" /> {t("Time slot")}</dt><dd>{item.start ? item.start.slice(0, 5) : t("To be assigned")}</dd></div>
            </dl></div>
            <button id={`status-view-${item.id}`} type="button" className={styles.viewButton} onClick={() => void details(item)} disabled={busy}><span>{t("View appointment details")}</span><i className="bi bi-arrow-right" aria-hidden="true" /></button>
          </article>)}</div>
          {more && <button className={styles.primary} disabled={busy} onClick={() => void history(searchedPhone, page + 1)}>{t(busy ? "Please wait…" : "Load more appointments")}</button>}
        </>}
        <div className={styles.help}><i className="bi bi-headset" aria-hidden="true" /><div><strong>{t("Need help?")}</strong><p>{t("Our patient care team is here to help.")}</p></div><a href="tel:+919262260554"><i className="bi bi-telephone" aria-hidden="true" /> +91 92622 60554</a></div>
      </div><Link className={styles.book} href="/book-appointment">{t("Book Appointment")} →</Link></>}
    </section>
  </main>;
}
