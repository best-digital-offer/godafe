import { useSyncExternalStore } from "react";
import { en, type Dictionary } from "./en";
import { es } from "./es";
import { fr } from "./fr";

/** To add a language: create its dictionary, typed as Dictionary, and list it here. */
export const LOCALES = {
  en: { name: "English", dict: en },
  es: { name: "Español", dict: es },
  fr: { name: "Français", dict: fr },
} satisfies Record<string, { name: string; dict: Dictionary }>;

export type Locale = keyof typeof LOCALES;
const KEY = "godafe-locale";
const isLocale = (v: string | null): v is Locale => !!v && Object.keys(LOCALES).includes(v);

function initialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (isLocale(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* storage can be blocked */
  }
  return "en";
}

let locale = initialLocale();
const listeners = new Set<() => void>();

function applyToDocument() {
  if (typeof window === "undefined") return;
  if (location.pathname.replace(/\/+$/, "") !== "") return;
  const { meta } = LOCALES[locale].dict;
  document.documentElement.lang = locale;
  document.title = meta.title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description);
}
applyToDocument();

export function setLocale(next: Locale) {
  locale = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* the choice still applies to this visit */
  }
  applyToDocument();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useLocale = () => useSyncExternalStore(subscribe, () => locale, () => "en" as Locale);
export const useT = (): Dictionary => LOCALES[useLocale()].dict;

/** Speeds keep useful precision when slow and drop it when fast. */
export function formatNumber(value: number, loc: Locale) {
  const digits = value < 10 ? 2 : value < 100 ? 1 : 0;
  return new Intl.NumberFormat(loc, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

