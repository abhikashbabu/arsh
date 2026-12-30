export const CAREER_SUBMIT_URL = "https://arsh.appsredx.com/api/v1/careers/apply";

export type CareerFieldName = "name" | "mobile" | "email" | "position" | "qualification" | "registration_no" | "experience" | "resume" | "message";
export type CareerErrors = Partial<Record<CareerFieldName, string>>;
type CareerField = { name: CareerFieldName; label: string; required: boolean; max_length?: number; options?:Array<{value:string;label:string}> };
export type CareerOpening = { id?: string | number; position: string; position_value?: string; title: string; experience: string; salary: string; location: string; description: string };
export type CareersConfig = { title: string; fields: CareerField[]; openings: CareerOpening[]; resume: { extensions: string[]; max_bytes: number } };

const defaultFields: CareerField[] = [
  { name: "name", label: "Full name", required: true, max_length: 120 },
  { name: "email", label: "Email", required: true, max_length: 254 },
  { name: "mobile", label: "Mobile number", required: true, max_length: 20 },
  { name: "position", label: "Position", required: true, max_length: 160 },
  { name: "qualification", label: "Qualification", required: true, max_length: 254 },
  { name: "registration_no", label: "Medical council registration number", required: true, max_length: 100 },
  { name: "experience", label: "Experience (years)", required: true },
  { name: "resume", label: "Upload CV", required: true },
  { name: "message", label: "Message", required: false, max_length: 5000 },
];

const templateOpenings: CareerOpening[] = [
  { position: "Consultant Physician", title: "Consultant Physician (MD / DNB Medicine)", experience: "3 years or more", salary: "As per industry standards", location: "Gaya, Bihar", description: "Manage OPD and IPD patients." },
  { position: "General Surgeon", title: "General Surgeon (MS / DNB Surgery)", experience: "3 years or more", salary: "As per industry standards", location: "Gaya, Bihar", description: "Perform elective and emergency surgeries." },
  { position: "Pediatrician", title: "Pediatrician (MD / DNB / DCH)", experience: "2 years or more", salary: "As per industry standards", location: "Gaya, Bihar", description: "Provide OPD and ward care for children." },
  { position: "Emergency Medical Officer", title: "Emergency Medical Officer (MBBS)", experience: "1 year or more", salary: "As per industry standards", location: "Gaya, Bihar", description: "Attend emergency cases in rotational shifts." },
  { position: "Resident Medical Officer", title: "Resident Medical Officer (MBBS)", experience: "Fresher, 0 to 1 year", salary: "As per industry standards", location: "Gaya, Bihar", description: "Monitor admitted patients in rotational shifts." },
];

const plainText = (value: unknown, fallback = "") => typeof value === "string" && value.trim() ? value.trim() : fallback;

export function careersConfig(data: unknown): CareersConfig {
  const source = data && typeof data === "object" ? data as Record<string, any> : {};
  const fields = Array.isArray(source.fields) ? source.fields : [];
  const extensions = Array.isArray(source.resume?.extensions) ? source.resume.extensions.filter((value: unknown) => typeof value === "string" && ["pdf", "doc", "docx"].includes(value.toLowerCase())).map((value: string) => value.toLowerCase()) : [];
  const maxBytes = Number(source.resume?.max_bytes);
  return {
    title: typeof source.title === "string" && source.title.trim() ? source.title.trim() : "Careers at ARSH",
    openings: Array.isArray(source.openings) ? source.openings
      .filter((item: any) => item && item.is_active !== false && item.is_active !== 0 && item.is_active !== "0" && plainText(item.position))
      .map((item: any): CareerOpening => ({
        id: typeof item.id === "string" || typeof item.id === "number" ? item.id : undefined,
        position: plainText(item.position), position_value: plainText(item.position_value, plainText(item.position)), title: plainText(item.title, item.position),
        experience: plainText(item.experience), salary: plainText(item.salary),
        location: plainText(item.location), description: plainText(item.job_description, plainText(item.description)),
      })) : templateOpenings,
    fields: defaultFields.map(fallback => {
      const field = fields.find((item: any) => item?.name === fallback.name);
      const maxLength = Number(field?.max_length);
      const options = Array.isArray(field?.options) ? field.options.flatMap((label:unknown,index:number) => {
        const value = field.option_values?.[index];
        // Never submit a translated display label when the backend has supplied codes.
        return typeof label === "string" && (typeof value === "string" || typeof value === "number") ? [{label,value:String(value)}] : [];
      }) : undefined;
      return { ...fallback, label: typeof field?.label === "string" && field.label.trim() ? field.label.trim() : fallback.label, required: typeof field?.required === "boolean" ? field.required : fallback.required, max_length: Number.isInteger(maxLength) && maxLength > 0 ? maxLength : fallback.max_length, options };
    }),
    resume: { extensions: extensions.length ? [...new Set<string>(extensions)] : ["pdf", "doc", "docx"], max_bytes: Number.isFinite(maxBytes) && maxBytes > 0 ? Math.min(maxBytes, 2 * 1024 * 1024) : 2 * 1024 * 1024 },
  };
}

export function validateCareerApplication(data: FormData, config: CareersConfig): CareerErrors {
  const errors: CareerErrors = {};
  for (const field of config.fields.filter(item => item.name !== "resume")) {
    const value = String(data.get(field.name) || "").trim();
    if (field.required && !value) errors[field.name] = `Please enter your ${field.label.toLowerCase()}.`;
    else if (field.max_length && value.length > field.max_length) errors[field.name] = `Please use ${field.max_length} characters or fewer.`;
    data.set(field.name, value);
  }
  const mobile = String(data.get("mobile") || ""), email = String(data.get("email") || "");
  if (mobile && !errors.mobile && (!/^\+?[\d\s().-]+$/.test(mobile) || !/^\d{10,15}$/.test(mobile.replace(/\D/g, "")))) errors.mobile = "Please enter a valid mobile number, including country code if needed.";
  if (email && !errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Please enter a valid email address.";
  const position = String(data.get("position") || ""), experience = String(data.get("experience") || "");
  const opening = config.openings.find(item => (item.position_value || item.position) === position);
  if (position && !opening && !(config.openings.length === 0 && position === "General application")) errors.position = "Please select an available position.";
  const experienceOptions = config.fields.find(field => field.name === "experience")?.options;
  if (experience && !experienceOptions?.some(option => option.value === experience) && (!/^\d+(?:\.\d+)?$/.test(experience) || Number(experience) > 50)) errors.experience = "Please enter experience between 0 and 50 years.";
  data.delete("job_id");
  if (opening?.id != null) { data.set("job_id", String(opening.id)); data.delete("position"); }
  else if (opening) data.set("position", opening.position_value || opening.position);
  const resume = data.get("resume"), required = config.fields.find(field => field.name === "resume")?.required;
  if (!(resume instanceof File) || !resume.name || resume.size === 0) {
    if (required) errors.resume = "Please upload your resume.";
  } else if (!config.resume.extensions.includes(resume.name.split(".").pop()?.toLowerCase() || "")) errors.resume = `Please upload a ${config.resume.extensions.map(extension => extension.toUpperCase()).join(", ")} file.`;
  else if (resume.size > config.resume.max_bytes) errors.resume = `Your resume must be ${config.resume.max_bytes / (1024 * 1024)} MB or smaller.`;
  return errors;
}

export class CareerSubmissionError extends Error {
  constructor(message: string, public fields: CareerErrors = {}) { super(message); this.name = "CareerSubmissionError"; }
}

export async function submitCareerApplication(data: FormData, signal?: AbortSignal, fetcher: typeof fetch = fetch) {
  // Send the complete application and CV directly to the hospital's upload endpoint.
  const response = await fetcher(CAREER_SUBMIT_URL, { method: "POST", headers: { Accept: "application/json" }, body: data, signal });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok !== true) {
    const fields: CareerErrors = {};
    if (payload?.errors && typeof payload.errors === "object" && !Array.isArray(payload.errors)) {
      for (const field of defaultFields) {
        const value = payload.errors[field.name];
        if (typeof value === "string") fields[field.name] = value;
        else if (Array.isArray(value)) fields[field.name] = value.filter(item => typeof item === "string").join(" ");
      }
    }
    const messages = Array.isArray(payload?.errors) ? payload.errors.filter((item: unknown) => typeof item === "string").join(" ") : "";
    throw new CareerSubmissionError(typeof payload?.message === "string" ? payload.message : messages || "We could not submit your application. Please try again.", fields);
  }
  return typeof payload.message === "string" ? payload.message : "Thank you. Your application has been submitted to ARSH Hospital.";
}
