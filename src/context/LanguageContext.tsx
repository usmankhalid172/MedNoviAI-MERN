"use client";

/**
 * Scoped EN/Urdu toggle (Phase 3). Translates the Navbar and the home
 * hero/section headings/CTAs. The rest of the app stays English for now;
 * full i18n (dashboards, booking, chat UI strings, Nastaliq font) is
 * documented remaining scope in README.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Language = "en" | "ur";

const STORAGE_KEY = "mednovi-language";

export const STRINGS = {
  en: {
    findDoctor: "Find a Doctor",
    aiAssistant: "AI Assistant",
    howItWorks: "How it works",
    faq: "FAQ",
    contact: "Contact",
    login: "Login",
    signUp: "Sign Up",
    logout: "Logout",
    admin: "Admin",
    heroBadge: "AI-powered healthcare",
    heroTitleA: "Your AI-Powered Health Assistant —",
    heroTitleB: "Book Doctors Instantly",
    heroSub:
      "Describe your symptoms, get doctor recommendations, and book appointments in minutes.",
    bookAppointment: "Book an Appointment",
    chatWithAi: "Chat with AI",
    securePrivate: "Secure and private",
    available247: "Available 24/7",
    howTitle: "How Does It Work",
    howSub: "Three simple steps to better care",
    featuresTitle: "Features of Platform",
    featuresSub: "Everything you need for a clearer care journey",
    featuredTitle: "Featured Doctors",
    featuredSub: "Meet trusted doctors ready to help",
    ctaTitle: "Ready to get started? Free to start — no card required.",
    registerFree: "Register for Free",
  },
  ur: {
    findDoctor: "ڈاکٹر تلاش کریں",
    aiAssistant: "AI اسسٹنٹ",
    howItWorks: "یہ کیسے کام کرتا ہے",
    faq: "عمومی سوالات",
    contact: "رابطہ",
    login: "لاگ ان",
    signUp: "سائن اپ",
    logout: "لاگ آؤٹ",
    admin: "ایڈمن",
    heroBadge: "AI سے چلنے والی صحت کی سہولت",
    heroTitleA: "آپ کا AI صحت اسسٹنٹ —",
    heroTitleB: "فوری ڈاکٹر بک کریں",
    heroSub:
      "اپنی علامات بتائیں، ڈاکٹر کی تجویز حاصل کریں، اور منٹوں میں اپائنٹمنٹ بک کریں۔",
    bookAppointment: "اپائنٹمنٹ بک کریں",
    chatWithAi: "AI سے بات کریں",
    securePrivate: "محفوظ اور نجی",
    available247: "24/7 دستیاب",
    howTitle: "یہ کیسے کام کرتا ہے",
    howSub: "بہتر علاج کے تین آسان مراحل",
    featuresTitle: "پلیٹ فارم کی خصوصیات",
    featuresSub: "واضح علاج کے سفر کے لیے سب کچھ",
    featuredTitle: "نمایاں ڈاکٹرز",
    featuredSub: "قابلِ اعتماد ڈاکٹرز سے ملیں",
    ctaTitle: "شروع کرنے کے لیے تیار ہیں؟ مفت آغاز — کارڈ درکار نہیں۔",
    registerFree: "مفت رجسٹر کریں",
  },
} as const;

export type StringKey = keyof (typeof STRINGS)["en"];

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: StringKey) => string;
  dir: "ltr" | "rtl";
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: (key) => STRINGS.en[key],
  dir: "ltr",
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "ur" || saved === "en") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted preference
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const t = useCallback(
    (key: StringKey) => STRINGS[language][key] ?? STRINGS.en[key],
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, dir: language === "ur" ? "rtl" : "ltr" }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  return useContext(LanguageContext);
}
