import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { TriageResult } from "@/lib/ai/triage";

/**
 * AI + intake client. Single data source (Phase 2):
 * - Chat / symptom-check go to the internal /api/ai/chat route
 *   (Gemini/Groq server-side), not the old external API.
 * - Conversation history is kept in localStorage on this device.
 * - Intake summaries are inserted into Supabase `patient_intakes`.
 */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AIChatResponse {
  conversationId: string;
  message: string;
  triage?: TriageResult;
  provider?: string;
}

export interface SymptomCheckRequest {
  symptoms: string;
  age: number;
  gender?: string;
  medicalHistory?: string;
  currentMedications?: string;
  allergies?: string;
}

export interface SymptomCheckResponse {
  summary: string;
  possibleConditions: string;
  recommendedAction: string;
  urgency: string;
  requiresEmergencyCare: boolean;
  recommendedSpecialty?: string;
  followUpQuestions?: string[];
}

export interface IntakeSummaryData {
  patientId?: string;
  appointmentId?: string;
  aiConversationId?: string;
  recommendedSpecialtyId?: string;
  chiefComplaint: string;
  symptomsDescription?: string;
  symptomOnset?: string;
  painLevel?: number;
  temperatureCelsius?: number;
  bloodPressure?: string;
  heartRateBpm?: number;
  currentMedications?: string;
  additionalNotes?: string;
  aiSummary?: string;
}

export class AiServiceError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.status = status;
  }
}

async function postAiChat<T>(payload: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AiServiceError(
      "Could not reach the AI assistant. Please check your connection and try again.",
      "network_error",
      0
    );
  }

  const data = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: string; code?: string })
    | null;

  if (!response.ok || !data) {
    throw new AiServiceError(
      data?.error ||
        "The AI assistant is unavailable right now. Please try again shortly.",
      data?.code || "ai_unavailable",
      response.status
    );
  }
  return data as T;
}

export async function sendChatMessage(
  message: string,
  conversationId?: string,
  history: ChatMessage[] = []
): Promise<AIChatResponse> {
  return postAiChat<AIChatResponse>({
    message,
    conversationId: conversationId || null,
    history,
  });
}

export async function symptomCheck(
  data: SymptomCheckRequest
): Promise<SymptomCheckResponse> {
  return postAiChat<SymptomCheckResponse>({
    mode: "symptom-check",
    ...data,
  });
}

/* ---------------- Conversation history (this device) ---------------- */

const CONVERSATIONS_KEY = "mednoviai-conversations";

export interface StoredConversation {
  id: string;
  patientId?: string;
  title: string;
  appointmentId?: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: string;
  }>;
  updatedAt: string;
}

function readConversations(): StoredConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeConversations(conversations: StoredConversation[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // Storage full/blocked — chat still works without persistence.
  }
}

export async function createConversation(
  patientId: string,
  title: string,
  appointmentId?: string
): Promise<StoredConversation> {
  const conversation: StoredConversation = {
    id: crypto.randomUUID(),
    patientId,
    title,
    appointmentId,
    messages: [],
    updatedAt: new Date().toISOString(),
  };
  writeConversations([conversation, ...readConversations()]);
  return conversation;
}

export async function getConversation(
  conversationId: string
): Promise<StoredConversation | null> {
  return (
    readConversations().find((item) => item.id === conversationId) ?? null
  );
}

export async function getPatientConversations(
  patientId: string
): Promise<StoredConversation[]> {
  return readConversations().filter((item) => item.patientId === patientId);
}

export function saveConversationMessages(
  conversationId: string,
  messages: StoredConversation["messages"]
) {
  const conversations = readConversations();
  const existing = conversations.find((item) => item.id === conversationId);
  if (existing) {
    existing.messages = messages;
    existing.updatedAt = new Date().toISOString();
  } else {
    conversations.unshift({
      id: conversationId,
      title: "AI chat",
      messages,
      updatedAt: new Date().toISOString(),
    });
  }
  writeConversations(conversations.slice(0, 20));
}

/* ---------------- Intake summary (Supabase) ---------------- */

export async function submitIntakeSummary(data: IntakeSummaryData) {
  if (!supabase || !isSupabaseConfigured) {
    throw new AiServiceError(
      "Intake submission is not configured yet. Please try again later.",
      "supabase_not_configured",
      503
    );
  }
  if (!data.patientId) {
    throw new AiServiceError(
      "Please log in again before submitting your intake.",
      "unauthenticated",
      401
    );
  }

  // Columns verified against supabase/seed_doctor_appointment_demo.sql.
  // The AI summary rides in additional_notes until a dedicated column
  // is confirmed in the live schema.
  const notes = [data.additionalNotes, data.aiSummary]
    .filter(Boolean)
    .join("\n\nAI summary: ");

  const { data: inserted, error } = await supabase
    .from("patient_intakes")
    .insert({
      patient_id: data.patientId,
      chief_complaint: data.chiefComplaint,
      symptoms_description: data.symptomsDescription ?? null,
      symptom_onset: data.symptomOnset ?? null,
      pain_level: data.painLevel ?? null,
      temperature_celsius: data.temperatureCelsius ?? null,
      blood_pressure: data.bloodPressure ?? null,
      heart_rate_bpm: data.heartRateBpm ?? null,
      additional_notes: notes || null,
    })
    .select("id")
    .single();

  if (error) {
    throw new AiServiceError(
      "Could not submit your intake. Please try again.",
      "intake_insert_failed",
      500
    );
  }
  return inserted;
}
