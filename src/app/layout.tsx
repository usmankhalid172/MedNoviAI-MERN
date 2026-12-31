import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "MedNoviAI — AI-Powered Healthcare & Doctor Booking",
    template: "%s | MedNoviAI",
  },
  description:
    "Describe your symptoms, get AI-guided next steps, find trusted doctors and book appointments online with MedNoviAI.",
  applicationName: "MedNoviAI",
  keywords: [
    "MedNoviAI",
    "online doctor booking",
    "AI health assistant",
    "book doctor appointment",
    "Pakistan healthcare",
  ],
  openGraph: {
    type: "website",
    siteName: "MedNoviAI",
    title: "MedNoviAI — AI-Powered Healthcare & Doctor Booking",
    description:
      "AI-guided symptom help, trusted doctor profiles and instant appointment booking.",
  },
  twitter: {
    card: "summary",
    title: "MedNoviAI — AI-Powered Healthcare & Doctor Booking",
    description:
      "AI-guided symptom help, trusted doctor profiles and instant appointment booking.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider>
        <AuthProvider>
          {children}
          <Toaster position="top-right" />
        </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}