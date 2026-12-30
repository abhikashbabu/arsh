import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { localizeText, type Language } from "@/lib/language";

export function localizeReactTree(node: ReactNode, language: Language): ReactNode {
  if (typeof node === "string") return localizeText(node, language);
  if (Array.isArray(node)) return Children.map(node, child => localizeReactTree(child, language));
  if (!isValidElement<Record<string, any>>(node)) return node;
  const props = node.props;
  if (["script", "style"].includes(String(node.type))) return node;
  const changes: Record<string, any> = {};
  if (node.type === "option" && props.value == null && typeof props.children === "string") changes.value = props.children;
  for (const key of ["placeholder", "aria-label", "title"]) if (typeof props[key] === "string") changes[key] = localizeText(props[key], language);
  if (props.children != null) changes.children = localizeReactTree(props.children, language);
  return cloneElement(node, changes);
}
