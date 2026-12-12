import { ru, type Dictionary } from "./ru";

export type Locale = "ru";

const dictionaries: Record<Locale, Dictionary> = {
  ru,
};

export const defaultLocale: Locale = "ru";

export function getDictionary(_locale: Locale = defaultLocale): Dictionary {
  return dictionaries[_locale];
}

export const t = getDictionary();
