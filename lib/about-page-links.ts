type SpecialityLink = { id: string | number; slug: string };

// The imported About template uses these original department names in its URLs.
// IDs stay stable when the CMS changes a department's slug.
const departmentIds: Record<string, number> = {
  cardiology: 1,
  neurology: 4,
  orthopaedics: 3,
  psychiatry: 23,
  "critical-care": 16,
  "eye-ent-care": 20,
  "emergency-trauma": 19,
  "general-surgery": 5,
  "plastic-cosmetic-surgery": 22,
  "obstetrics-gynecology": 2,
  "radiology-centre": 7,
  "pediatric-centre": 6,
  "pathology-centre": 21,
};

export function updateAboutSpecialityLinks(body: string, specialities: SpecialityLink[]) {
  const byId = new Map(specialities.map(item => [String(item.id), item.slug]));
  const slugs = new Set(specialities.map(item => item.slug));
  return body
    .replace(/href="\/#specialities"/g, 'href="/specialities"')
    .replace(/href="\/specialities\/([^"?#]+)"/g, (_, original: string) => {
      const slug = byId.get(String(departmentIds[original])) || (slugs.has(original) ? original : "");
      return `href="/specialities${slug ? `/${encodeURIComponent(slug)}` : ""}"`;
    });
}
