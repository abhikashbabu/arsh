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
    "Time slot": mixed("Time slot", "समय चुनें"),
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
  body = body.replace('<option value="">Any available doctor</option>', '<option value="">Choose a speciality first / पहले विभाग चुनें</option>');
  for (const [value, hindi] of [["Male", "पुरुष"], ["Female", "महिला"], ["Other", "अन्य"]]) body = body.replace(`<option>${value}</option>`, `<option value="${value}">${value} / ${hindi}</option>`);
  return body.replace('Choose your speciality or doctor, pick a time slot and pay online. You will get a token number right away.', 'Choose your doctor, check live availability and request an appointment. Pay the consultation fee at the hospital.');
}

export const appointmentPageCss = `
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
@media(max-width:575.98px){.source-page-book-appointment .fhead h2{font-size:1rem}.source-page-book-appointment .page-hero p{font-size:.95rem}}
`;
