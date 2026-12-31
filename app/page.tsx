import { localizedMetadata } from "@/lib/localized-metadata";
import type { Metadata } from "next";
import home from "@/content/home-v2.json";
import { SourcePage } from "@/components/SourcePage";
import { InlinePatientStories } from "@/components/InlinePatientStories";
import { getCi4, activeHomeSliders, type Ci4Slider } from "@/lib/server-page-data";
import { renderHomeV2, homeV2Css } from "@/lib/home-v2";
import { getDoctorDirectory } from "@/lib/doctor-directory";

export async function generateMetadata():Promise<Metadata> { return localizedMetadata({ title: home.title, description: home.description }); }
export const revalidate = 60;

export default async function HomePage() {
  const results = await Promise.allSettled([
    getCi4("home"), getCi4("sliders"), getCi4("blogs?per_page=9"),
    getCi4("patient-stories"), getCi4("specialities"), getCi4("facilities"), getDoctorDirectory().then(directory => directory.doctors),
    getCi4("news-media"), getCi4("popups"), getCi4("tpa-insurance"),
  ]);
  const value = (index: number) => {
    const result = results[index];
    return result.status === "fulfilled" ? result.value : null;
  };
  const array = (index: number) => Array.isArray(value(index)) ? value(index) : [];
  const feed = value(0);
  const sliders = activeHomeSliders(array(1) as Ci4Slider[]);
  const body = renderHomeV2({
    specialities: Array.isArray(value(4)) ? value(4) : Array.isArray(feed?.specialities) ? feed.specialities : [],
    doctors: Array.isArray(feed?.doctors) ? feed.doctors : [],
    finderDoctors: Array.isArray(value(6)) ? value(6) : Array.isArray(feed?.doctors) ? feed.doctors : [],
    facilities: array(5), blogs: array(2), stories: array(3), sliders,
    newsMedia: value(7),
    popups: array(8),
    tpaInsurance: value(9),
  });
  return <>
    {sliders[0] && <link rel="preload" as="image" href={sliders[0].image_url} fetchPriority="high" />}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" />
    <SourcePage data={{ ...home, body, css: `${home.css}\n${homeV2Css}` }} />
    <InlinePatientStories />
  </>;
}
