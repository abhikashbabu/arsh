const consultationTypes: Record<string, string> = {
  normal: "Normal", premium: "Premium", vip: "VIP", emergency: "Emergency",
};

export class AppointmentRequestError extends Error {}

export function normalizeAppointmentRequest(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AppointmentRequestError("Invalid appointment request. / अपॉइंटमेंट की जानकारी सही नहीं है।");
  const request = value as Record<string, unknown>;
  const key = typeof request.type === "string" ? request.type.trim().toLowerCase() : "";
  const type = Object.hasOwn(consultationTypes, key) ? consultationTypes[key] : undefined;
  if (!type) throw new AppointmentRequestError("Choose Normal, Premium, VIP or Emergency consultation. / कृपया परामर्श का सही विकल्प चुनें।");
  if (![true, 1, "1"].includes(request.consent as boolean | number | string)) throw new AppointmentRequestError("Please confirm your consent to continue. / आगे बढ़ने के लिए कृपया सहमति दें।");
  return { ...request, type, consent: 1 };
}
