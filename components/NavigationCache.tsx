"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import { getBrowserApi } from "@/lib/browser-api-cache";

// Shared across page mounts, and discarded with the document on reload.
const prefetched = new Set<string>();
const publicPage = /^\/(?:$|about$|contact$|news-media$|international-patients$|angiography$|orthopedic-doctor-in-gaya-bihar$|patient-stories$|(?:specialities|facilities|doctors|blog)(?:\/[a-z0-9-]+)?$)/i;

export function NavigationCache() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queue = new Set<string>();
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const limitedConnection = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || "");

    const destination = (href: string) => {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || url.search || !publicPage.test(url.pathname)) return null;
      return url.pathname;
    };

    const prefetch = (path: string) => {
      queue.delete(path);
      if (prefetched.has(path) || path === location.pathname) return;
      prefetched.add(path);
      // In the installed Next.js version the default is AUTO (dynamic page
      // content is skipped). FULL also warms the server-rendered API content.
      router.prefetch(path, { kind: PrefetchKind.FULL, onInvalidate: () => prefetched.delete(path) });
    };

    const drain = () => {
      timer = undefined;
      if (!active || document.visibilityState === "hidden") return;
      const path = queue.values().next().value;
      if (path) prefetch(path);
      if (queue.size) timer = setTimeout(drain, 750);
    };

    const enqueue = (href: string) => {
      const path = destination(href);
      if (!path || prefetched.has(path) || path === location.pathname) return;
      queue.add(path);
      if (!timer && document.readyState === "complete" && document.visibilityState !== "hidden") {
        timer = setTimeout(drain, 750);
      }
    };

    const collect = () => {
      if (limitedConnection) return;
      document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((anchor) => {
        if (!anchor.hasAttribute("download") && (!anchor.target || anchor.target === "_self")) enqueue(anchor.href);
      });
    };

    const intent = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const path = destination(anchor.href);
      if (path) prefetch(path);
    };

    const resume = () => {
      collect();
      if (!timer && queue.size && document.visibilityState !== "hidden") timer = setTimeout(drain, 750);
    };
    // Includes links rendered later by API page scripts and the mobile drawer.
    const observer = new MutationObserver((records) => {
      if (records.some((record) => record.addedNodes.length > 0)) collect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("pointerover", intent, { passive: true });
    document.addEventListener("focusin", intent);
    document.addEventListener("touchstart", intent, { passive: true });
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("load", resume);
    collect();

    // Header entries are not mounted until the menu opens. Warm those public
    // destinations gradually too, reusing the very same API calls as the header.
    if (!limitedConnection) {
      for (const resource of ["specialities", "facilities"]) {
        getBrowserApi(resource).then((payload) => {
          if (!active || !Array.isArray(payload?.data)) return;
          payload.data.forEach((entry: { slug?: string; is_active?: boolean }) => {
            if (entry.slug && entry.is_active !== false) enqueue(`/${resource}/${encodeURIComponent(entry.slug)}`);
          });
        }).catch(() => { /* The header handles unavailable menu data. */ });
      }
    }

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("pointerover", intent);
      document.removeEventListener("focusin", intent);
      document.removeEventListener("touchstart", intent);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("load", resume);
    };
  }, [router]);

  return null;
}
