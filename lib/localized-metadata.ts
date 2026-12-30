import type { Metadata } from "next";
import { getRequestLanguage } from "@/lib/request-language";
import { localizeText } from "@/lib/language";

/** Local UI SEO for static pages. API detail SEO is already localized by CI4. */
export async function localizedMetadata(metadata:Metadata):Promise<Metadata> {
  const language = await getRequestLanguage();
  return {...metadata,
    title:typeof metadata.title === "string" ? localizeText(metadata.title,language) : metadata.title,
    description:typeof metadata.description === "string" ? localizeText(metadata.description,language) : metadata.description,
  };
}
