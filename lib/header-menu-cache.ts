import type { Language } from "@/lib/language";
import type { FacilityMenuIconFields } from "@/lib/header-menu-icon";
import { orderSpecialities } from "@/public/page-scripts/display-order.js";

export type HeaderMenuEntry = FacilityMenuIconFields & { id: string | number; name?: string; title?: string; slug: string };
export type HeaderMenuKind = "specialities" | "facilities";
export type HeaderMenuData = Record<HeaderMenuKind, HeaderMenuEntry[] | null>;
export type HeaderMenuSnapshot = { items: HeaderMenuEntry[]; savedAt: number };
export const HEADER_MENU_CACHE_TTL = 5 * 60 * 1000;
const cacheKey = (kind: HeaderMenuKind, language: Language) => `arsh:header-menu:v2:${language}:${kind}`;

// Only menu fields cross the server/client boundary and enter browser storage.
export function headerMenuEntries(data: unknown[], kind: HeaderMenuKind): HeaderMenuEntry[] {
  const iconFields = (source: Record<string, any>) => Object.fromEntries(
    ["header_icon", "header_icon_class", "header_icon_url", "icon", "icon_class", "icon_url", "image_url"]
      .filter(key => typeof source[key] === "string")
      .map(key => [key, source[key]]),
  );
  const items = data.filter((item: any) => item && (typeof item.id === "string" || typeof item.id === "number") && typeof item.slug === "string" && item.slug.trim()
    && ![false, 0, "0"].includes(item.is_active)).map((item: any): HeaderMenuEntry => ({
      id: item.id, slug: item.slug.trim(),
      ...(typeof item.name === "string" ? { name: item.name } : {}),
      ...(typeof item.title === "string" ? { title: item.title } : {}),
      ...iconFields(item),
      ...(Array.isArray(item.banner_points) ? { banner_points: item.banner_points.filter((point: any) => point && typeof point === "object").map(iconFields) } : {}),
    }));
  return kind === "specialities" ? orderSpecialities(items) : items;
}

export function readHeaderMenuCache(storage: Pick<Storage, "getItem">, kind: HeaderMenuKind, language: Language = "en"): HeaderMenuSnapshot | null {
  try {
    const value = JSON.parse(storage.getItem(cacheKey(kind, language)) || "null");
    if (value?.version !== 1 || !Array.isArray(value.items) || !Number.isFinite(value.savedAt) || value.savedAt <= 0 || value.savedAt > Date.now() + 60_000) return null;
    return { items: headerMenuEntries(value.items, kind), savedAt: value.savedAt };
  } catch {
    return null;
  }
}

export function storeHeaderMenuCache(storage: Pick<Storage, "setItem">, kind: HeaderMenuKind, snapshot: HeaderMenuSnapshot, language: Language = "en") {
  try { storage.setItem(cacheKey(kind, language), JSON.stringify({ version: 1, ...snapshot })); } catch {
    // A blocked/full browser cache must never prevent navigation.
  }
}
