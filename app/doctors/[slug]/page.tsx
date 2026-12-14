import type { Metadata } from "next";
import { doctorLabel } from "@/public/page-scripts/doctor-label.js";
import { notFound } from "next/navigation";
import { DoctorProfile } from "@/components/DoctorProfile";
import { getDoctorProfile } from "@/lib/doctor-profile";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const doctor = await getDoctorProfile(slug);
  if (!doctor) return { title: "Doctor not found | ARSH Hospital" };
  const label = doctorLabel(doctor);
  return {
    title: `${doctor.name}${label ? ` | ${label}` : ""} | ARSH Hospital, Gaya`,
    description: `${doctor.name}${doctor.qualification ? `, ${doctor.qualification}` : ""}${label ? ` — ${label}` : ""}. View consultation details and book an appointment at ARSH Super Speciality Hospital, Gaya.`,
    openGraph: { images: doctor.photo_url ? [doctor.photo_url] : undefined },
  };
}

export default async function DoctorDetailRoute({ params }: Props) {
  const { slug } = await params;
  const doctor = await getDoctorProfile(slug);
  if (!doctor) notFound();
  return <DoctorProfile doctor={doctor} />;
}
