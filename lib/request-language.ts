import { cookies } from "next/headers";
import { cache } from "react";
import { LANGUAGE_COOKIE, normalizeLanguage, type ResponseLanguage } from "@/lib/language";

// React cache is scoped to the server render, never shared between visitors/languages.
const report = cache(() => ({status:undefined as ResponseLanguage | undefined}));
export function recordResponseLanguage(language?:ResponseLanguage) {
  if (language?.requested !== "hi") return;
  const current = report();
  const rank = {complete:0,partial:1,fallback:2};
  if (!current.status || (rank[language.status || "complete"] >= rank[current.status.status || "complete"])) current.status = language;
}
export const getLanguageReport = () => report().status;

export async function getRequestLanguage() {
  // Standalone snapshot tools have no request context and use English.
  try { return normalizeLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value); }
  catch { return "en" as const; }
}
