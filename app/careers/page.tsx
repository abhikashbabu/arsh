import type { Metadata } from "next";
import Link from "next/link";
import { CareerApplicationForm } from "@/components/CareerApplicationForm";
import { careersConfig } from "@/lib/careers";
import { getCi4 } from "@/lib/server-page-data";
import styles from "./careers.module.css";

export const revalidate = 60;
export const metadata: Metadata = { title: "Careers at ARSH | Join Our Team in Gaya", description: "Explore a career at ARSH Super Speciality Hospital, Gaya. Share your details and upload your resume for our recruitment team." };

export default async function CareersPage() {
  const config = careersConfig(await getCi4("careers").catch(() => null));
  return <main className={`api-content-page ${styles.page}`}>
    <section className={styles.hero}>
      <div className={`wrap ${styles.wrap}`}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/">Home</Link><span className="bi bi-chevron-right" aria-hidden="true" /><span aria-current="page">Careers</span></nav>
        <div className={styles.eyebrow}><span />Grow with ARSH</div>
        <h1>{config.title}</h1>
        <p>Bring your skills. Make a difference.<br />Build your next chapter with our team in Gaya.</p>
      </div>
    </section>
    <section className={styles.content} aria-labelledby="career-application-title">
      <div className={`wrap ${styles.wrap} ${styles.layout}`}>
        <div className={styles.intro}>
          <span className={styles.icon}><span className="bi bi-people" aria-hidden="true" /></span>
          <div className={styles.eyebrow}><span />People behind the care</div>
          <h2>A place for your<br />next step.</h2>
          <p>At ARSH Super Speciality Hospital, care is a team effort. If you would like to be part of our team, we would love to hear from you.</p>
          <ol className={styles.steps}>
            <li><span>01</span><div><h3>Tell us about yourself</h3><p>Share your name and contact details.</p></div></li>
            <li><span>02</span><div><h3>Send your resume</h3><p>Help us understand your experience and skills.</p></div></li>
            <li><span>03</span><div><h3>Our team will review</h3><p>Your application will reach our recruitment team.</p></div></li>
          </ol>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHeading}><span className="bi bi-file-earmark-person" aria-hidden="true" /><div><h2 id="career-application-title">Send your application</h2><p>Start with a few details and your resume.</p></div></div>
          <CareerApplicationForm config={config} />
        </div>
      </div>
    </section>
  </main>;
}
