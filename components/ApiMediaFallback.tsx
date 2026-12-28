"use client";

import { useEffect } from "react";
import media from "@/content/api-snapshot/media.json";

export function ApiMediaFallback() {
  useEffect(() => {
    const recover = (event: Event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;
      let url = image.currentSrc || image.src;
      try { const parsed = new URL(url, location.origin); if (parsed.pathname === "/_next/image") url = parsed.searchParams.get("url") || url; } catch { return; }
      const backup = (media as Record<string, string>)[url];
      if (!backup || image.dataset.apiMediaBackup === backup) return;
      image.dataset.apiMediaBackup = backup;
      image.removeAttribute("srcset"); image.src = backup;
    };
    document.addEventListener("error", recover, true);
    document.querySelectorAll("img").forEach(image => { if (image.complete && !image.naturalWidth && image.getAttribute("src")) recover({ target: image } as unknown as Event); });
    return () => document.removeEventListener("error", recover, true);
  }, []);
  return null;
}
