import thankYou from "@/content/appointment-thank-you.json";

const hi = (text: string) => `<span lang="hi">${text}</span>`;
const mixed = (english: string, hindi: string) => `${english} / ${hi(hindi)}`;

export function renderAppointmentBody(body: string) {
  const labels: Record<string, string> = {
    "Patient details": mixed("Patient details", "मरीज़ की जानकारी"),
    "Patient name": mixed("Patient name", "मरीज़ का नाम"),
    "Mobile number": mixed("Mobile number", "मोबाइल नंबर"),
    'Email <span class="opt">(optional)</span>': `Email / ${hi("ईमेल")} <span class="opt">(optional / ${hi("वैकल्पिक")})</span>`,
    "Gender": mixed("Gender", "लिंग"),
    "Age (years)": mixed("Age", "उम्र (वर्ष)"),
    "Speciality, doctor &amp; time": mixed("Speciality, doctor &amp; time", "विभाग, डॉक्टर और समय"),
    "Speciality": mixed("Speciality", "विभाग"),
    'Doctor <span class="opt">(optional)</span>': mixed("Doctor", "डॉक्टर"),
    "Appointment date": mixed("Appointment date", "अपॉइंटमेंट की तारीख"),
    "Time slot": mixed("Time slot (optional)", "समय (वैकल्पिक)"),
    "Payment option": mixed("Consultation option", "परामर्श का विकल्प"),
    "Booking summary": mixed("Booking summary", "अपॉइंटमेंट का विवरण"),
    "Patient": mixed("Patient", "मरीज़"),
    "Doctor": mixed("Doctor", "डॉक्टर"),
    "Date": mixed("Date", "तारीख"),
    "Time": mixed("Time", "समय"),
    "Consultation fee": mixed("Consultation fee", "परामर्श शुल्क"),
    "Pay now": mixed("Payment method", "भुगतान का तरीका"),
    "Appointment details": mixed("Appointment details", "अपॉइंटमेंट की जानकारी"),
    "Payment details": mixed("Payment details", "भुगतान की जानकारी"),
    "Thank you! Your appointment is confirmed": mixed("Thank you! Your request has been received", "धन्यवाद! आपका अनुरोध प्राप्त हो गया है"),
    "Your token number": mixed("Your token number", "आपका टोकन नंबर"),
    "Print / Save as PDF": mixed("Print / Save as PDF", "प्रिंट करें / पीडीएफ सेव करें"),
    "Book another appointment": mixed("Book another appointment", "दूसरा अपॉइंटमेंट लें"),
    "Back to home": mixed("Back to home", "होम पर वापस जाएँ"),
    "Tell us who the appointment is for": mixed("Tell us who the appointment is for", "अपॉइंटमेंट किसके लिए है, जानकारी भरें"),
    "OPD runs 9 AM to 6 PM": mixed("OPD runs 9 AM to 6 PM", "ओपीडी सुबह 9 से शाम 6 बजे तक"),
    "Choose how much you want to pay now": mixed("Consultation charges are paid at the hospital.", "परामर्श शुल्क अस्पताल में जमा करें।"),
    "Please enter the patient's name.": mixed("Please enter the patient's name.", "कृपया मरीज़ का नाम भरें।"),
    "Enter a valid 10-digit mobile number.": mixed("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर भरें।"),
    "Enter a valid email address.": mixed("Enter a valid email address.", "सही ईमेल पता भरें।"),
    "Select gender.": mixed("Select gender.", "लिंग चुनें।"),
    "Enter age (0-120).": mixed("Enter age (0-120).", "उम्र 0 से 120 वर्ष के बीच भरें।"),
    "Select a speciality.": mixed("Select a speciality.", "विभाग चुनें।"),
    "Choose a date.": mixed("Choose a date.", "तारीख चुनें।"),
    "Please select a time slot.": mixed("Please select a time slot.", "कृपया समय चुनें।"),
    "Please confirm to continue.": mixed("Please confirm to continue.", "आगे बढ़ने के लिए सहमति दें।"),
    "I confirm the details above are correct and agree to be contacted by ARSH Hospital about this appointment.": mixed("I confirm the details above are correct and agree to be contacted by ARSH Hospital about this appointment.", "मैं पुष्टि करता/करती हूँ कि ऊपर दी गई जानकारी सही है और इस अपॉइंटमेंट के संबंध में ARSH Hospital द्वारा संपर्क किए जाने से सहमत हूँ।"),
  };
  for (const [english, translation] of Object.entries(labels)) body = body.replaceAll(`>${english}<`, `>${translation}<`);
  const placeholders: Record<string, string> = {
    "Full name of patient": "Full name / मरीज़ का पूरा नाम",
    "10-digit mobile number": "10-digit number / 10 अंकों का नंबर",
    "Age": "Age / उम्र",
  };
  for (const [english, translation] of Object.entries(placeholders)) body = body.replaceAll(`placeholder="${english}"`, `placeholder="${translation}"`);
  body = body.replace('<option value="">Select</option>', '<option value="">Select / चुनें</option>');
  body = body.replace('<option value="">Any available doctor</option>', '<option value="">Select a doctor / डॉक्टर चुनें</option>');
  body = body.replace(/(<select\b[^>]*id="pSpec") required/, "$1")
    .replace(/(<select\b[^>]*id="pDoc") disabled/, "$1")
    .replace(/(<select\b[^>]*id="pGender") required/, "$1");
  body = body.replace('<div class="fhead"><span class="step-no">2</span>', '<p class="slot-hint">Choose a speciality or a doctor. / विभाग या डॉक्टर में से कोई एक चुनें।</p><div class="fhead"><span class="step-no">2</span>');
  for (const [value, hindi] of [["Male", "पुरुष"], ["Female", "महिला"], ["Other", "अन्य"]]) body = body.replace(`<option>${value}</option>`, `<option value="${value}">${value} / ${hindi}</option>`);
  return body.replace('Choose your speciality or doctor, pick a time slot and pay online. You will get a token number right away.', 'Choose your doctor, check live availability and request an appointment. Pay the consultation fee at the hospital.').replace('<!--ARSH:APPOINTMENT_THANK_YOU-->', thankYou.body);
}

export const appointmentPageCss = `
${thankYou.css}
.source-page-book-appointment:has(#thanksView:not(.d-none)) .main-pull{margin-top:0;padding-top:24px}
.source-page-book-appointment #thanksView [hidden]{display:none!important}
.source-page-book-appointment #thanksView .ty{width:100%;max-width:680px}
.source-page-book-appointment #thanksView .ty-head h2{color:#fff;border:0;padding:0;margin:0;font-size:21px;line-height:1.3}
.source-page-book-appointment #thanksView .ty-head{text-align:left}
.source-page-book-appointment #thanksView .ty-badge{max-width:100%}
.source-page-book-appointment #thanksView .ty dd{min-width:0}
@media(max-width:560px){.source-page-book-appointment #thanksView .ty{margin:12px 0}.source-page-book-appointment #thanksView .ty-head h2{font-size:19px}}
.source-page-book-appointment .page-hero{text-align:center}
.source-page-book-appointment .page-hero h1{margin-inline:auto;line-height:1.2}
.source-page-book-appointment .page-hero p{max-width:46rem;margin-inline:auto}
.source-page-book-appointment [lang="hi"]{font-family:'Noto Sans Devanagari','Nirmala UI',sans-serif;font-weight:inherit}
.source-page-book-appointment :is(.form-label,.fhead h2,.fhead small,.sum-card h2,.sum-row,.sum-total,.secure,.form-check-label,.invalid-feedback,.slot-hint,.invalid-slot){line-height:1.6;overflow-wrap:anywhere}
.source-page-book-appointment .sum-row>span:first-child{min-width:0;flex:1;padding-right:12px}
.source-page-book-appointment .sum-row>span:last-child{min-width:0;max-width:55%;text-align:right}
.source-page-book-appointment .sum-total{align-items:flex-start;gap:12px}
.source-page-book-appointment .sum-total>span,.source-page-book-appointment .sum-total>strong{flex:1;min-width:0}
.source-page-book-appointment .sum-total>strong{text-align:right;font-size:.95rem;line-height:1.6}
.source-page-book-appointment #payBtn{white-space:normal;line-height:1.6}
.source-page-book-appointment .consultation-options{border:0;min-width:0;padding-block:0}
.source-page-book-appointment .consultation-options legend{float:none;width:auto;padding:0;margin:0 0 10px;font-size:.8rem}
.source-page-book-appointment .consultation-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.source-page-book-appointment .consultation-choice{position:relative;display:block;min-width:0;cursor:pointer}
.source-page-book-appointment .consultation-choice>input{position:absolute;width:1px;height:1px;opacity:0}
.source-page-book-appointment .consultation-box{display:flex;flex-direction:column;gap:14px;height:100%;min-height:112px;padding:16px;border:1.5px solid #d3e3f1;border-radius:14px;background:#fff;transition:background .15s,border-color .15s,box-shadow .15s}
.source-page-book-appointment .consultation-choice-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.source-page-book-appointment .consultation-choice-top b{display:block;color:#073d78;font-size:.96rem;line-height:1.35}
.source-page-book-appointment .consultation-choice-top small{display:block;margin-top:3px;color:#5f7387;font-size:.82rem;line-height:1.5}
.source-page-book-appointment .consultation-radio{display:grid;place-items:center;flex:none;width:19px;height:19px;border:2px solid #b9d3ea;border-radius:50%;margin-top:2px}
.source-page-book-appointment .consultation-price{display:block;margin-top:auto;color:#073d78;font:700 1.12rem/1.5 'DM Sans',sans-serif}
.source-page-book-appointment .consultation-price-hint{color:#5f7387;font-size:.78rem;font-weight:400}
.source-page-book-appointment .consultation-choice input:checked+.consultation-box{border-color:#1267bd;background:#eef7fd;box-shadow:0 0 0 2px rgba(18,103,189,.1)}
.source-page-book-appointment .consultation-choice input:checked+.consultation-box .consultation-radio{border-color:#1267bd}
.source-page-book-appointment .consultation-choice input:checked+.consultation-box .consultation-radio::after{content:"";width:9px;height:9px;border-radius:50%;background:#1267bd}
.source-page-book-appointment .consultation-choice input:focus-visible+.consultation-box{outline:3px solid #073d78;outline-offset:3px}
.source-page-book-appointment .consultation-choice input:disabled+.consultation-box{background:#f8fbfe;box-shadow:none;border-color:#d3e3f1}
.source-page-book-appointment .consultation-choice:has(input:disabled){cursor:default;grid-column:1/-1}
.source-page-book-appointment .consultation-payment-note{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border:1px solid #dce9f4;border-radius:14px;background:#f8fbfe;color:#073d78}
.source-page-book-appointment .consultation-payment-note>i{font-size:22px;flex:none}
.source-page-book-appointment .consultation-payment-note>div{flex:1;min-width:0}
.source-page-book-appointment .consultation-payment-note b{display:block;font-size:.88rem}
.source-page-book-appointment .consultation-payment-note div>span{display:block;margin-top:3px;color:#5f7387;font-size:.78rem;line-height:1.6}
.source-page-book-appointment .consultation-payment-note>strong{flex:none;font-size:1rem}
@media(max-width:575.98px){.source-page-book-appointment .consultation-grid{gap:10px}.source-page-book-appointment .consultation-box{padding:13px;min-height:108px}.source-page-book-appointment .consultation-choice-top{gap:6px}.source-page-book-appointment .consultation-choice-top b{font-size:.88rem}}
@media(prefers-reduced-motion:reduce){.source-page-book-appointment .consultation-box{transition:none}}
@media(max-width:575.98px){.source-page-book-appointment .fhead h2{font-size:1rem}.source-page-book-appointment .page-hero p{font-size:.95rem}}
`;
