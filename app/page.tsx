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
.hero{padding-bottom:4.8rem}
.slides{width:100%}
.slide{width:100%;max-width:none;min-height:0;padding:0;display:block}
.hero-photo{position:relative;width:100%;height:auto;max-height:min(72vh,760px);aspect-ratio:auto;min-height:0;margin:0;border-radius:0;background:#fff;overflow:hidden}
.hero-photo img{position:relative;inset:auto;display:block;width:100%;height:auto;max-height:min(72vh,760px);object-fit:contain;border-radius:0;box-shadow:none}
.hero-ctrl{bottom:1rem}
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
@media(max-width:991.98px){.hero{padding-bottom:4.5rem}.hero-photo,.hero-photo img{max-height:62vh}.hero-ctrl{bottom:.8rem}.hc-btn{width:38px;height:38px}}
@media(max-width:575.98px){.hero{padding-bottom:4.2rem}.hero-photo,.hero-photo img{max-height:55vh}.hero-ctrl{bottom:.55rem}.hc-btn{width:34px;height:34px}.hero-ctrl .wrap{gap:.5rem}}
@media(prefers-reduced-motion:reduce){.hc-btn,.dots button{transition:none;animation:none!important}}
`;
