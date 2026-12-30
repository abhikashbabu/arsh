import { localizeReactTree } from "@/lib/localize-react";
import { getRequestLanguage, getLanguageReport } from "@/lib/request-language";
import { ApiLanguageStatus } from "@/components/LanguageProvider";
import Link from "next/link";
import { doctorLabel } from "@/public/page-scripts/doctor-label.js";
import homePage from "@/content/home.json";
import { consultationDays, consultationFees, consultationTime, doctorBookingUrl, type DoctorProfileData } from "@/lib/doctor-profile";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function Icon({ name }: { name: string }) {
  return <i className={`bi bi-${name}`} aria-hidden="true" />;
}

export async function DoctorProfile({ doctor }: { doctor: DoctorProfileData }) {
  const language = await getRequestLanguage();
  const label = doctorLabel(doctor);
  const bookingUrl = doctorBookingUrl(doctor);
  const days = consultationDays(doctor.days);
  const fees = consultationFees(doctor.fees);
  const experience = Number(doctor.experience);
  const schedules = (doctor.schedule || []).filter(slot => slot.start && slot.end);

  return localizeReactTree(<div className="doctor-profile-page">
    <ApiLanguageStatus initialStatus={getLanguageReport()} />
    <style dangerouslySetInnerHTML={{ __html: `${homePage.css}\n${profileCss}` }} />
    <main className="dp-main">
      <nav className="dp-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><Icon name="chevron-right" /><Link href="/doctors">Doctors</Link><Icon name="chevron-right" /><span aria-current="page">{doctor.name}</span></nav>

      <section className="dp-hero" aria-labelledby="doctor-name">
        <div className="dp-portrait"><img className="doctor-photo" src={doctor.photo_url || "/images/doctor-placeholder.svg"} alt={doctor.name} width="280" height="330" fetchPriority="high" /><span className="dp-photo-label"><Icon name="hospital" /> ARSH Super Speciality Hospital</span></div>
        <div className="dp-intro">
          <div className="dp-eyebrow"><span /> Meet your specialist</div>
          <h1 id="doctor-name">{doctor.name}</h1>
          {label && <div className="dp-speciality">{label}</div>}
          {doctor.qualification && <p className="dp-qualification">{doctor.qualification}</p>}
          <div className="dp-summary">
            {experience > 0 && <span><Icon name="award" />{experience} years of experience</span>}
            <span><Icon name="geo-alt" />Gaya, Bihar</span>
            {doctor.status && <span className="dp-status"><span />{doctor.status}</span>}
          </div>
          <div className="dp-hero-actions"><Link className="dp-button dp-button-primary" href={bookingUrl}><Icon name="calendar2-check" />Book an appointment<Icon name="arrow-up-right" /></Link><a className="dp-button dp-button-outline" href="tel:+917321831111"><Icon name="telephone" />Call the hospital</a></div>
          <p className="dp-location"><Icon name="building" />ARSH Super Speciality Hospital, Gaya</p>
        </div>
      </section>

      <div className="dp-content">
        <div className="dp-details">
          <section className="dp-panel" aria-labelledby="doctor-details"><div className="dp-panel-heading"><span className="dp-panel-icon"><Icon name="person-badge" /></span><div><div className="dp-eyebrow">Professional profile</div><h2 id="doctor-details">Know your doctor</h2></div></div>
            {doctor.description && <div className="dp-description">{doctor.description.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
            <dl className="dp-facts">
              {label && <div><dt>{doctor.designation?.trim() ? "Designation" : "Speciality"}</dt><dd>{label}</dd></div>}
              {doctor.qualification && <div><dt>Qualification</dt><dd>{doctor.qualification}</dd></div>}
              {experience > 0 && <div><dt>Experience</dt><dd>{experience} years</dd></div>}
              <div><dt>Hospital</dt><dd>ARSH Super Speciality Hospital, Gaya</dd></div>
            </dl>
          </section>

          <section className="dp-panel" aria-labelledby="doctor-schedule"><div className="dp-panel-heading"><span className="dp-panel-icon"><Icon name="calendar-week" /></span><div><div className="dp-eyebrow">Plan your visit</div><h2 id="doctor-schedule">OPD availability</h2></div></div>
            {days.length > 0 && <><h3 className="dp-field-label">Consultation days</h3><ul className="dp-days">{days.map(day => <li key={day}>{day}</li>)}</ul></>}
            {schedules.length > 0 && <div className="dp-schedules">{schedules.map((slot, index) => <div className="dp-schedule" key={`${slot.start}-${index}`}><span className="dp-clock"><Icon name="clock" /></span><div><strong>{consultationTime(slot.start)} – {consultationTime(slot.end)}</strong>{Number(slot.mins) > 0 && <small>{slot.mins} minute appointment slots</small>}</div></div>)}</div>}
            {!days.length && !schedules.length && <p className="dp-muted">Contact the hospital for this doctor’s consultation timings.</p>}
            <p className="dp-schedule-note"><Icon name="info-circle" />Choose a date when booking to check available appointment slots.</p>
          </section>
          <Link className="dp-back" href="/doctors"><Icon name="arrow-left" />Explore all doctors</Link>
        </div>

        <aside className="dp-booking" aria-labelledby="consultation-fees">
          <section className="dp-panel dp-fee-panel"><div className="dp-eyebrow">Your next step</div><h2 id="consultation-fees">Book a consultation</h2><p className="dp-muted">Consultation fees for {doctor.name}</p>
            {fees.length ? <dl className="dp-fees">{fees.map(fee => <div key={fee.key}><dt>{fee.label}</dt><dd>{currency.format(fee.amount)}</dd></div>)}</dl> : <p className="dp-fee-empty">Please contact the hospital for consultation fees.</p>}
            {doctor.pay_at_hospital && <p className="dp-payment"><Icon name="credit-card" />Pay at the hospital</p>}
            <Link className="dp-button dp-button-primary dp-button-full" href={bookingUrl}><Icon name="calendar2-check" />Book an appointment<Icon name="arrow-right" /></Link>
          </section>
          <div className="dp-help"><span className="dp-help-icon"><Icon name="telephone" /></span><div><h3>Need help booking?</h3><p>Our team can help you plan your visit.</p><a href="tel:+917321831111">+91 73218 31111<Icon name="arrow-up-right" /></a></div></div>
        </aside>
      </div>
    </main>
  </div>, language);
}

const profileCss = `
.doctor-profile-page{display:flex;flex-direction:column;min-height:calc(100svh - var(--header-h,94px));background:#fff;color:#073d78}
.dp-main{width:100%;max-width:1560px;margin-inline:auto;padding:28px 24px 64px;flex:1}
.dp-breadcrumb{display:flex;align-items:center;flex-wrap:wrap;gap:10px;font-size:15px;color:#657c92;margin-bottom:24px;line-height:1.6}
.dp-breadcrumb a{color:#073d78}.dp-breadcrumb .bi{font-size:11px;color:#91a6ba}
.dp-hero{position:relative;display:grid;grid-template-columns:280px minmax(0,1fr);align-items:center;gap:44px;padding:32px;border:1px solid #dfe9f2;border-radius:24px;background:#fff;box-shadow:0 12px 40px rgba(7,61,120,.055);overflow:hidden}
.dp-hero::before{content:"";position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#d7192e 0 24%,#073d78 24% 100%)}
.dp-portrait{overflow:hidden;align-self:start;border-radius:18px;background:#f4f8fc;border:1px solid #e6eef5}
.dp-portrait .doctor-photo{display:block;width:100%;height:330px;object-fit:contain;object-position:center bottom}
.dp-photo-label{display:flex;align-items:center;justify-content:center;gap:7px;padding:12px 8px;font-size:12px;font-weight:600;color:#073d78;background:#fff;border-top:1px solid #e6eef5}
.dp-photo-label .bi{color:#d7192e;font-size:15px}
.dp-intro{min-width:0;padding-block:12px}
.dp-eyebrow{display:flex;align-items:center;gap:8px;color:#d7192e;font-size:13px;letter-spacing:.09em;text-transform:uppercase;font-weight:700;margin-bottom:8px}
.dp-eyebrow>span{width:22px;height:2px;background:#d7192e;flex:none}
.dp-speciality{font-size:17px;font-weight:600;color:#073d78;margin-top:0;margin-bottom:14px}
.dp-intro h1{font-size:clamp(30px,3vw,46px);line-height:1.25;letter-spacing:-.035em;font-weight:800;color:#073d78;margin:0 0 14px;overflow-wrap:anywhere}
.dp-qualification{font-size:19px;line-height:1.75;color:#49647d;margin:0 0 18px}
.dp-summary{display:flex;align-items:center;flex-wrap:wrap;gap:12px 24px;margin-bottom:26px;color:#526e86;font-size:15px}
.dp-summary>span{display:flex;align-items:center;gap:7px;line-height:1.5}.dp-summary .bi{color:#073d78;font-size:18px}
.dp-summary .dp-status{padding:5px 10px;background:#f1f6fc;color:#073d78;border-radius:6px;font-size:14px}
.dp-status>span{width:6px;height:6px;border-radius:50%;background:#073d78}
.dp-hero-actions{display:flex;flex-wrap:wrap;gap:12px}
.dp-button{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:46px;padding:12px 17px;border:1px solid transparent;border-radius:10px;font-size:15px;font-weight:700;line-height:1.5;text-decoration:none;transition:background .2s,border-color .2s}
.dp-button-primary{color:#fff;background:#d7192e;border-color:#d7192e;box-shadow:0 5px 14px #d7192e1a}.dp-button-primary:hover{color:#fff;background:#b9132a;border-color:#b9132a}
.dp-button-outline{color:#073d78;background:#fff;border-color:#ccdeec}.dp-button-outline:hover{color:#073d78;background:#f3f8fc;border-color:#073d78}
.dp-button:focus-visible,.dp-back:focus-visible{outline:3px solid #8fbce6;outline-offset:3px}
.dp-button-full{width:100%}.dp-location{display:flex;gap:8px;align-items:center;color:#6c8296;font-size:14px;line-height:1.6;margin:18px 0 0}
.dp-content{display:grid;grid-template-columns:minmax(0,1fr) 400px;align-items:start;gap:24px;margin-top:28px}
.dp-details,.dp-booking{display:grid;gap:22px;min-width:0}
.dp-panel{padding:26px;border:1px solid #dfe9f2;border-radius:18px;background:#fff}
.dp-panel-heading{display:flex;gap:12px;align-items:center;margin-bottom:22px}.dp-panel-heading .dp-eyebrow{font-size:12px;margin-bottom:4px}
.dp-panel-icon{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:12px;background:#f0f6fc;color:#073d78;font-size:22px}
.dp-panel h2{font-size:23px;line-height:1.4;font-weight:800;color:#073d78;margin:0}
.dp-description{color:#526e86;font-size:16px;line-height:1.8;margin-bottom:20px}.dp-description p:last-child{margin-bottom:0}
.dp-facts{margin:0}.dp-facts>div{display:grid;grid-template-columns:120px minmax(0,1fr);gap:16px;padding:14px 0;border-top:1px solid #eef2f6}.dp-facts>div:first-child{border-top:0;padding-top:0}.dp-facts>div:last-child{padding-bottom:0}
.dp-facts dt{font-size:15px;line-height:1.7;color:#6b8195;font-weight:400}.dp-facts dd{font-size:16px;line-height:1.7;font-weight:600;color:#073d78;margin:0;overflow-wrap:anywhere}
.dp-field-label{font-size:15px;font-weight:600;margin:0 0 12px;color:#526e86}
.dp-days{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0 0 22px}.dp-days li{background:#f3f7fc;border:1px solid #e0eaf4;padding:7px 12px;border-radius:7px;font-size:14px;line-height:1.5;color:#073d78;font-weight:600}
.dp-schedules{display:grid;gap:12px}.dp-schedule{display:flex;gap:12px;align-items:center;padding:14px;border:1px solid #e5edf4;border-radius:10px}.dp-clock{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#fff0f2;color:#d7192e;flex:none}.dp-schedule strong{font-size:16px;line-height:1.5}.dp-schedule small{display:block;font-size:14px;color:#71869a;margin-top:4px}
.dp-schedule-note{display:flex;gap:8px;align-items:flex-start;color:#71869a;font-size:14px;line-height:1.8;margin:16px 0 0}.dp-schedule-note .bi{color:#073d78}
.dp-back{display:inline-flex;align-items:center;justify-self:start;gap:9px;color:#073d78;font-size:15px;font-weight:600;padding:4px 0}.dp-back:hover{color:#d7192e}
.dp-fee-panel{border-top:3px solid #d7192e;box-shadow:0 8px 32px #073d7808}.dp-fee-panel h2{margin-bottom:10px}.dp-muted{color:#6b8195;font-size:15px;line-height:1.8;margin:0}
.dp-fees{margin:20px 0}.dp-fees>div{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:13px 0;border-bottom:1px solid #edf2f7}.dp-fees>div:first-child{padding-top:0}.dp-fees dt{font-size:15px;line-height:1.5;font-weight:400;text-transform:capitalize;color:#526e86}.dp-fees dd{margin:0;color:#073d78;font-size:19px;font-weight:700;white-space:nowrap}
.dp-payment{display:flex;gap:8px;align-items:center;font-size:14px;color:#526e86;margin:0 0 18px}.dp-payment .bi{color:#073d78}.dp-fee-empty{font-size:16px;line-height:1.8;color:#526e86;margin:20px 0}
.dp-help{display:flex;gap:12px;padding:20px;border-radius:14px;background:#fafcff;border:1px solid #e4edf6}.dp-help-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:#fff0f2;color:#d7192e}.dp-help h3{color:#073d78;font-size:16px;font-weight:700;margin:0 0 6px}.dp-help p{font-size:14px;line-height:1.7;color:#71869a;margin:0 0 8px}.dp-help a{display:inline-flex;align-items:center;gap:8px;color:#d7192e;font-size:16px;font-weight:700}
@media(max-width:991.98px){.dp-main{padding:22px 20px 48px}.dp-hero{grid-template-columns:220px minmax(0,1fr);padding:24px;gap:28px}.dp-portrait .doctor-photo{height:280px}.dp-content{grid-template-columns:minmax(0,1fr) 310px;gap:20px}.dp-panel{padding:22px}.dp-facts>div{grid-template-columns:95px minmax(0,1fr);gap:12px}}
@media(max-width:767.98px){.dp-main{padding:20px 16px 40px}.dp-breadcrumb{font-size:14px;margin-bottom:18px}.dp-hero{grid-template-columns:1fr;padding:22px 20px;gap:20px;border-radius:18px}.dp-portrait{width:100%;max-width:260px;justify-self:center}.dp-portrait .doctor-photo{height:290px}.dp-intro{padding:0}.dp-speciality{margin-top:16px}.dp-intro h1{font-size:32px}.dp-qualification{font-size:17px}.dp-summary{gap:12px 16px;margin-bottom:22px}.dp-hero-actions{display:grid;grid-template-columns:1fr;gap:10px}.dp-button{width:100%;min-height:48px}.dp-content{grid-template-columns:1fr;margin-top:20px}.dp-panel{padding:20px}.dp-panel h2{font-size:22px}.dp-facts>div{grid-template-columns:100px minmax(0,1fr)}.dp-booking{gap:16px}.dp-fees dd{font-size:20px}}
@media(max-width:359.98px){.dp-intro h1{font-size:29px}.dp-facts>div{grid-template-columns:1fr;gap:3px}}
@media(prefers-reduced-motion:reduce){.dp-button{transition:none}}
`;
