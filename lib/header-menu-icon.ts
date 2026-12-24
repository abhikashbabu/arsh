export type HeaderIconFields = {
  header_icon?: string | null;
  header_icon_class?: string | null;
  header_icon_url?: string | null;
};

type IconFields = { icon_url?: string | null; image_url?: string | null; icon_class?: string | null; icon?: string | null };
export type FacilityMenuIconFields = HeaderIconFields & IconFields & { banner_points?: IconFields[] | null };

function configuredIcon(urlValue?: string | null, classValue?: string | null, selectedValue?: string | null) {
  const url = urlValue?.trim() || "";
  if (url) return { url, className: "" };
  const selected = [classValue, selectedValue].find(value => value?.trim());
  const name = selected?.trim().replace(/^bi\s+/, "");
  if (!name || !/^(?:bi-)?[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(name)) return null;
  return { url: "", className: `bi ${name.startsWith("bi-") ? name : `bi-${name}`}` };
}

export function getHeaderMenuIcon(entry: HeaderIconFields) {
  return configuredIcon(entry.header_icon_url, entry.header_icon_class, entry.header_icon) || { url: "", className: "bi bi-heart-pulse" };
}

export function getFacilityMenuIcon(entry: FacilityMenuIconFields) {
  const header = configuredIcon(entry.header_icon_url, entry.header_icon_class, entry.header_icon);
  if (header) return header;
  const icon = configuredIcon(entry.icon_url, entry.icon_class, entry.icon);
  if (icon) return icon;
  for (const point of entry.banner_points || []) {
    const uploaded = configuredIcon(point.icon_url?.trim() || point.image_url, point.icon_class, point.icon);
    if (uploaded) return uploaded;
  }
  return { url: "", className: "bi bi-hospital" };
}
