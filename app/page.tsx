import type { Metadata } from "next";
import home from "@/content/home.json";
import { SourcePage } from "@/components/SourcePage";
import { InlinePatientStories } from "@/components/InlinePatientStories";
import { getCi4, renderHomeBody, renderHomeSlider, renderHomePatientStories, activeHomeSliders, HOME_SLIDER_WIDTH, HOME_SLIDER_HEIGHT, type Ci4Slider } from "@/lib/server-page-data";

export const metadata: Metadata = { title: home.title };
export const revalidate = 60;

export default async function HomePage() {
  let body = home.body;
  const [homeResult, sliderResult, blogsResult, storiesResult, specialitiesResult] = await Promise.allSettled([getCi4("home"), getCi4("sliders"), getCi4("blogs?per_page=9"), getCi4("patient-stories"), getCi4("specialities")]);
  const data = homeResult.status === "fulfilled" ? homeResult.value : null;
  const sliders = activeHomeSliders(sliderResult.status === "fulfilled" && Array.isArray(sliderResult.value) ? sliderResult.value as Ci4Slider[] : []);
  const blogs = blogsResult.status === "fulfilled" && Array.isArray(blogsResult.value) ? blogsResult.value : [];
  const stories = storiesResult.status === "fulfilled" && Array.isArray(storiesResult.value) ? storiesResult.value : [];
  const specialities = specialitiesResult.status === "fulfilled" && Array.isArray(specialitiesResult.value) ? specialitiesResult.value : data?.specialities;
  const pageData = { ...data, ...(Array.isArray(specialities) ? { specialities } : {}), blogs };
  body = renderHomeBody(body, pageData);
  const initialApiData = { specialities: [], doctors: [], ...pageData, sliders };
  body = renderHomeSlider(body, sliders);
  body = renderHomePatientStories(body, stories);
  return <>{sliders[0] && <link rel="preload" as="image" href={sliders[0].image_url} fetchPriority="high" />}<SourcePage data={{ ...home, body, css: `${home.css}\n${homeSliderCss}\n${homeBlogCss}\n#specialities .spec-icon img{display:block;width:32px;height:32px;object-fit:contain}`, initialApiData }} /><InlinePatientStories /></>;
}

const homeBlogCss = `
#life{scroll-margin-top:100px}
#life .life-card{display:flex;flex-direction:column;border-radius:18px}
#life .life-card .ph{display:block;position:relative;flex:none;width:100%;height:auto;aspect-ratio:16/9;overflow:hidden;background:#f7f9fc;border-bottom:1px solid #e4edf5;line-height:0}
#life .life-card .ph img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;object-position:center;transform:none}
#life .life-card .body{display:flex;flex-direction:column;align-items:flex-start;flex:1;gap:10px;padding:18px 20px 20px;min-width:0}
#life .life-card .blog-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;font-size:12px;line-height:1.5;color:#5f7387}
#life .life-card .blog-category{background:#eef5fc;color:#073d78;border-radius:6px;padding:3px 8px;font-weight:600;text-transform:capitalize}
#life .life-card h3{margin:0;font-size:18px;line-height:1.65;font-weight:700;overflow-wrap:anywhere}
#life .life-card .meta{margin:0;font-size:14px;line-height:1.7;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#life .life-card .link-sm{display:inline-flex;align-items:center;gap:6px;margin-top:auto;padding-top:4px;min-height:36px;font-size:14px;font-weight:600}
#life .life-card .body h3 a,#life .life-card .link-sm{color:#073d78}
#life .life-card .body h3 a:hover,#life .life-card .link-sm:hover{color:#052f5e}
#life .view{display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap;color:#073d78}
@media(max-width:575.98px){#life>.wrap>.d-flex{flex-wrap:wrap;align-items:flex-start!important;gap:10px!important}#life .life-card .body{padding:16px}#life .life-card h3{font-size:17px}#life .view{font-size:13px}}
`;

const homeSliderCss = `
#heroSlider.hero{padding:0;background:#eef5fb}
#heroSlider .slides{display:block;position:relative;width:100%;aspect-ratio:${HOME_SLIDER_WIDTH}/${HOME_SLIDER_HEIGHT};overflow:hidden;isolation:isolate}
#heroSlider .slide{position:absolute;inset:0;width:100%;height:100%;max-width:none;min-height:0;padding:0;margin:0;display:block;line-height:0;transition:none}
#heroSlider .slide.active{z-index:2}
.slide.is-leaving{opacity:1;visibility:visible;z-index:1}
.slide.is-animating{will-change:transform,opacity}
#heroSlider .home-slider-image{display:block;width:100%;height:100%;max-width:none;object-fit:contain}
.hero-ctrl{inset:0;top:0;bottom:0;pointer-events:none}
.hero-ctrl .wrap{position:relative;width:100%;max-width:none;height:100%;padding-inline:clamp(.75rem,3vw,2.5rem);justify-content:space-between;gap:.75rem;pointer-events:none}
.hc-btn{width:42px;height:42px;transition:transform .25s,background .25s,color .25s,box-shadow .25s}
.hero-ctrl .hc-btn{pointer-events:auto;background:rgba(255,255,255,.9);backdrop-filter:blur(5px)}
#heroSlider .hero-ctrl .hc-btn:hover,#heroSlider .hero-ctrl .hc-btn:focus-visible{background:#d7192e;border-color:#d7192e;color:#fff;transform:scale(1.08);box-shadow:0 6px 18px rgba(215,25,46,.25)}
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
