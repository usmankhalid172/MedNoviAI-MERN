"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
    ArrowRight,
    Bot,
    CalendarCheck2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    HeartPulse,
    MessageCircle,
    ShieldCheck,
    Sparkles,
    Star,
    Stethoscope,
    UserRound,
} from "lucide-react";
import Footer from "@/components/shared/Footer";
import FAQSection from "@/components/shared/FAQSection";
import Navbar from "@/components/shared/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const features = [
    { icon: Bot, title: "AI Assistant", image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=90", text: "Describe your symptoms in simple words and receive helpful, personalized guidance about possible next steps before you speak with a doctor." },
    { icon: CalendarDays, title: "Smart Booking", image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=85", text: "Explore available appointment slots, choose a convenient time, and receive instant confirmation without long waiting or complicated forms." },
    { icon: UserRound, title: "Top Doctors", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85", text: "Discover verified specialists with clear profiles, experience details, patient ratings, and reviews to help you choose care with confidence." },
];

const steps = [
    { icon: Bot, title: "Step 1", text: "Tell the AI assistant your symptoms in simple words." },
    { icon: UserRound, title: "Step 2", text: "Get matched with the right specialist for your concern." },
    { icon: CalendarDays, title: "Step 3", text: "Pick a time that suits you and book your appointment." },
];

interface FeaturedDoctor {
    id: string;
    name: string;
    specialty: string;
    rating: number | null;
    image: string | null;
    consultationFee: number | null;
}

type DoctorRow = Record<string, unknown>;

function toFeaturedDoctor(row: DoctorRow): FeaturedDoctor {
    const fee = row.consultation_fee ?? row.fee;
    return {
        id: String(row.id),
        name: typeof row.full_name === "string" && row.full_name ? row.full_name : "Doctor",
        specialty: typeof row.specialty === "string" && row.specialty ? row.specialty : "General",
        rating: typeof row.rating === "number" ? row.rating : null,
        image: typeof row.avatar_url === "string" && row.avatar_url ? row.avatar_url : null,
        consultationFee: typeof fee === "number" && fee > 0 ? fee : null,
    };
}

export default function Home() {
    const router = useRouter();
    const { user } = useAuth();

    const [featuredDoctors, setFeaturedDoctors] = useState<FeaturedDoctor[]>([]);
    const [featuredLoading, setFeaturedLoading] = useState(true);
    const [featuredError, setFeaturedError] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function loadFeaturedDoctors() {
            if (!isSupabaseConfigured || !supabase) {
                if (!cancelled) {
                    setFeaturedError(true);
                    setFeaturedLoading(false);
                }
                return;
            }
            try {
                const { data, error } = await supabase
                    .from("doctors")
                    .select("*")
                    .order("rating", { ascending: false })
                    .limit(12);
                if (error) throw error;
                if (!cancelled) {
                    setFeaturedDoctors(
                        ((data ?? []) as DoctorRow[])
                            .filter(
                                (row) =>
                                    row.verification_status !== "pending" &&
                                    row.verification_status !== "rejected"
                            )
                            .slice(0, 3)
                            .map(toFeaturedDoctor)
                    );
                }
            } catch (error) {
                console.error("Error fetching featured doctors:", error);
                if (!cancelled) setFeaturedError(true);
            } finally {
                if (!cancelled) setFeaturedLoading(false);
            }
        }

        loadFeaturedDoctors();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (user) {
            if (user.role === "doctor") {
                router.replace("/doctor/dashboard");
            } else {
                router.replace("/patient/dashboard");
            }
        }
    }, [user, router]);

    const dashboardHref = user?.role === "doctor" ? "/doctor/dashboard" : "/patient/dashboard";

    return (
        <div className="min-h-screen bg-[#fcfcfb] text-[#171717]">
            <Navbar />
            <main className="landing-page w-full overflow-x-clip pb-8">
                <section className="relative grid overflow-hidden border-x border-b border-[#dedede] bg-surface-soft px-6 pb-14 pt-12 sm:px-10 lg:grid-cols-[1.05fr_.95fr] lg:px-14 lg:pb-20 lg:pt-16">
                    <div className="absolute -left-24 -top-28 size-72 rounded-full bg-[#e3efff]" />
                    <div className="relative z-10 max-w-155 min-w-0">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#cbdcf5] bg-white px-3 py-1 text-xs font-semibold text-brand-primary"><Sparkles className="size-3.5" /> AI-powered healthcare</div>
                        <h1 className="max-w-xl text-4xl font-bold leading-[1.08] tracking-[-0.04em] text-[#111827] sm:text-6xl">Your AI-Powered Health Assistant — <span className="text-brand-primary">Book Doctors Instantly</span></h1>
                        <p className="mt-5 max-w-lg text-base leading-7 text-[#68717c] sm:text-lg">Describe your symptoms, get doctor recommendations, and book appointments in minutes.</p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Link href={user ? dashboardHref : "/signup"} className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary-hover">
                                {user ? `Go to Dashboard (${user.name})` : "Book an Appointment"} <ArrowRight className="size-4" />
                            </Link>
                            <Link href="/chat" className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-brand-primary bg-white px-5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft"> Chat with AI <MessageCircle className="size-4" /></Link>
                        </div>
                        <div className="mt-8 flex flex-wrap gap-5 text-xs font-medium text-[#66717c]"><span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-[#10b981]" /> Secure and private</span><span className="inline-flex items-center gap-1.5"><Clock3 className="size-4 text-[#10b981]" /> Available 24/7</span></div>
                    </div>
                    <HeroVisual />
                </section>

                <section id="how-it-works" className="border-x border-b border-[#cfe0f5] bg-[#f4f9ff] px-6 py-10 sm:px-10 sm:py-12">
                    <SectionHeading title="How Does It Work" subtitle="Three simple steps to better care" />
                    <p className="mt-4 max-w-2xl text-sm leading-6 text-[#60758b] sm:text-base">Getting the right
                     care should feel simple. MedNoviAI listens to your concern, helps you understand the next step,
                     and connects you with a trusted doctor when you are ready.</p>
                     <div className="mt-8 grid gap-4 md:grid-cols-3">
                        {steps.map(({ icon: Icon, title, text }, index) => (
                            <div key={title} className="group relative rounded-2xl border border-[#cfe0f5] bg-transparent p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:border-[#8db8ed] hover:shadow-lg hover:shadow-[#2563eb]/10">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e8f1ff] text-brand-primary transition-colors group-hover:bg-brand-primary group-hover:text-white"><Icon className="size-7" /></div>
                                <h3 className="mt-5 text-base font-bold text-brand-ink">{title}</h3>
                                <p className="mt-2 text-sm leading-6 text-[#66798b]">{text}</p>
                                {index < steps.length - 1 && <span aria-hidden className="absolute -right-5 top-1/2 hidden text-xl text-[#8db8ed] md:block">&rarr;</span>}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="border-x border-b border-[#cfe0f5] bg-white px-6 py-10 sm:px-10 sm:py-12">
                    <SectionHeading title="Features of Platform" subtitle="Everything you need for a clearer care journey" />
                    <p className="mt-4 max-w-2xl text-sm leading-6 text-[#60758b] sm:text-base">From your first question to your confirmed appointment, every part of the platform is designed to save time, reduce uncertainty, and keep your healthcare experience in one trusted place.</p>
                    <div className="mt-8 grid gap-4 md:grid-cols-3">
                        {features.map(({ icon: Icon, title, text, image }) => (
                            <div key={title} className="group overflow-hidden rounded-2xl border border-[#cfe0f5] bg-linear-to-br from-white to-[#f4f9ff] p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-[#8db8ed] hover:shadow-lg hover:shadow-[#2563eb]/10">
                                <div className="relative h-32 overflow-hidden rounded-xl border border-[#cfe0f5] bg-navy-700">
                                    <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: `url('${image}')` }} />
                                    <div className="absolute inset-0 bg-navy-900/35" />
                                    <div className="absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-xl bg-navy-900/80 text-white backdrop-blur-sm"><Icon className="size-5" /></div>
                                </div>
                                <h3 className="mt-5 text-base font-bold text-brand-primary">{title}</h3>
                                <p className="mt-2 text-sm leading-6 text-[#60758b] text-justify">{text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="doctors" className="border-x border-b border-[#cfe0f5] bg-[#f4f9ff] px-6 py-10 sm:px-10 sm:py-12">
                    <SectionHeading title="Featured Doctors" subtitle="Meet trusted doctors ready to help" />
                    <p className="mt-4 max-w-2xl text-sm leading-6 text-[#60758b] sm:text-base">
                        Every doctor on MedNoviAI is selected to help you make a confident choice. Compare specialties, patient
                        ratings, and profiles before booking the care that feels right for you.</p>
                    {featuredLoading ? (
                        <div className="mt-8 grid gap-4 md:grid-cols-3" aria-label="Loading featured doctors">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="rounded-2xl border border-[#cfe0f5] bg-white p-5 shadow-sm animate-pulse">
                                    <div className="flex items-start justify-between">
                                        <div className="h-16 w-16 rounded-2xl bg-[#e8f1ff]" />
                                        <div className="h-6 w-20 rounded-full bg-[#e8f1ff]" />
                                    </div>
                                    <div className="mt-5 h-5 w-2/3 rounded bg-[#e8f1ff]" />
                                    <div className="mt-2 h-4 w-1/3 rounded bg-[#e8f1ff]" />
                                    <div className="mt-3 h-4 w-full rounded bg-[#e8f1ff]" />
                                </div>
                            ))}
                        </div>
                    ) : featuredDoctors.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-dashed border-[#cfe0f5] bg-white p-8 text-center">
                            <p className="text-sm text-[#60758b]">
                                {featuredError
                                    ? "Featured doctors could not be loaded right now. You can still browse the full doctor directory."
                                    : "Featured doctors will appear here once doctor profiles are available."}
                            </p>
                            <Link href="/doctors" className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover">
                                Browse all doctors <ArrowRight className="size-4" />
                            </Link>
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-4 md:grid-cols-3">
                            {featuredDoctors.map((doctor) => (
                                <div key={doctor.id} className="group rounded-2xl border border-[#cfe0f5] bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-[#8db8ed] hover:shadow-lg hover:shadow-[#2563eb]/10">
                                    <div className="flex items-start justify-between">
                                        <div className="flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-[#e8f1ff] text-base font-bold text-brand-primary shadow-inner">
                                            {doctor.image ? (
                                                <Image src={doctor.image} alt={doctor.name} width={64} height={64} unoptimized className="size-full object-cover" />
                                            ) : (
                                                <span>Dr</span>
                                            )}
                                        </div>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f1ff] px-2 py-1 text-[10px] font-semibold text-brand-primary"><CheckCircle2 className="size-3" /> Verified</span>
                                    </div>
                                    <h3 className="mt-5 font-bold text-brand-ink">{doctor.name}</h3>
                                    <p className="mt-1 text-sm text-[#5f7489]">{doctor.specialty}</p>
                                    <div className="mt-3 flex items-center justify-between">
                                        <p className="flex items-center gap-1 text-xs font-semibold text-[#e59b21]">
                                            <Star className="size-3.5 fill-current" /> {doctor.rating ?? "—"} <span className="font-normal text-[#8da0b6]">patient rating</span>
                                        </p>
                                        {doctor.consultationFee !== null && (
                                            <span className="text-xs font-semibold text-brand-ink">PKR {doctor.consultationFee.toLocaleString()}</span>
                                        )}
                                    </div>
                                    <div className="mt-5 flex gap-2">
                                        <Link href={`/doctors/${doctor.id}`} className="flex-1 rounded-lg border border-brand-primary py-2.5 text-center text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft">View profile</Link>
                                        <Link href={`/appointment/book?doctorId=${doctor.id}`} className="flex-1 rounded-lg bg-brand-primary py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover">Book visit</Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="border-x border-b border-[#dedede] bg-white px-6 py-10 sm:px-10 sm:py-12">
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-brand-primary-hover via-brand-primary to-[#4f46e5] px-6 py-10 text-center text-white shadow-xl shadow-[#2563eb]/20 sm:px-10">
                        <div className="absolute -right-16 -top-20 size-52 rounded-full border border-white/20" />
                        <div className="absolute -bottom-24 -left-10 size-56 rounded-full border border-white/15" />
                        <div className="relative">
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-100"><Sparkles className="size-3.5" /> Your care journey starts here</span>
                            <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-bold tracking-[-0.02em] sm:text-3xl">Ready to get started? Free to start — no card required.</h2>
                            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-blue-100">Take the first step toward clearer health decisions. Chat with MedNoviAI, explore trusted doctors, and book your appointment when you are ready.</p>
                            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                                <Link href={user ? dashboardHref : "/signup"} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-brand-primary shadow-sm transition-colors hover:bg-blue-50">
                                    {user ? `Go to Dashboard (${user.name})` : "Register for Free"} <ArrowRight className="size-4" />
                                </Link>
                                {!user && <Link href="/login" className="inline-flex h-11 items-center justify-center rounded-lg border border-white/60 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10">Login</Link>}
                            </div>
                        </div>
                    </div>
                </section>
                <FAQSection />
            </main>
            <Footer />
        </div>
    );
}

function HeroVisual() {
    return (
        <div className="relative mt-12 flex min-h-70 items-center justify-center lg:mt-0 lg:min-h-97.5" aria-hidden>
            <div className="absolute size-64 rounded-full bg-[#dbeafe] sm:size-80" />
            <div className="relative z-10 w-full max-w-sm space-y-3 px-2">
                <div className="rounded-2xl border border-border-subtle bg-white p-4 shadow-lg shadow-[#2563eb]/10">
                    <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-[#e8f1ff]"><Bot className="size-4" /></span>
                        AI triage assistant
                        <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-[#10b981]"><span className="size-1.5 rounded-full bg-[#10b981]" /> Online</span>
                    </div>
                    <p className="mt-3 rounded-xl bg-surface-soft p-3 text-xs leading-5 text-brand-ink">
                        &ldquo;I have had a fever and body pain since yesterday.&rdquo;
                    </p>
                    <p className="mt-2 rounded-xl bg-[#e8f1ff] p-3 text-xs leading-5 text-brand-ink">
                        Thanks for sharing. A general physician can help — here are the next available slots near you.
                    </p>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-white p-4 shadow-lg shadow-[#2563eb]/10">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-brand-primary"><Stethoscope className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-brand-ink">General Physician</p>
                        <p className="text-xs text-[#60758b]">Next available slot today</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#dcfce7] px-2.5 py-1 text-[10px] font-semibold text-[#16a34a]">
                        <CalendarCheck2 className="size-3" /> Bookable
                    </span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-border-subtle bg-white px-4 py-3 text-xs font-medium text-[#60758b] shadow-lg shadow-[#2563eb]/10">
                    <HeartPulse className="size-4 text-[#10b981]" />
                    Talk to our AI assistant — guidance before you see a doctor
                </div>
            </div>
        </div>
    );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
    return (
        <div>
            <h2 className="text-lg font-bold text-brand-ink">{title}</h2>
            <p className="text-sm text-[#60758b]">{subtitle}</p>
        </div>
    );
}
