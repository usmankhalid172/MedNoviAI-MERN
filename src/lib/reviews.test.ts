import { describe, expect, it } from "vitest";
import {
  averageRating,
  canReviewAppointment,
  isValidRating,
  normalizeReviewComment,
} from "./reviews";

describe("canReviewAppointment", () => {
  it("allows completed appointments with a doctor, once", () => {
    expect(
      canReviewAppointment({ status: "completed", doctor_id: "d1" }, false)
    ).toBe(true);
  });
  it("blocks non-completed, doctor-less and already-reviewed", () => {
    for (const status of ["pending", "confirmed", "cancelled"]) {
      expect(canReviewAppointment({ status, doctor_id: "d1" }, false)).toBe(false);
    }
    expect(canReviewAppointment({ status: "completed", doctor_id: null }, false)).toBe(false);
    expect(canReviewAppointment({ status: "completed", doctor_id: "d1" }, true)).toBe(false);
  });
});

describe("rating helpers", () => {
  it("validates integer 1-5 only", () => {
    expect(isValidRating(5)).toBe(true);
    expect(isValidRating(0)).toBe(false);
    expect(isValidRating(6)).toBe(false);
    expect(isValidRating(4.5)).toBe(false);
    expect(isValidRating("5")).toBe(false);
  });
  it("averages valid ratings, null when none", () => {
    expect(averageRating([5, 4, 4])).toBe(4.3);
    expect(averageRating([5, 0, 9])).toBe(5);
    expect(averageRating([])).toBeNull();
  });
  it("normalizes comments", () => {
    expect(normalizeReviewComment("  Great doctor  ")).toBe("Great doctor");
    expect(normalizeReviewComment("   ")).toBeNull();
    expect(normalizeReviewComment("x".repeat(2000))?.length).toBe(1000);
  });
});
