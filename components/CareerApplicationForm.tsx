"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { CAREER_SUBMIT_URL, CareerSubmissionError, submitCareerApplication, validateCareerApplication, type CareerErrors, type CareersConfig } from "@/lib/careers";
import styles from "@/app/careers/careers.module.css";

export function CareerApplicationForm({ config }: { config: CareersConfig }) {
  const [errors, setErrors] = useState<CareerErrors>({});
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false), controller = useRef<AbortController | null>(null), statusRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (status) statusRef.current?.focus(); }, [status]);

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
      const message = await submitCareerApplication(data, request.signal);
      if (!request.signal.aborted) { form.reset(); setStatus({ kind: "success", message }); }
    } catch (error) {
      if (!request.signal.aborted) {
        setErrors(error instanceof CareerSubmissionError ? error.fields : {});
        setStatus({ kind: "error", message: error instanceof CareerSubmissionError ? error.message : "Unable to connect. Please check your connection and try again." });
      }
    } finally {
      inFlight.current = false;
      if (!request.signal.aborted) setSubmitting(false);
    }
  }

  return <form action={CAREER_SUBMIT_URL} method="post" encType="multipart/form-data" onSubmit={submit} noValidate aria-busy={submitting}>
    <fieldset disabled={submitting} className={styles.fieldset}>
      <div className={styles.fields}>
        {config.fields.map(field => <div className={field.name === "email" || field.name === "resume" ? styles.fullField : styles.field} key={field.name}>
          <label htmlFor={`career-${field.name}`}>{field.label}{field.required && <span className={styles.required} aria-hidden="true"> *</span>}</label>
          {field.name === "resume" ? <>
            <div className={styles.upload}><span className="bi bi-file-earmark-arrow-up" aria-hidden="true" /><input id="career-resume" name="resume" type="file" required={field.required} accept={config.resume.extensions.map(extension => `.${extension}`).join(",")} aria-invalid={Boolean(errors.resume)} aria-describedby={`career-resume-help${errors.resume ? " career-resume-error" : ""}`} /></div>
            <p id="career-resume-help" className={styles.help}>{config.resume.extensions.map(extension => extension.toUpperCase()).join(", ")} · Maximum {config.resume.max_bytes / (1024 * 1024)} MB</p>
          </> : <input id={`career-${field.name}`} name={field.name} type={field.name === "mobile" ? "tel" : field.name === "email" ? "email" : "text"} inputMode={field.name === "mobile" ? "tel" : undefined} autoComplete={field.name === "name" ? "name" : field.name === "mobile" ? "tel" : "email"} maxLength={field.max_length} required={field.required} placeholder={field.name === "name" ? "Your full name" : field.name === "mobile" ? "Your mobile number" : "you@example.com"} aria-invalid={Boolean(errors[field.name])} aria-describedby={errors[field.name] ? `career-${field.name}-error` : undefined} />}
          {errors[field.name] && <p id={`career-${field.name}-error`} className={styles.fieldError}>{errors[field.name]}</p>}
        </div>)}
      </div>
      <p className={styles.privacy}>Your details and resume will be shared with ARSH Hospital’s recruitment team.</p>
      <button className={styles.submit} type="submit">{submitting ? <><span className={styles.spinner} aria-hidden="true" />Submitting application…</> : <>Submit application <span className="bi bi-arrow-up-right" aria-hidden="true" /></>}</button>
    </fieldset>
    {status && <div ref={statusRef} tabIndex={-1} role={status.kind === "error" ? "alert" : "status"} className={`${styles.status} ${status.kind === "success" ? styles.success : styles.error}`}><span className={`bi bi-${status.kind === "success" ? "check-circle" : "exclamation-circle"}`} aria-hidden="true" />{status.message}</div>}
  </form>;
}
