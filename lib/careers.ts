export const CAREER_SUBMIT_URL = "https://arsh.appsredx.com/api/v1/careers/apply";

export type CareerFieldName = "name" | "mobile" | "email" | "resume";
export type CareerErrors = Partial<Record<CareerFieldName, string>>;
type CareerField = { name: CareerFieldName; label: string; required: boolean; max_length?: number };
export type CareersConfig = { title: string; fields: CareerField[]; resume: { extensions: string[]; max_bytes: number } };

const defaultFields: CareerField[] = [
  { name: "name", label: "Name", required: true, max_length: 120 },
  { name: "mobile", label: "Mobile", required: true, max_length: 20 },
  { name: "email", label: "Email", required: true, max_length: 254 },
  { name: "resume", label: "Upload resume", required: true },
];

export function careersConfig(data: unknown): CareersConfig {
  const source = data && typeof data === "object" ? data as Record<string, any> : {};
  const fields = Array.isArray(source.fields) ? source.fields : [];
  const extensions = Array.isArray(source.resume?.extensions) ? source.resume.extensions.filter((value: unknown) => typeof value === "string" && ["pdf", "doc", "docx"].includes(value.toLowerCase())).map((value: string) => value.toLowerCase()) : [];
  const maxBytes = Number(source.resume?.max_bytes);
  return {
    title: typeof source.title === "string" && source.title.trim() ? source.title.trim() : "Careers at ARSH",
    fields: defaultFields.map(fallback => {
      const field = fields.find((item: any) => item?.name === fallback.name);
      const maxLength = Number(field?.max_length);
      return { ...fallback, label: typeof field?.label === "string" && field.label.trim() ? field.label.trim() : fallback.label, required: field?.required !== false, max_length: Number.isInteger(maxLength) && maxLength > 0 ? maxLength : fallback.max_length };
    }),
    resume: { extensions: extensions.length ? [...new Set<string>(extensions)] : ["pdf", "doc", "docx"], max_bytes: Number.isFinite(maxBytes) && maxBytes > 0 ? Math.min(maxBytes, 5 * 1024 * 1024) : 5 * 1024 * 1024 },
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
  // Send files straight to the hospital's upload endpoint, including resumes up to its configured 5 MB limit.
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
