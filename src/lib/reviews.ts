/**
 * Pure review logic (Phase 3). A patient may review an appointment only
 * after it is completed, exactly once. The database enforces the same
 * rules (unique appointment_id + RLS) in
 * supabase/migrations/20261231_reviews_admin_slots_payments.sql — this
 * module only decides what the UI offers.
 */

export interface ReviewableAppointment {
  status: string;
  doctor_id: string | null;
}

export function canReviewAppointment(
  appointment: ReviewableAppointment,
  alreadyReviewed: boolean
): boolean {
  return (
    appointment.status === "completed" &&
    Boolean(appointment.doctor_id) &&
    !alreadyReviewed
  );
}

export function isValidRating(rating: unknown): rating is number {
  return (
    typeof rating === "number" &&
    Number.isInteger(rating) &&
    rating >= 1 &&
    rating <= 5
  );
}

/** Average of valid 1-5 ratings, one decimal; null when none. */
export function averageRating(ratings: number[]): number | null {
  const valid = ratings.filter(isValidRating);
  if (valid.length === 0) return null;
  const avg = valid.reduce((sum, r) => sum + r, 0) / valid.length;
  return Math.round(avg * 10) / 10;
}

export const MAX_REVIEW_COMMENT_LENGTH = 1000;

export function normalizeReviewComment(comment: string): string | null {
  const trimmed = comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH);
  return trimmed.length > 0 ? trimmed : null;
}
