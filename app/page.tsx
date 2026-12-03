import type { Metadata } from "next";
import home from "@/content/home.json";
import { SourcePage } from "@/components/SourcePage";
import { getCi4, renderHomeBody, renderHomeSlider, type Ci4Slider } from "@/lib/server-page-data";

export const metadata: Metadata = { title: home.title };
export const revalidate = 60;

export default async function HomePage() {
  let body = home.body;
  let initialApiData: unknown;
  const [homeResult, sliderResult] = await Promise.allSettled([getCi4("home"), getCi4("sliders")]);
  const data = homeResult.status === "fulfilled" ? homeResult.value : null;
  const sliders = sliderResult.status === "fulfilled" && Array.isArray(sliderResult.value) ? sliderResult.value as Ci4Slider[] : [];
  if (data && Array.isArray(data.specialities) && Array.isArray(data.doctors)) {
    body = renderHomeBody(body, data);
    initialApiData = { ...data, sliders };
  }
  if (sliders.length) body = renderHomeSlider(body, sliders);
  return <SourcePage data={{ ...home, body, css: `${home.css}\n${homeSliderCss}`, initialApiData }} />;
}

const homeSliderCss = `
.hero-photo{width:100%;max-height:58vh;aspect-ratio:16/10;min-height:0;align-self:center;background:rgba(255,255,255,.72);border-radius:28px 28px 28px 110px}
.hero-photo img{object-fit:contain;border-radius:inherit}
.hero-ctrl{bottom:1.25rem}
.hero-ctrl .wrap{justify-content:center;gap:.75rem}
.hc-btn{width:42px;height:42px;transition:transform .25s,background .25s,color .25s,box-shadow .25s}
.hc-btn:hover{transform:scale(1.08);box-shadow:0 6px 18px rgba(7,61,120,.22)}
.hc-btn:active{transform:scale(.94)}
.hc-btn#hPrev:hover .bi{animation:home-arrow-left .45s ease}
.hc-btn#hNext:hover .bi{animation:home-arrow-right .45s ease}
@keyframes home-arrow-left{50%{transform:translateX(-3px)}}
@keyframes home-arrow-right{50%{transform:translateX(3px)}}
.dots{align-items:center;gap:.5rem;padding:.35rem .6rem;border-radius:999px;background:rgba(255,255,255,.82)}
.dots button{width:9px;height:9px;cursor:pointer}
.dots button.on{width:24px}
@media(max-width:991.98px){.hero-photo{width:100%;max-height:none;aspect-ratio:16/9;min-height:0;margin:1rem 0 0;border-radius:22px 22px 22px 64px}.hero-photo img{border-radius:inherit}.hero-ctrl{bottom:.8rem}.hc-btn{width:38px;height:38px}}
@media(max-width:575.98px){.hero-photo{aspect-ratio:16/10;border-radius:18px 18px 18px 48px}.hero-ctrl{bottom:.55rem}.hc-btn{width:34px;height:34px}.hero-ctrl .wrap{gap:.5rem}}
@media(prefers-reduced-motion:reduce){.hc-btn,.dots button{transition:none;animation:none!important}}
`;
