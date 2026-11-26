"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { LoadingScreen } from "@/components/shop/loading-screen";
import { shopCurrency } from "@/lib/shop/model";
import { translate, type Language } from "./messages";
import { formatMoney } from "./format";

const storageKey = "fieldwork.language";
const listeners = new Set<() => void>();
let memoryLanguage: Language | undefined;

function getLanguage(): Language {
  if (memoryLanguage) return memoryLanguage;
  if (typeof window === "undefined") return "en";
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === "en" || stored === "mk") return stored;
  } catch {
    /* The in-memory preference still works when storage is blocked. */
  }
  return navigator.language.toLowerCase().startsWith("mk") ? "mk" : "en";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function storageChanged(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      memoryLanguage = undefined;
      listener();
    }
  }
  window.addEventListener("storage", storageChanged);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", storageChanged);
  };
}

function setLanguage(language: Language) {
  memoryLanguage = language;
  let persisted = true;
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    /* Keep the selection for this session. */
    persisted = false;
  }
  listeners.forEach((listener) => listener());
  return persisted;
}

type Translator = (
  message: string,
  values?: Record<string, string | number>,
) => string;
interface I18n {
  language: Language;
  locale: string;
  setLanguage: (language: Language) => Promise<void>;
  t: Translator;
  money: (amount: number, currency?: string) => string;
  number: (amount: number) => string;
  option: (values: (string | undefined | null)[]) => string;
}
const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [switching, setSwitching] = useState(false);
  const switchingRef = useRef(false);
  const language = useSyncExternalStore(
    subscribe,
    getLanguage,
    () => "en" as const,
  );
  const locale = language === "mk" ? "mk-MK" : "en-GB";
  const changeLanguage = useCallback(async (nextLanguage: Language) => {
    if (switchingRef.current || nextLanguage === getLanguage()) return;
    switchingRef.current = true;
    // Paint the opaque cover before changing text or font metrics underneath it.
    flushSync(() => setSwitching(true));
    const nextPaint = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    const minimumDisplay = new Promise((resolve) => setTimeout(resolve, 450));
    try {
      await nextPaint();
      const persisted = setLanguage(nextLanguage);
      await nextPaint();
      await Promise.all([
        minimumDisplay,
        Promise.race([
          document.fonts.ready.catch(() => undefined),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]),
      ]);
      await nextPaint();
      if (!persisted) {
        switchingRef.current = false;
        flushSync(() => setSwitching(false));
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        return;
      }
      // Avoid restoring the old scroll position or jumping back to a URL anchor.
      window.history.scrollRestoration = "manual";
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      window.location.reload();
    } catch (error) {
      switchingRef.current = false;
      flushSync(() => setSwitching(false));
      throw error;
    }
  }, []);
  const t = useCallback<Translator>(
    (message, values) => translate(language, message, values),
    [language],
  );
  const money = useCallback(
    (amount: number, currency = shopCurrency) =>
      formatMoney(language, amount, currency),
    [language],
  );
  const number = useCallback(
    (amount: number) => new Intl.NumberFormat(locale).format(amount),
    [locale],
  );
  const option = useCallback(
    (values: (string | undefined | null)[]) =>
      values
        .filter(Boolean)
        .map((value) => {
          const translated = translate(language, value!);
          return language === "mk"
            ? translated.replace(/\bcm\b/g, "см")
            : translated;
        })
        .join(" / "),
    [language],
  );
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(
    () => ({
      language,
      locale,
      setLanguage: changeLanguage,
      t,
      money,
      number,
      option,
    }),
    [language, locale, changeLanguage, t, money, number, option],
  );
  return (
    <I18nContext.Provider value={value}>
      <div inert={switching} aria-busy={switching}>
        {children}
      </div>
      {switching && <LoadingScreen label={t("Changing language…")} />}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("LanguageProvider is required.");
  return context;
}
