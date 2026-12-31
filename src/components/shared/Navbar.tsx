"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Stethoscope } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage, type StringKey } from "@/context/LanguageContext";
import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const navLinks: { key: StringKey; href: string }[] = [
  { key: "findDoctor", href: "/doctors" },
  { key: "aiAssistant", href: "/chat" },
  { key: "howItWorks", href: "/#how-it-works" },
  { key: "faq", href: "/#faq" },
  { key: "contact", href: "/#contact" },
];

export const Navbar: React.FC = () => {
  const { isLoggedIn, logout, user } = useAuth();
  const { language, setLanguage, t, dir } = useLanguage();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);

  // Admin role lives in profiles (never user_metadata); check defensively.
  useEffect(() => {
    let cancelled = false;
    async function checkAdmin() {
      if (!user?.id || !isSupabaseConfigured || !supabase) {
        setIsAdmin(false);
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setIsAdmin(!error && (data as { role?: string } | null)?.role === "admin");
      }
    }
    void checkAdmin();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const languageToggle = (
    <button
      type="button"
      onClick={() => setLanguage(language === "en" ? "ur" : "en")}
      aria-label={language === "en" ? "Switch to Urdu" : "Switch to English"}
      className="inline-flex h-10 items-center justify-center rounded-xl border border-white/30 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
    >
      {language === "en" ? "اردو" : "EN"}
    </button>
  );

  const links = isAdmin
    ? [...navLinks, { key: "admin" as StringKey, href: "/admin" }]
    : navLinks;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const authActions = isLoggedIn ? (
    <button type="button" onClick={handleLogout} className="inline-flex h-10 items-center justify-center gap-2
       rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20">
      <LogOut className="size-4" /> 
      {t("logout")}
    </button>
  ) : (
    <>
      <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl border border-white/30
       px-4 text-sm font-medium text-white transition-colors hover:bg-white/10"> {t("login")} </Link>
      <Link href="/signup" className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-500
      px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700"> {t("signUp")} </Link>
    </>
  );

  return (
    <header dir={dir} className="sticky top-0 z-50 w-full border-b border-navy-600 bg-navy-900/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold text-white">
          <Stethoscope className="size-5 text-blue-300" /> MedNoviAI
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {links.map((link) => (
            <Link key={link.key} href={link.href} className="rounded-md px-4 py-2 text-sm font-medium
             text-white transition-colors hover:text-white">
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">{languageToggle}{authActions}</div>

        <div className="md:hidden">
          <Sheet>
            <SheetTrigger className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20" aria-label="Open navigation menu">
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-70 bg-navy-900 text-white sm:w-87.5">
              <SheetHeader className="px-6 pt-4 text-left">
                <SheetTitle className="text-xl font-bold text-white">MedNoviAI</SheetTitle>
              </SheetHeader>
              <nav className="mt-8 flex flex-col gap-2 px-6">
                {links.map((link) => (
                  <Link key={link.key} href={link.href} className="rounded-md px-3 py-2 text-base font-medium text-white transition-colors hover:bg-white/10 hover:text-white">
                    {t(link.key)}
                  </Link>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-2 px-6">{languageToggle}{authActions}</div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Navbar;