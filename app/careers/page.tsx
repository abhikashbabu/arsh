import { localizedMetadata } from "@/lib/localized-metadata";
import { localizeReactTree } from "@/lib/localize-react";
import { getRequestLanguage, getLanguageReport } from "@/lib/request-language";
import { ApiLanguageStatus } from "@/components/LanguageProvider";
import type { Metadata } from "next";
import { CareerApplicationForm } from "@/components/CareerApplicationForm";
import { careersConfig } from "@/lib/careers";
import { getCi4 } from "@/lib/server-page-data";
import styles from "./careers.module.css";

export const revalidate = 60;
export async function generateMetadata():Promise<Metadata> { return localizedMetadata({
  title: "Doctor Careers | ARSH Super Speciality Hospital, Gaya",
  description: "Explore consultant, resident and medical officer positions at ARSH Super Speciality Hospital in Gaya. Apply online with your CV.",
}); }

function JobIcon({ name }: { name: "experience" | "salary" | "location" }) {
  return <svg className={styles.metaIcon} viewBox="0 0 24 24" aria-hidden="true">
    {name === "experience" ? <path d="M3 7h18v13H3zM8 7V4h8v3M3 12h18M10 11v3h4v-3" /> : name === "salary" ? <path d="M4 7h16v14H4zM4 7l12-4v4M14 12h6v4h-6z" /> : <><path d="M12 20s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM8 22h8" /><circle cx="12" cy="9" r="2.5" /></>}
  </svg>;
}

export default async function CareersPage() {
  const language = await getRequestLanguage();
  const config = careersConfig(await getCi4("careers").catch(() => null));
  return localizeReactTree(<main className={`api-content-page ${styles.page}`}>
    <ApiLanguageStatus initialStatus={getLanguageReport()} />
    <section className={styles.hero} aria-labelledby="career-title">
      <div className={`wrap ${styles.wrap}`}>
        <h1 id="career-title">Practise medicine where your work matters</h1>
        <p>We are hiring doctors across emergency, medicine, surgery and child care. See the open positions and send us your CV.</p>
        <a className={styles.button} href="#openings">View openings</a>
      </div>
      <svg className={styles.pulse} viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H380l20-12 20 12h30l18-34 26 60 20-26h40q25-24 50 0H1000" fill="none" stroke="#ff6b7a" strokeWidth="2" /></svg>
    </section>
    <section className={styles.section} id="openings" aria-labelledby="career-openings-title">
      <div className={`wrap ${styles.wrap}`}>
        <h2 id="career-openings-title">Open positions</h2>
        {config.openings.length ? config.openings.map(opening => <article className={styles.job} key={opening.id ?? opening.position}>
          <h3>{opening.title}</h3>
          <ul className={styles.meta}>
            {opening.experience && <li><JobIcon name="experience" /><span>Experience – {opening.experience}</span></li>}
            {opening.salary && <li><JobIcon name="salary" /><span>{opening.salary.startsWith("₹") ? opening.salary : `₹ ${opening.salary}`}</span></li>}
            {opening.location && <li><JobIcon name="location" /><span>{opening.location}</span></li>}
          </ul>
          <div className={styles.jobFooter}>
            {opening.description && <details><summary>Job Description</summary><p>{opening.description}</p></details>}
            <a className={styles.button} href="#apply" data-career-position={opening.position_value || opening.position} aria-label={`Apply for ${opening.position}`}>Apply</a>
          </div>
        </article>) : <p className={styles.noOpenings}>There are no open positions at the moment. You can still send your CV for future opportunities.</p>}
      </div>
    </section>
    <section className={`${styles.section} ${styles.alt}`} aria-labelledby="career-benefits-title">
      <div className={`wrap ${styles.wrap}`}>
        <h2 id="career-benefits-title">Why join us</h2>
        <ul className={styles.benefits}>
          <li><svg className={styles.benefitIcon} viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V4h16v17M2 21h20M12 7v6M9 10h6M10 21v-4h4v4" /></svg><strong>Modern facilities</strong><p>Equipped ICU, operation theatres and diagnostics.</p></li>
          <li><svg className={styles.benefitIcon} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14" /></svg><strong>Continued learning</strong><p>Case discussions and support for CME programmes.</p></li>
          <li><svg className={styles.benefitIcon} viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4" /></svg><strong>Planned duty rosters</strong><p>Schedules shared in advance, with weekly time off.</p></li>
        </ul>
      </div>
    </section>
    <section className={`${styles.section} ${styles.application}`} id="apply" aria-labelledby="career-application-title">
      <div className={`wrap ${styles.wrap}`}>
        <h2 id="career-application-title">Apply now</h2>
        <CareerApplicationForm config={config} />
      </div>
    </section>
  </main>, language);
}
