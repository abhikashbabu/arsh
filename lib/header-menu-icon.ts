export type HeaderIconFields = {
  header_icon?: string | null;
  header_icon_class?: string | null;
  header_icon_url?: string | null;
};

export function getHeaderMenuIcon(entry: HeaderIconFields) {
  const url = entry.header_icon_url?.trim() || "";
  if (url) return { url, className: "" };
  const selected = [entry.header_icon_class, entry.header_icon].find(value => value?.trim());
  const name = selected?.trim().replace(/^bi\s+/, "") || "bi-heart-pulse";
  return { url: "", className: `bi ${name.startsWith("bi-") ? name : `bi-${name}`}` };
}
