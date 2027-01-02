export type AppointmentHistoryItem = {
  id: string | number; token_number?: string; status: string;
  date?: string | null; start?: string | null;
};
export type AppointmentReceiptData = AppointmentHistoryItem & {
  name?: string | null; phone?: string | null; gender?: string | null; age?: number | null;
  doctor_id?: number | null; doctor_name?: string | null; speciality_name?: string | null;
  type?: string | null; consultation_fee?: number | null;
};

export class AppointmentStatusError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export async function appointmentStatusPost(action: "history" | "details", body: Record<string, unknown>, signal?: AbortSignal) {
  const response = await fetch(`/api/ci4/appointments/status/${action}`, {
    method: "POST", credentials: "omit", cache: "no-store", signal,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) {
    const message = response.status === 429 ? "Too many attempts. Please wait before trying again."
      : action === "details" ? "Appointment details are currently unavailable. Please try again later."
      : response.status === 422 ? "Enter a valid 10-digit mobile number."
      : "Appointment status is currently unavailable. Please try again later or contact the hospital.";
    throw new AppointmentStatusError(message, response.status);
  }
  return result;
}
