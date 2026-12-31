import { describe, expect, it } from "vitest";
import {
  SLOT_TAKEN_MESSAGE,
  isUniqueViolation,
  slotConflictMessage,
} from "./slotConflict";

describe("slot conflict mapping", () => {
  it("detects Postgres unique violation by code", () => {
    expect(isUniqueViolation({ code: "23505", message: "duplicate key" })).toBe(true);
    expect(slotConflictMessage({ code: "23505" })).toBe(SLOT_TAKEN_MESSAGE);
  });
  it("detects the slot index by name in the message", () => {
    expect(
      isUniqueViolation({
        message:
          'duplicate key value violates unique constraint "appointments_doctor_slot_unique"',
      })
    ).toBe(true);
  });
  it("ignores unrelated errors", () => {
    expect(isUniqueViolation({ code: "42501", message: "permission denied" })).toBe(false);
    expect(slotConflictMessage({ code: "PGRST204", message: "column missing" })).toBeNull();
    expect(slotConflictMessage({})).toBeNull();
  });
});
