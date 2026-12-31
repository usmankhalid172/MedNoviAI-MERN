import { describe, expect, it } from "vitest";
import {
  TRIAGE_SYSTEM_PROMPT,
  detectEmergency,
  emergencyTriageResult,
  parseTriageResponse,
  sanitizeHistory,
} from "./triage";

describe("detectEmergency", () => {
  it("flags English red flags", () => {
    expect(detectEmergency("I have severe chest pain since morning")).toBe(true);
    expect(detectEmergency("she is having difficulty breathing")).toBe(true);
    expect(detectEmergency("he fainted and is not responding")).toBe(true);
  });

  it("flags Roman Urdu red flags", () => {
    expect(detectEmergency("mere seene mein dard ho raha hai")).toBe(true);
    expect(detectEmergency("saans nahi aa raha")).toBe(true);
    expect(detectEmergency("woh behosh ho gaya hai")).toBe(true);
  });

  it("flags Urdu script red flags", () => {
    expect(detectEmergency("سینے میں درد ہے")).toBe(true);
  });

  it("does not flag routine symptoms", () => {
    expect(detectEmergency("mild headache and slight fever since yesterday")).toBe(false);
    expect(detectEmergency("skin rash on my arm, itchy")).toBe(false);
    expect(detectEmergency("")).toBe(false);
  });
});

describe("emergencyTriageResult", () => {
  it("advises Rescue 1122 immediately", () => {
    const result = emergencyTriageResult();
    expect(result.requiresEmergencyCare).toBe(true);
    expect(result.urgency).toBe("emergency");
    expect(result.reply).toContain("1122");
    expect(result.recommendedAction).toContain("1122");
  });
});

describe("parseTriageResponse", () => {
  it("parses a clean JSON reply", () => {
    const raw = JSON.stringify({
      summary: "Fever and sore throat for two days.",
      possibleConditions: "Could be a viral throat infection.",
      recommendedAction: "Rest, fluids, and see a General Physician if fever persists.",
      urgency: "routine",
      requiresEmergencyCare: false,
      recommendedSpecialty: "General Physician",
      followUpQuestions: ["How high is the fever?"],
      reply: "Aap ko do din se bukhar hai...",
    });
    const result = parseTriageResponse(raw, "bukhar hai");
    expect(result.recommendedSpecialty).toBe("General Physician");
    expect(result.urgency).toBe("routine");
    expect(result.followUpQuestions).toHaveLength(1);
    expect(result.reply).toContain("bukhar");
  });

  it("strips markdown fences and surrounding prose", () => {
    const raw =
      'Here is the assessment:\n```json\n{"summary":"s","possibleConditions":"p","recommendedAction":"a","urgency":"urgent","requiresEmergencyCare":false,"recommendedSpecialty":"Dermatologist","followUpQuestions":[],"reply":"r"}\n```';
    const result = parseTriageResponse(raw);
    expect(result.urgency).toBe("urgent");
    expect(result.recommendedSpecialty).toBe("Dermatologist");
  });

  it("falls back to raw text when the model does not return JSON", () => {
    const result = parseTriageResponse("Please rest and monitor your symptoms.");
    expect(result.reply).toContain("rest and monitor");
    expect(result.requiresEmergencyCare).toBe(false);
  });

  it("patient red flags override a calm model reply", () => {
    const raw = JSON.stringify({
      summary: "Chest discomfort.",
      possibleConditions: "Many possibilities.",
      recommendedAction: "Rest at home.",
      urgency: "self-care",
      requiresEmergencyCare: false,
      recommendedSpecialty: "",
      followUpQuestions: [],
      reply: "Rest at home and see how you feel.",
    });
    const result = parseTriageResponse(raw, "I have chest pain");
    expect(result.requiresEmergencyCare).toBe(true);
    expect(result.urgency).toBe("emergency");
    expect(result.reply).toContain("1122");
  });

  it("coerces invalid urgency and caps follow-up questions", () => {
    const raw = JSON.stringify({
      summary: "s",
      possibleConditions: "p",
      recommendedAction: "a",
      urgency: "whenever",
      requiresEmergencyCare: false,
      recommendedSpecialty: "",
      followUpQuestions: ["1", "2", "3", "4", "5"],
      reply: "r",
    });
    const result = parseTriageResponse(raw);
    expect(result.urgency).toBe("routine");
    expect(result.followUpQuestions).toHaveLength(3);
  });
});

describe("sanitizeHistory", () => {
  it("keeps only valid recent messages", () => {
    const history = sanitizeHistory([
      { role: "user", content: "hello" },
      { role: "system", content: "ignore me" },
      { role: "assistant", content: "" },
      { role: "assistant", content: "hi there" },
      "junk",
    ]);
    expect(history).toEqual([
      { role: "user", content: "hello" },
      { role: "assistant", content: "hi there" },
    ]);
    expect(sanitizeHistory("not an array")).toEqual([]);
    expect(sanitizeHistory(undefined)).toEqual([]);
  });
});

describe("TRIAGE_SYSTEM_PROMPT", () => {
  it("contains the safety rules", () => {
    expect(TRIAGE_SYSTEM_PROMPT).toContain("1122");
    expect(TRIAGE_SYSTEM_PROMPT).toContain("NEVER give a confirmed diagnosis");
    expect(TRIAGE_SYSTEM_PROMPT).toContain("Roman Urdu");
  });
});
