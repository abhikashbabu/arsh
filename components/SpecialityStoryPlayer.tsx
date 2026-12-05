"use client";

import { useEffect, useRef, useState } from "react";

type StoryVideo = { title: string; source: string; youtubeId: string; poster: string };

export function SpecialityStoryPlayer() {
  const [story, setStory] = useState<StoryVideo | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const open = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest<HTMLButtonElement>("button[data-speciality-story]");
      if (!trigger) return;
      triggerRef.current = trigger;
      setStory({ title: trigger.dataset.videoTitle || "Patient story", source: trigger.dataset.videoSrc || "", youtubeId: trigger.dataset.youtubeId || "", poster: trigger.dataset.videoPoster || "" });
    };
    document.addEventListener("click", open);

    // Seek to a frame without playing or copying pixels across API origins.
    const previews = Array.from(document.querySelectorAll<HTMLVideoElement>(".speciality-story-card video[data-story-preview]"));
    const cleanups: Array<() => void> = [];
    const loadPreview = (video: HTMLVideoElement) => {
      if (video.getAttribute("src")) return;
      const showFrame = () => video.classList.add("has-story-frame");
      const seek = () => {
        if (Number.isFinite(video.duration) && video.duration > 0.1) {
          video.currentTime = Math.min(1, video.duration / 3);
        } else if (video.readyState >= 2) showFrame();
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
    previews.forEach(video => observer.observe(video));
    return () => {
      document.removeEventListener("click", open);
      observer.disconnect();
      cleanups.forEach(cleanup => cleanup());
    };
  }, []);

  useEffect(() => {
    if (!story || !dialogRef.current) return;
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.querySelector("video")?.pause();
      dialog.close();
      document.body.style.overflow = overflow;
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [story]);

  return <>
    <style>{storyPlayerCss}</style>
    <dialog className="speciality-story-dialog" ref={dialogRef} aria-labelledby="speciality-story-title" onClose={() => setStory(null)} onClick={event => { if (event.target === event.currentTarget) setStory(null); }}>
      {story && <div className="speciality-story-content">
        <div className="speciality-story-heading"><h2 id="speciality-story-title">{story.title}</h2><button type="button" aria-label="Close video" onClick={() => setStory(null)} autoFocus><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
        <div className="speciality-story-player">
          {story.youtubeId ? <iframe key={story.youtubeId} src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(story.youtubeId)}?autoplay=1&rel=0`} title={story.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            : story.source ? <video key={story.source} src={story.source} poster={story.poster || undefined} controls autoPlay playsInline aria-label={story.title} />
              : <p>Video coming soon.</p>}
        </div>
      </div>}
    </dialog>
  </>;
}

const storyPlayerCss = `
.speciality-story-card.video{width:100%;padding:0;border:0;background:#071b2c;text-align:left;cursor:pointer}
.speciality-story-card.video:focus-visible{outline:3px solid #1267bd;outline-offset:4px}
.speciality-story-card.video img,.speciality-story-card.video video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.speciality-story-card.video video{opacity:0;pointer-events:none}
.speciality-story-card.video video.has-story-frame{opacity:1}
.speciality-story-card .cap small{display:block;margin-top:4px;font-size:12px;line-height:1.5;font-weight:400;color:#c4d9e7}
#patients .view{display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap}
@media(max-width:575.98px){#patients>.wrap>.d-flex{flex-wrap:wrap;align-items:flex-start!important}#patients .view{font-size:13px}}
.speciality-story-dialog{position:fixed;inset:0;margin:auto;width:min(960px,calc(100% - 32px));max-width:none;max-height:calc(100dvh - 32px);padding:0;border:0;border-radius:18px;background:#071b2c;color:#fff;box-shadow:0 24px 80px #0006;overflow:auto}
.speciality-story-dialog::backdrop{background:rgba(3,18,35,.8);backdrop-filter:blur(4px)}
.speciality-story-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 20px;background:#073d78}
.speciality-story-heading h2{font-size:18px;line-height:1.6;font-weight:700;margin:0;color:#fff}
.speciality-story-heading button{display:grid;place-items:center;flex:none;width:40px;height:40px;border:1px solid #ffffff40;border-radius:50%;background:#ffffff12;color:#fff;cursor:pointer}
.speciality-story-heading button:hover{background:#ffffff28}
.speciality-story-heading button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.speciality-story-player{display:grid;place-items:center;background:#000}
.speciality-story-player video,.speciality-story-player iframe{display:block;width:100%;height:auto;aspect-ratio:16/9;max-height:calc(100dvh - 130px);object-fit:contain;border:0}
.speciality-story-player p{padding:32px;color:#fff}
@media(max-width:575.98px){.speciality-story-dialog{width:calc(100% - 20px);border-radius:12px}.speciality-story-heading{padding:12px}.speciality-story-heading h2{font-size:16px}}
`;
