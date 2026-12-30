"use client";

import { useEffect } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { localizeText } from "@/lib/language";

export function InlinePatientStories() {
  const {language} = useLanguage();
  useEffect(() => {
    let active: { card: HTMLElement; player: HTMLVideoElement | HTMLIFrameElement } | null = null;
    const stop = () => {
      if (!active) return;
      if (active.player instanceof HTMLVideoElement) {
        active.player.pause();
        active.player.removeAttribute("src");
        active.player.load();
      } else active.player.src = "about:blank";
      active.player.remove();
      active.card.classList.remove("is-playing");
      active = null;
    };
    const play = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest<HTMLButtonElement>("button[data-story-play]");
      const card = trigger?.closest<HTMLElement>("[data-inline-story]");
      if (!card) return;
      const source = card.dataset.videoSrc || "", youtubeId = card.dataset.youtubeId || "";
      if (!source && !youtubeId) return;
      stop();
      const title = card.dataset.videoTitle || localizeText("Patient story",language);
      if (youtubeId) {
        const player = document.createElement("iframe");
        player.className = "story-inline-player";
        player.title = title;
        player.allow = "autoplay; encrypted-media; picture-in-picture";
        player.allowFullscreen = true;
        player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&playsinline=1`;
        card.appendChild(player);
        active = { card, player };
      } else {
        const player = document.createElement("video");
        player.className = "story-inline-player";
        player.setAttribute("aria-label", title);
        player.controls = true;
        player.playsInline = true;
        player.preload = "metadata";
        if (card.dataset.videoPoster) player.poster = card.dataset.videoPoster;
        player.src = source;
        card.appendChild(player);
        active = { card, player };
        // Keep native controls available if the browser requires another play tap.
        void player.play().catch(() => {});
      }
      card.classList.add("is-playing");
      active.player.focus({ preventScroll: true });
    };
    document.addEventListener("click", play);
    document.addEventListener("arsh:stop-inline-stories", stop);

    const cleanups: Array<() => void> = [];
    const loadPreview = (video: HTMLVideoElement) => {
      if (video.getAttribute("src")) return;
      const showFrame = () => video.classList.add("has-story-frame");
      const seek = () => {
        if (Number.isFinite(video.duration) && video.duration > 0.1) video.currentTime = Math.min(1, video.duration / 3);
        else if (video.readyState >= 2) showFrame();
      };
      const loaded = () => { if (video.currentTime > 0 || video.duration <= 0.1) showFrame(); };
      video.addEventListener("loadedmetadata", seek);
      video.addEventListener("loadeddata", loaded);
      video.addEventListener("seeked", showFrame);
      video.muted = true;
      video.src = video.dataset.videoSrc || "";
      video.load();
      cleanups.push(() => {
        video.removeEventListener("loadedmetadata", seek);
        video.removeEventListener("loadeddata", loaded);
        video.removeEventListener("seeked", showFrame);
        video.pause();
        video.removeAttribute("src");
        video.classList.remove("has-story-frame");
        video.load();
      });
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        loadPreview(entry.target as HTMLVideoElement);
      });
    }, { rootMargin: "200px" });
    const seen = new WeakSet<Element>();
    const scan = (node:Node) => {
      if (!(node instanceof Element)) return;
      const videos = [...node.querySelectorAll<HTMLVideoElement>(".speciality-story-card video[data-story-preview]")];
      if (node.matches(".speciality-story-card video[data-story-preview]")) videos.push(node as HTMLVideoElement);
      videos.forEach(video => { if (!seen.has(video)) { seen.add(video); observer.observe(video); } });
    };
    scan(document.body);
    const changes = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan)));
    changes.observe(document.body,{childList:true,subtree:true});
    return () => {
      document.removeEventListener("click", play);
      document.removeEventListener("arsh:stop-inline-stories", stop);
      observer.disconnect();
      changes.disconnect();
      stop();
      cleanups.forEach(cleanup => cleanup());
    };
  }, [language]);

  return <style>{inlineStoryCss}</style>;
}

const inlineStoryCss = `
.speciality-story-card.video{width:100%;max-width:300px;margin-inline:auto;aspect-ratio:9/16;padding:0;border:0;background:#071b2c;position:relative;overflow:hidden;text-align:left}
.speciality-story-card .story-play-trigger{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:transparent;cursor:pointer;z-index:2;color:inherit}
.speciality-story-card .story-play-trigger:focus-visible{outline:3px solid #1267bd;outline-offset:-4px}
.speciality-story-card.video img,.speciality-story-card.video video,.speciality-story-card.video iframe{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:center;border:0}
.speciality-story-card.video video[data-story-preview]{opacity:0;pointer-events:none}
.speciality-story-card.video video.has-story-frame{opacity:1}
.speciality-story-card .story-play-trigger::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 50%,rgba(4,24,44,.65));pointer-events:none}
.speciality-story-card .cap{pointer-events:none}
.speciality-story-card .cap small{display:block;margin-top:4px;font-size:12px;line-height:1.5;font-weight:400;color:#c4d9e7}
.speciality-story-card.video.is-playing::after,.speciality-story-card.is-playing .story-play-trigger,.speciality-story-card.is-playing .cap{display:none}
.speciality-story-card.video .story-inline-player{z-index:3;background:#000;opacity:1;pointer-events:auto}
#patients .view{display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap}
@media(max-width:575.98px){#patients>.wrap>.d-flex{flex-wrap:wrap;align-items:flex-start!important}#patients .view{font-size:13px}.speciality-story-card .cap{font-size:14px;line-height:1.5}}
`;
