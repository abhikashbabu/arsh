import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import { SourcePage } from "@/components/SourcePage";
import doctors from "@/content/doctors.json";
import { getDoctorDirectory, renderDoctorDirectoryBody, doctorDirectoryCss } from "@/lib/doctor-directory";

export const revalidate = 60;
export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: doctors.title }); }

export default async function DoctorsPage() {
  const directory = await getDoctorDirectory().catch(() => null);
  return <SourcePage data={{ ...doctors, body: renderDoctorDirectoryBody(doctors.body, directory), css: `${doctors.css}\n${doctorDirectoryCss}`, initialApiData: { doctorDirectory: directory } }} />;
}
