import { NextResponse } from "next/server";
import {
  MAX_MESSAGE_LENGTH,
  detectEmergency,
  emergencyTriageResult,
  parseTriageResponse,
  sanitizeHistory,
  type TriageResult,
} from "@/lib/ai/triage";
import { isAiConfigured, runTriageCompletion } from "@/lib/ai/providers";

/**
 * POST /api/ai/chat
 *
 * Chat mode:          { message, conversationId?, history? }
 * Symptom-check mode: { mode: "symptom-check", symptoms, age?, gender?,
 *                       medicalHistory?, currentMedications?, allergies? }
 *
 * Chat mode returns { success, conversationId, message, triage, provider }
 * (message/conversationId keep the existing chat UI contract).
 * Symptom-check returns the SymptomCheckResponse fields the intake flow
 * already consumes, plus recommendedSpecialty.
 *
 * Honesty rules: with no GEMINI_API_KEY/GROQ_API_KEY configured this
 * returns 503 ai_not_configured instead of faking an AI reply. Clear
 * emergency red flags always return Rescue 1122 guidance immediately,
 * even without a provider.
 */

// Basic in-memory per-IP throttle (per server instance).
const THROTTLE_WINDOW_MS = 60_000;
const THROTTLE_MAX_REQUESTS = 20;
const requestLog = new Map<string, number[]>();

function isThrottled(ip: string): boolean {
  const now = Date.now();
  const recent = (requestLog.get(ip) ?? []).filter(
    (time) => now - time < THROTTLE_WINDOW_MS
  );
  recent.push(now);
  requestLog.set(ip, recent);
  return recent.length > THROTTLE_MAX_REQUESTS;
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function symptomCheckPayload(triage: TriageResult) {
  return {
    summary: triage.summary || triage.reply,
    possibleConditions: triage.possibleConditions,
    recommendedAction: triage.recommendedAction,
    urgency: triage.urgency,
    requiresEmergencyCare: triage.requiresEmergencyCare,
    recommendedSpecialty: triage.recommendedSpecialty,
    followUpQuestions: triage.followUpQuestions,
  };
}

export async function POST(req: Request) {
  if (isThrottled(clientIp(req))) {
    return NextResponse.json(
      {
        success: false,
        code: "rate_limited",
        error: "Too many requests. Please wait a minute and try again.",
      },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { success: false, code: "invalid_json", error: "Invalid request body." },
      { status: 400 }
    );
  }

  const isSymptomCheck = body.mode === "symptom-check";
  let patientText: string;

  if (isSymptomCheck) {
    const symptoms =
      typeof body.symptoms === "string" ? body.symptoms.trim() : "";
    if (!symptoms) {
      return NextResponse.json(
        { success: false, code: "validation", error: "Symptoms are required." },
        { status: 400 }
      );
    }
    const details = [
      typeof body.age === "number" ? `Age: ${body.age}` : "",
      typeof body.gender === "string" && body.gender
        ? `Gender: ${body.gender}`
        : "",
      typeof body.medicalHistory === "string" && body.medicalHistory
        ? `Medical history: ${body.medicalHistory}`
        : "",
      typeof body.currentMedications === "string" && body.currentMedications
        ? `Current medications: ${body.currentMedications}`
        : "",
      typeof body.allergies === "string" && body.allergies
        ? `Allergies: ${body.allergies}`
        : "",
    ].filter(Boolean);
    patientText = [symptoms, ...details].join("\n");
  } else {
    patientText =
      typeof body.message === "string" ? body.message.trim() : "";
    if (!patientText) {
      return NextResponse.json(
        { success: false, code: "validation", error: "Message is required." },
        { status: 400 }
      );
    }
  }

  if (patientText.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        success: false,
        code: "validation",
        error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`,
      },
      { status: 400 }
    );
  }

  const conversationId =
    typeof body.conversationId === "string" && body.conversationId
      ? body.conversationId
      : crypto.randomUUID();

  // Safety first: deterministic red-flag check before any AI call.
  if (detectEmergency(patientText)) {
    const triage = emergencyTriageResult();
    if (isSymptomCheck) {
      return NextResponse.json({
        success: true,
        provider: "safety-check",
        ...symptomCheckPayload(triage),
      });
    }
    return NextResponse.json({
      success: true,
      conversationId,
      message: triage.reply,
      reply: triage.reply,
      triage,
      provider: "safety-check",
      timestamp: new Date().toISOString(),
    });
  }

  if (!isAiConfigured()) {
    return NextResponse.json(
      {
        success: false,
        code: "ai_not_configured",
        error:
          "AI assistant is not configured yet. Please book an appointment with a doctor, or call Rescue 1122 in an emergency.",
      },
      { status: 503 }
    );
  }

  try {
    const history = sanitizeHistory(body.history);
    const { text, provider } = await runTriageCompletion(patientText, history);
    const triage = parseTriageResponse(text, patientText);
    if (!triage.reply) {
      throw new Error("AI returned an empty reply");
    }

    if (isSymptomCheck) {
      return NextResponse.json({
        success: true,
        provider,
        ...symptomCheckPayload(triage),
      });
    }

    return NextResponse.json({
      success: true,
      conversationId,
      message: triage.reply,
      reply: triage.reply,
      triage,
      provider,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("AI triage failed:", error);
    return NextResponse.json(
      {
        success: false,
        code: "ai_unavailable",
        error:
          "The AI assistant is unavailable right now. Please try again shortly, or book an appointment with a doctor.",
      },
      { status: 502 }
    );
  }
}
