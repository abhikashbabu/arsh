import type { Metadata } from "next";
import home from "@/content/home.json";
import { SourcePage } from "@/components/SourcePage";
import { getCi4, renderHomeBody, renderHomeSlider, type Ci4Slider } from "@/lib/server-page-data";

export const metadata: Metadata = { title: home.title };
export const revalidate = 60;

export default async function HomePage() {
  let body = home.body;
  let initialApiData: unknown;
  const [homeResult, sliderResult, blogsResult] = await Promise.allSettled([getCi4("home"), getCi4("sliders"), getCi4("blogs?per_page=9")]);
  const data = homeResult.status === "fulfilled" ? homeResult.value : null;
  const sliders = sliderResult.status === "fulfilled" && Array.isArray(sliderResult.value) ? sliderResult.value as Ci4Slider[] : [];
  const blogs = blogsResult.status === "fulfilled" && Array.isArray(blogsResult.value) ? blogsResult.value : [];
  if (data && Array.isArray(data.specialities) && Array.isArray(data.doctors)) {
    body = renderHomeBody(body, { ...data, blogs });
    initialApiData = { ...data, sliders, blogs };
  } else if (blogs.length) {
    body = renderHomeBody(body, { blogs });
    initialApiData = { blogs, sliders };
  }
  if (sliders.length) body = renderHomeSlider(body, sliders);
  return <SourcePage data={{ ...home, body, css: `${home.css}\n${homeSliderCss}\n${homeBlogCss}`, initialApiData }} />;
}

const homeBlogCss = `
#life .life-card .ph{aspect-ratio:2.25/1;overflow:hidden;background:#f2f7fb}
#life .life-card .ph img{width:100%;height:100%;object-fit:contain;object-position:center}
#life .life-card .body h3 a,#life .life-card .link-sm{color:#073d78}
#life .life-card .body h3 a:hover,#life .life-card .link-sm:hover{color:#052f5e}
`;

const homeSliderCss = `
.hero{padding:0;background:#fff}
.slides{width:100%;overflow:hidden;isolation:isolate}
.slide{width:100%;max-width:none;min-height:0;padding:0;display:block;line-height:0;transition:none}
.slide.active{position:relative;z-index:2}
.slide.is-leaving{opacity:1;visibility:visible;z-index:1}
.slide.is-animating{will-change:transform,opacity}
.home-slider-image{display:block;width:100%;height:auto;max-width:none;object-fit:contain}
.hero-ctrl{inset:0;top:0;bottom:0;pointer-events:none}
.hero-ctrl .wrap{position:relative;width:100%;max-width:none;height:100%;padding-inline:clamp(.75rem,3vw,2.5rem);justify-content:space-between;gap:.75rem;pointer-events:none}
.hc-btn{width:42px;height:42px;transition:transform .25s,background .25s,color .25s,box-shadow .25s}
.hero-ctrl .hc-btn{pointer-events:auto;background:rgba(255,255,255,.9);backdrop-filter:blur(5px)}
.hc-btn:hover{transform:scale(1.08);box-shadow:0 6px 18px rgba(7,61,120,.22)}
.hc-btn:active{transform:scale(.94)}
.hc-btn#hPrev:hover .bi{animation:home-arrow-left .45s ease}
.hc-btn#hNext:hover .bi{animation:home-arrow-right .45s ease}
@keyframes home-arrow-left{50%{transform:translateX(-3px)}}
@keyframes home-arrow-right{50%{transform:translateX(3px)}}
.dots{position:absolute;left:50%;bottom:1rem;transform:translateX(-50%);align-items:center;gap:.5rem;padding:.35rem .6rem;border-radius:999px;background:rgba(255,255,255,.88);backdrop-filter:blur(5px);pointer-events:auto}
.dots button{width:9px;height:9px;cursor:pointer}
.dots button.on{width:24px}
@media(max-width:991.98px){.hc-btn{width:38px;height:38px}.dots{bottom:.75rem}}
@media(max-width:575.98px){.hc-btn{width:34px;height:34px}.hero-ctrl .wrap{padding-inline:.65rem;gap:.5rem}.dots{bottom:.55rem}}
@media(prefers-reduced-motion:reduce){.hc-btn,.dots button{transition:none;animation:none!important}}
`;
