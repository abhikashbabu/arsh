import type { Metadata } from "next";
import { localizedMetadata } from "@/lib/localized-metadata";
import { notFound, redirect } from "next/navigation";
import blogDetail from "@/content/blog-detail.json";
import bookAppointment from "@/content/book-appointment.json";
import angiography from "@/content/angiography.json";
import internationalPatients from "@/content/international-patients.json";
import orthopaedics from "@/content/orthopedic-doctor-in-gaya-bihar.json";
import about from "@/content/about.json";
import contact from "@/content/contact.json";
import { SourcePage } from "@/components/SourcePage";
import { getCi4 } from "@/lib/server-page-data";
import { updateAboutSpecialityLinks } from "@/lib/about-page-links";
import { appointmentPageCss, renderAppointmentBody } from "@/lib/appointment-page";

const pages = {
  "blog-detail": blogDetail,
  "book-appointment": bookAppointment,
  angiography,
  "international-patients": internationalPatients,
  "orthopedic-doctor-in-gaya-bihar": orthopaedics,
  about,
  contact,
};

type PageSlug = keyof typeof pages;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "angiography") redirect("/facilities/angiography");
  if (slug === "orthopedic-doctor-in-gaya-bihar") redirect("/specialities/orthopedic-doctor-in-gaya-bihar");
  if (slug === "blog-detail") redirect("/blog");
  const page = pages[slug as PageSlug];
  return localizedMetadata(page ? { title: page.title, description: "description" in page && typeof page.description === "string" ? page.description : undefined } : {});
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "angiography") redirect("/facilities/angiography");
  if (slug === "orthopedic-doctor-in-gaya-bihar") redirect("/specialities/orthopedic-doctor-in-gaya-bihar");
  if (slug === "blog-detail") redirect("/blog");
  const page = pages[slug as PageSlug];
  if (!page) notFound();
  if (slug === "book-appointment") return <>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" />
    <SourcePage data={{ ...page, body: renderAppointmentBody(page.body), css: `${page.css}\n${appointmentPageCss}` }} />
  </>;
  if (slug === "about") {
    let specialities = [];
    try {
      const data = await getCi4("specialities");
      if (Array.isArray(data)) specialities = data;
    } catch {
      // Keep navigation available through the listing if the API is unavailable.
    }
    return <SourcePage data={{ ...page, body: updateAboutSpecialityLinks(page.body, specialities) }} />;
  }
  return <SourcePage data={page} />;
}
