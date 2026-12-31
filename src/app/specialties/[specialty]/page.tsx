import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { SPECIALTY_PAGES, getSpecialtyPage } from "@/lib/specialties";

export function generateStaticParams() {
  return SPECIALTY_PAGES.map((page) => ({ specialty: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ specialty: string }>;
}): Promise<Metadata> {
  const { specialty } = await params;
  const page = getSpecialtyPage(specialty);
  if (!page) return { title: "Specialty not found" };
  return {
    title: `${page.title} — Book an Appointment Online`,
    description: `Find a ${page.title.toLowerCase()} on MedNoviAI, compare profiles and fees, and book an appointment online. AI symptom guidance available before you book.`,
    alternates: { canonical: `/specialties/${page.slug}` },
  };
}

export default async function SpecialtyPage({
  params,
}: {
  params: Promise<{ specialty: string }>;
}) {
  const { specialty } = await params;
  const page = getSpecialtyPage(specialty);
  if (!page) notFound();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-surface-page">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
        <p className="text-sm font-semibold text-brand-primary">
          {page.specialtyName}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-brand-ink">
          Book a {page.title} Appointment
        </h1>
        <p className="mt-4 leading-7 text-slate-600">{page.intro}</p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/doctors?specialty=${encodeURIComponent(page.specialtyName)}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
          >
            Find a {page.title} <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/chat"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-brand-primary bg-white px-5 text-sm font-semibold text-brand-primary"
          >
            <MessageCircle className="size-4" /> Ask the AI assistant first
          </Link>
        </div>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-brand-ink">
            Common reasons to visit
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {page.conditions.map((condition) => (
              <li
                key={condition}
                className="flex items-start gap-2 rounded-xl border border-border-subtle bg-white p-4 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" />
                {condition}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-brand-ink">
            Frequently asked questions
          </h2>
          <div className="mt-4 space-y-4">
            {page.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-border-subtle bg-white p-5"
              >
                <h3 className="font-semibold text-brand-ink">{faq.question}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-bold text-brand-ink">
            Other specialties
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {SPECIALTY_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <Link
                key={p.slug}
                href={`/specialties/${p.slug}`}
                className="rounded-full border border-border-subtle bg-white px-4 py-2 text-sm font-medium text-brand-primary hover:bg-surface-soft"
              >
                {p.title}
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
