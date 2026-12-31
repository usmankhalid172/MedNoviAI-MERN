"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Admin panel (Phase 3). Route is guarded to role=admin by src/proxy.ts;
 * data access is enforced by RLS admin policies in
 * supabase/migrations/20261231_reviews_admin_slots_payments.sql.
 * Until that migration is applied, queries fail gracefully and the page
 * explains what is missing instead of showing fake numbers.
 */

interface PendingDoctor {
  id: string;
  full_name: string | null;
  specialty: string | null;
  pmdc_number: string | null;
  verification_status: string | null;
}

interface Counts {
  doctors: number | null;
  patients: number | null;
  appointmentsToday: number | null;
}

export default function AdminPage() {
  const [pending, setPending] = useState<PendingDoctor[]>([]);
  const [counts, setCounts] = useState<Counts>({
    doctors: null,
    patients: null,
    appointmentsToday: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isSupabaseConfigured || !supabase) {
        if (!cancelled) {
          setError("Supabase is not configured.");
          setLoading(false);
        }
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const [pendingRes, doctorsRes, patientsRes, apptRes] = await Promise.all([
        supabase
          .from("doctors")
          .select("id, full_name, specialty, pmdc_number, verification_status")
          .eq("verification_status", "pending")
          .order("full_name"),
        supabase.from("doctors").select("id", { count: "exact", head: true }),
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "patient"),
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("appointment_date", today),
      ]);
      if (cancelled) return;
      if (pendingRes.error) {
        setError(
          "Could not load pending doctors. The Phase 3 admin migration may not be applied yet, or this account is not an admin in profiles."
        );
        setPending([]);
      } else {
        setPending((pendingRes.data ?? []) as PendingDoctor[]);
      }
      setCounts({
        doctors: doctorsRes.error ? null : doctorsRes.count,
        patients: patientsRes.error ? null : patientsRes.count,
        appointmentsToday: apptRes.error ? null : apptRes.count,
      });
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function setVerification(
    doctor: PendingDoctor,
    status: "verified" | "rejected"
  ) {
    if (!supabase) return;
    setActingId(doctor.id);
    // doctors table is the public-listing gate; profiles is updated
    // defensively too (its trigger may require service role — reported,
    // not hidden).
    const { error: doctorError } = await supabase
      .from("doctors")
      .update({ verification_status: status })
      .eq("id", doctor.id);
    if (doctorError) {
      toast.error(`Could not update doctor: ${doctorError.message}`);
      setActingId(null);
      return;
    }
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ verification_status: status })
      .eq("id", doctor.id);
    if (profileError) {
      toast.warning(
        "Doctor listing updated, but the profile record could not be updated (may need service role). See migration notes."
      );
    } else {
      toast.success(
        status === "verified" ? "Doctor approved." : "Doctor rejected."
      );
    }
    setPending((prev) => prev.filter((d) => d.id !== doctor.id));
    setActingId(null);
  }

  const statCards = [
    { label: "Doctors", value: counts.doctors },
    { label: "Patients", value: counts.patients },
    { label: "Appointments today", value: counts.appointmentsToday },
    { label: "Pending verification", value: loading ? null : pending.length },
  ];

  return (
    <div className="min-h-screen bg-surface-page">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-brand-ink">
          Admin
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Doctor verification and platform overview.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-border-subtle bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-1 text-3xl font-bold text-brand-ink">
                {card.value === null ? "—" : card.value}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-brand-ink">
            Pending doctor verification
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          ) : error ? (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          ) : pending.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-border-subtle bg-white p-8 text-center text-sm text-slate-500">
              No doctors are waiting for verification.
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {pending.map((doctor) => (
                <li
                  key={doctor.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-white p-4 shadow-sm"
                >
                  <div>
                    <p className="font-semibold text-brand-ink">
                      {doctor.full_name || "Unnamed doctor"}
                    </p>
                    <p className="text-sm text-slate-500">
                      {doctor.specialty || "Specialty not set"}
                      {doctor.pmdc_number
                        ? ` · PMDC ${doctor.pmdc_number}`
                        : " · PMDC not provided"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={actingId === doctor.id}
                      onClick={() => setVerification(doctor, "verified")}
                      className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={actingId === doctor.id}
                      onClick={() => setVerification(doctor, "rejected")}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
