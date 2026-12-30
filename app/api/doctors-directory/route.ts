import { NextResponse } from "next/server";
import { getDoctorDirectory } from "@/lib/doctor-directory";
import { getRequestLanguage } from "@/lib/request-language";
import { normalizeLanguage } from "@/lib/language";

export const revalidate = 60;

export async function GET(request:Request) {
  try {
    const params = new URL(request.url).searchParams;
    const language = params.has("lang") ? normalizeLanguage(params.get("lang")) : await getRequestLanguage();
    const data = await getDoctorDirectory(language);
    return NextResponse.json({ ok: true, data, language:data.responseLanguage }, { headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300", Vary:"Cookie" } });
  } catch {
    return NextResponse.json({ ok: false, message: "Doctors are temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
