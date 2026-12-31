import type { Metadata } from "next";
import Footer from "@/components/shared/Footer";
import Navbar from "@/components/shared/Navbar";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that apply when you use MedNoviAI to find doctors and book appointments.",
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "The service",
    body: [
      "MedNoviAI is a platform that helps patients find doctors, describe symptoms to an AI assistant for general guidance, and book appointments. MedNoviAI itself does not provide medical care, diagnosis or treatment.",
      "Doctors listed on the platform are independent practitioners responsible for the care they provide.",
    ],
  },
  {
    heading: "AI assistant — important limits",
    body: [
      "The AI assistant gives general health information and triage guidance only. It is not a certified medical diagnosis and must not replace advice from a qualified doctor.",
      "In an emergency, call Rescue 1122 or go to your nearest hospital immediately. Do not wait for an AI response.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You must provide accurate information when registering and keep your login credentials secure. You are responsible for activity under your account.",
      "Doctor accounts must use accurate professional details, including specialty and registration information where asked. We may remove listings that contain false information.",
    ],
  },
  {
    heading: "Appointments",
    body: [
      "Booking an appointment through MedNoviAI reserves a time with the selected doctor, subject to the doctor's availability. Consultation fees, where shown, are set by the doctor or clinic.",
      "Please arrive on time. If you cannot attend, cancel or reschedule as early as possible so another patient can use the slot.",
      "Doctors may reschedule or cancel appointments when necessary; we will try to notify you through the platform.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      "Do not misuse the platform: no false bookings, no impersonation, no attempts to access other users' data, and no content that is unlawful or harmful.",
      "We may suspend or close accounts that break these terms.",
    ],
  },
  {
    heading: "Availability and liability",
    body: [
      "We work to keep MedNoviAI available and accurate, but the service is provided \"as is\" and may occasionally be unavailable or contain errors, including in doctor listings and AI responses.",
      "To the extent permitted by law, MedNoviAI is not liable for the medical care provided by doctors, or for losses arising from reliance on AI guidance instead of professional medical advice.",
    ],
  },
  {
    heading: "Privacy",
    body: [
      "Our Privacy Policy explains how we handle your personal and health information and forms part of these terms.",
    ],
  },
  {
    heading: "Changes to these terms",
    body: [
      "We may update these terms as the service evolves. Continued use of MedNoviAI after changes are posted means you accept the updated terms.",
    ],
  },
  {
    heading: "Contact",
    body: ["Questions about these terms: support@mednoviai.com"],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:px-10">
        <h1 className="text-3xl font-bold tracking-tight text-brand-ink">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-[#60758b]">
          Effective date: 31 December 2026
        </p>
        <p className="mt-6 text-sm leading-6 text-text-secondary">
          By using MedNoviAI you agree to these terms. Please read them
          carefully, especially the limits of the AI assistant.
        </p>
        {sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-bold text-brand-ink">
              {section.heading}
            </h2>
            {section.body.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-2 text-sm leading-6 text-text-secondary"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
