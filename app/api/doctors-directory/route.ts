import { NextResponse } from "next/server";
import { getDoctorDirectory } from "@/lib/doctor-directory";

export const revalidate = 60;

export async function GET() {
  try {
    return NextResponse.json({ ok: true, data: await getDoctorDirectory() }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ ok: false, message: "Doctors are temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
