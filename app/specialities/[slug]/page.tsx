import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SourcePage } from "@/components/SourcePage";
import { InlinePatientStories } from "@/components/InlinePatientStories";
import orthopaedicsPage from "@/content/orthopedic-doctor-in-gaya-bihar.json";
import { getRelevantPatientStories, getSpeciality, getSpecialityConcerns, getSpecialityDoctors, renderSpecialityBody, specialityMetadata, specialityHighlightsCss } from "@/lib/speciality-page";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getSpeciality(slug);
  return specialityMetadata(detail);
}

export default async function SpecialityDetailRoute({ params }: Props) {
  const { slug } = await params;
  const speciality = await getSpeciality(slug);
  if (speciality) {
    const [doctors, stories, concerns] = await Promise.all([
      getSpecialityDoctors(speciality.id),
      getRelevantPatientStories(speciality.slug, speciality.id),
      getSpecialityConcerns(speciality.id),
    ]);
    const data = {
      ...orthopaedicsPage,
      title: speciality.seo?.seo_title || speciality.title || speciality.name || orthopaedicsPage.title,
      body: renderSpecialityBody(orthopaedicsPage.body, speciality, doctors, stories, concerns),
      css: `${orthopaedicsPage.css}\n.api-section-image{width:100%;height:180px;object-fit:cover;border-radius:14px}.ico img{width:32px;height:32px;object-fit:contain;flex:none}.video video{width:100%;height:100%;object-fit:cover;background:#071b2c}\n${specialityHighlightsCss}`,
      slug: orthopaedicsPage.slug,
    };
    return <><SourcePage key={`speciality-page-${speciality.slug}`} data={data} /><InlinePatientStories key={speciality.slug} /></>;
  }
  notFound();
}
