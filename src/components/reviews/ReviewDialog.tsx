"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import {
  isValidRating,
  normalizeReviewComment,
  MAX_REVIEW_COMMENT_LENGTH,
} from "@/lib/reviews";

interface Props {
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Write-a-review dialog for a completed appointment. Inserts into
 * public.reviews; RLS + the unique appointment_id constraint enforce
 * "own completed appointment, once" server-side (Phase 3 migration).
 * Until that migration is applied the insert fails and we say so
 * honestly instead of pretending the review was saved.
 */
export default function ReviewDialog({
  appointmentId,
  doctorId,
  doctorName,
  onClose,
  onSuccess,
}: Props) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!isValidRating(rating)) {
      setError("Please select a star rating.");
      return;
    }
    if (!isSupabaseConfigured || !supabase || !user?.id) {
      setError("Reviews are not available right now. Please sign in again.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: insertError } = await supabase.from("reviews").insert({
      appointment_id: appointmentId,
      patient_id: user.id,
      doctor_id: doctorId,
      rating,
      comment: normalizeReviewComment(comment),
    });
    setLoading(false);
    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "You have already reviewed this appointment."
          : "Could not save your review. Reviews may not be enabled yet — please try again later."
      );
      return;
    }
    toast.success("Thank you — your review has been saved.");
    onSuccess();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Review ${doctorName}`}
        className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-slate-900">
          Review {doctorName}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          How was your visit? Your rating helps other patients choose care.
        </p>

        <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value > 1 ? "s" : ""}`}
              onClick={() => setRating(value)}
              className="p-1"
            >
              <Star
                className={`size-8 ${
                  value <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300"
                }`}
              />
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_REVIEW_COMMENT_LENGTH}
          rows={4}
          placeholder="Share your experience (optional)"
          className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-primary"
        />

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

        <div className="mt-6 flex gap-3 justify-end">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg border border-slate-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg bg-brand-primary text-white hover:bg-brand-primary-hover disabled:opacity-60"
          >
            {loading ? "Saving..." : "Submit review"}
          </button>
        </div>
      </div>
    </div>
  );
}
