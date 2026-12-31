import type { Metadata } from "next";
import Footer from "@/components/shared/Footer";
import Navbar from "@/components/shared/Navbar";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How MedNoviAI collects, uses and protects your personal and health information.",
};

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "Information we collect",
    body: [
      "Account information you provide when you register, such as your name, email address, phone number and, for doctors, professional details like specialty and clinic information.",
      "Health-related information you share while using the platform, such as symptoms described to the AI assistant, intake details and appointment history.",
      "Basic technical information needed to operate the service, such as device and browser type and pages visited.",
    ],
  },
  {
    heading: "How we use your information",
    body: [
      "To provide the service: matching you with doctors, booking and managing appointments, and showing your intake summary to the doctor you book with.",
      "To communicate with you about your appointments and account.",
      "To improve the platform, fix problems and keep the service secure.",
    ],
  },
  {
    heading: "What we do not do",
    body: [
      "We do not sell your personal or health information.",
      "We do not share your health information with third parties for advertising.",
      "The AI assistant provides general guidance only; it is not a medical diagnosis and does not replace a qualified doctor.",
    ],
  },
  {
    heading: "Sharing with doctors",
    body: [
      "When you book an appointment, the doctor you selected can see the information needed for your visit, such as your name, contact details and the intake summary you provided.",
      "Doctors listed on MedNoviAI are independent practitioners. Information you share directly with a doctor during a consultation is handled by that doctor.",
    ],
  },
  {
    heading: "Data security and retention",
    body: [
      "Your data is stored with access controls so that only authorised users can see it. No system is perfectly secure, so please use a strong, unique password for your account.",
      "We keep your information for as long as your account is active or as needed to provide the service and meet legal obligations.",
    ],
  },
  {
    heading: "Your choices",
    body: [
      "You can update your profile information from your account settings.",
      "You can ask us to correct or delete your personal information by contacting support@mednoviai.com. Some records may need to be retained where the law requires it.",
    ],
  },
  {
    heading: "Children",
    body: [
      "MedNoviAI is intended for adults. If you book care for a child, you must be their parent or legal guardian.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "We may update this policy as the service evolves. Material changes will be posted on this page with a new effective date.",
    ],
  },
  {
    heading: "Contact",
    body: ["Questions about privacy: support@mednoviai.com"],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:px-10">
        <h1 className="text-3xl font-bold tracking-tight text-brand-ink">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-[#60758b]">
          Effective date: 31 December 2026
        </p>
        <p className="mt-6 text-sm leading-6 text-text-secondary">
          MedNoviAI helps you describe symptoms, find doctors and book
          appointments. Because this involves health information, we treat
          your data with particular care. This policy explains what we
          collect, why, and the choices you have.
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
