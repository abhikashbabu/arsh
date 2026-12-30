"use client";
import { localizeReactTree } from "@/lib/localize-react";
import { useLanguage } from "@/components/LanguageProvider";
import { localizeMessage } from "@/lib/language";


import { type FormEvent, useEffect, useRef, useState } from "react";
import { CAREER_SUBMIT_URL, CareerSubmissionError, submitCareerApplication, validateCareerApplication, type CareerErrors, type CareersConfig } from "@/lib/careers";
import styles from "@/app/careers/careers.module.css";

export function CareerApplicationForm({ config }: { config: CareersConfig }) {
  const language = useLanguage().language;
  const [errors, setErrors] = useState<CareerErrors>({});
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false), controller = useRef<AbortController | null>(null), statusRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (status) statusRef.current?.focus(); }, [status]);
  useEffect(() => {
    const main = formRef.current?.closest("main");
    const selectPosition = (event: Event) => {
      if (!(event.target instanceof Element) || inFlight.current) return;
      const link = event.target.closest<HTMLAnchorElement>("a[data-career-position]");
      const select = formRef.current?.elements.namedItem("position");
      if (link && select instanceof HTMLSelectElement && config.openings.some(item => (item.position_value || item.position) === link.dataset.careerPosition)) {
        select.value = link.dataset.careerPosition || "";
        setErrors(previous => ({ ...previous, position: undefined }));
      }
    };
    main?.addEventListener("click", selectPosition);
    return () => main?.removeEventListener("click", selectPosition);
  }, [config.openings]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget, data = new FormData(form);
    const issues = validateCareerApplication(data, config);
    setErrors(issues); setStatus(null);
    if (Object.keys(issues).length) {
      const field = form.elements.namedItem(Object.keys(issues)[0]);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    inFlight.current = true; setSubmitting(true);
    const request = new AbortController(); controller.current = request;
    try {
      await submitCareerApplication(data, request.signal);
      if (!request.signal.aborted) { form.reset(); setStatus({ kind: "success", message:"Thank you. Your application has been submitted to ARSH Hospital." }); }
    } catch (error) {
      if (!request.signal.aborted) {
        setErrors(error instanceof CareerSubmissionError ? Object.fromEntries(Object.entries(error.fields).map(([key,value]) => [key,localizeMessage(value || "Please check this field.",language,"Please check this field.")])) : {});
        setStatus({ kind: "error", message: error instanceof CareerSubmissionError ? localizeMessage(error.message,language,"We could not submit your application. Please try again.") : "Unable to connect. Please check your connection and try again." });
      }
    } finally {
      inFlight.current = false;
      if (!request.signal.aborted) setSubmitting(false);
    }
  }

  return localizeReactTree(<form ref={formRef} className={styles.form} action={CAREER_SUBMIT_URL} method="post" encType="multipart/form-data" onSubmit={submit} noValidate aria-busy={submitting} aria-labelledby="career-application-title">
    <fieldset disabled={submitting} className={styles.fieldset}>
      <div className={styles.fields}>
        {config.fields.map(field => <div className={field.name === "message" ? styles.fullField : styles.field} key={field.name}>
          <label htmlFor={`career-${field.name}`}>{field.label}{field.required && <span className={styles.required} aria-hidden="true"> *</span>}</label>
          {field.name === "position" ? <select id="career-position" name="position" defaultValue="" required={field.required} aria-invalid={Boolean(errors.position)} aria-describedby={errors.position ? "career-position-error" : undefined}><option value="">Select a position</option>{config.openings.length ? config.openings.map(opening => <option key={opening.id ?? opening.position} value={opening.position_value || opening.position}>{opening.position}</option>) : <option value="General application">General application</option>}</select> : field.options?.length ? <select id={`career-${field.name}`} name={field.name} defaultValue="" required={field.required} aria-invalid={Boolean(errors[field.name])}><option value="">Select</option>{field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.name === "message" ? <textarea id="career-message" name="message" rows={4} required={field.required} maxLength={field.max_length} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "career-message-error" : undefined} /> : field.name === "resume" ? <>
            <input id="career-resume" name="resume" type="file" required={field.required} accept={config.resume.extensions.map(extension => `.${extension}`).join(",")} aria-invalid={Boolean(errors.resume)} aria-describedby={`career-resume-help${errors.resume ? " career-resume-error" : ""}`} />
            <p id="career-resume-help" className={styles.help}>{config.resume.extensions.map(extension => extension.toUpperCase()).join(", ")} · Maximum {config.resume.max_bytes / (1024 * 1024)} MB</p>
          </> : <input id={`career-${field.name}`} name={field.name} type={field.name === "mobile" ? "tel" : field.name === "email" ? "email" : field.name === "experience" ? "number" : "text"} min={field.name === "experience" ? 0 : undefined} max={field.name === "experience" ? 50 : undefined} step={field.name === "experience" ? "any" : undefined} inputMode={field.name === "mobile" ? "tel" : field.name === "experience" ? "decimal" : undefined} autoComplete={field.name === "name" ? "name" : field.name === "mobile" ? "tel" : field.name === "email" ? "email" : undefined} maxLength={field.max_length} required={field.required} aria-invalid={Boolean(errors[field.name])} aria-describedby={errors[field.name] ? `career-${field.name}-error` : undefined} />}
          {errors[field.name] && <p id={`career-${field.name}-error`} className={styles.fieldError}>{errors[field.name]}</p>}
        </div>)}
      </div>
      <p className={styles.privacy}>Your details and resume will be shared with ARSH Hospital’s recruitment team.</p>
      <button className={styles.submit} type="submit">{submitting ? <><span className={styles.spinner} aria-hidden="true" />Sending application…</> : "Send application"}</button>
    </fieldset>
    {status && <div ref={statusRef} tabIndex={-1} role={status.kind === "error" ? "alert" : "status"} className={`${styles.status} ${status.kind === "success" ? styles.success : styles.error}`}><span className={`bi bi-${status.kind === "success" ? "check-circle" : "exclamation-circle"}`} aria-hidden="true" />{status.message}</div>}
  </form>, language);
}
