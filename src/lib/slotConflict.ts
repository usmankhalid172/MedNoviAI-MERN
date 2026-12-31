/**
 * Pure slot-conflict error mapping (Phase 3).
 *
 * The database partial unique index
 * `appointments_doctor_slot_unique (doctor_id, appointment_date,
 * appointment_time) where status in ('pending','confirmed')` is the
 * final guard against double booking. When two patients race for one
 * slot, the loser gets Postgres 23505; the API maps that to
 * `slot_taken` and the booking UI returns the user to the slot picker.
 */

export const SLOT_TAKEN_MESSAGE =
  "That time slot has just been booked. Please choose another time.";

export function isUniqueViolation(error: {
  code?: string | null;
  message?: string | null;
}): boolean {
  if (error.code === "23505") return true;
  const message = error.message ?? "";
  return /duplicate key|already exists|appointments_doctor_slot_unique/i.test(
    message
  );
}

/** User-facing message for a booking insert error, or null if unrelated. */
export function slotConflictMessage(error: {
  code?: string | null;
  message?: string | null;
}): string | null {
  return isUniqueViolation(error) ? SLOT_TAKEN_MESSAGE : null;
}
