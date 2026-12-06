import type { PatientStory } from "@/lib/speciality-page";

const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function patientStoryCard(story: PatientStory, departmentName: string, columnClass = "col") {
  const videoUrl = story.video_url || story.video || story.url || story.youtube_url || "";
  const suppliedId = story.youtube_id || (story.video_source === "youtube" ? story.video_id : "") || "";
  const youtubeId = /^[\w-]{11}$/.test(suppliedId) ? suppliedId : (story.youtube_url || videoUrl).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/))([\w-]{11})/)?.[1] || "";
  const thumbnail = story.thumbnail_url || story.poster_url || story.image_url || story.thumbnail || (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : "");
  const poster = `<img src="${esc(thumbnail || "/images/blog-placeholder.svg")}" alt="${esc(story.title)}" loading="lazy">${!thumbnail && videoUrl && !youtubeId ? `<video data-story-preview data-video-src="${esc(videoUrl)}" preload="metadata" muted playsinline tabindex="-1" aria-hidden="true"></video>` : ""}`;
  return `<div class="${esc(columnClass)}"><div class="video speciality-story-card" data-inline-story data-video-src="${esc(videoUrl)}" data-youtube-id="${esc(youtubeId)}" data-video-title="${esc(story.title)}" data-video-poster="${esc(thumbnail)}"><button class="story-play-trigger" type="button" data-story-play aria-label="Play ${esc(story.title)}"${!videoUrl && !youtubeId ? " disabled" : ""}>${poster}<span class="play"><i class="bi bi-play-fill"></i></span></button><span class="cap">${esc(story.title)}<small>${esc(departmentName)}, Gaya</small></span></div></div>`;
}
