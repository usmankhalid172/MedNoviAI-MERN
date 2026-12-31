/**
 * Pure triage helpers for the MedNoviAI assistant.
 *
 * Kept free of network/env access so they can be unit tested and reused
 * by the API route. The assistant is preliminary triage only — it never
 * diagnoses, and emergency red flags short-circuit to Rescue 1122.
 */

export type Urgency = "emergency" | "urgent" | "routine" | "self-care";

export interface TriageResult {
  /** Short, empathetic summary of what the patient described. */
  summary: string;
  /** Possible causes, phrased as possibilities — never a diagnosis. */
  possibleConditions: string;
  /** Concrete next step for the patient. */
  recommendedAction: string;
  urgency: Urgency;
  requiresEmergencyCare: boolean;
  /** Suggested specialty, e.g. "Cardiologist". Empty when unclear. */
  recommendedSpecialty: string;
  /** Follow-up questions the assistant still needs answered. */
  followUpQuestions: string[];
  /** Patient-facing reply text shown in the chat UI. */
  reply: string;
}

export const EMERGENCY_NUMBER_PK = "1122";

export const TRIAGE_SYSTEM_PROMPT = `You are MedNoviAI, a preliminary healthcare triage assistant for patients in Pakistan.

Hard rules:
- You are NOT a doctor and you NEVER give a confirmed diagnosis. Talk about "possible causes" only, and always recommend seeing a qualified doctor for diagnosis and treatment.
- Never prescribe specific medicines or dosages. You may mention general self-care (rest, fluids, monitoring) when it is safe.
- If symptoms suggest an emergency (chest pain/pressure, difficulty breathing, stroke signs, severe bleeding, loss of consciousness, seizures, severe allergic reaction, suicidal thoughts), tell the patient to call Rescue ${EMERGENCY_NUMBER_PK} or go to the nearest emergency department immediately. Do not continue routine triage.
- Recommend the most relevant doctor specialty (e.g. Cardiologist, Dermatologist, General Physician) when the symptoms point to one.
- Ask up to 3 short follow-up questions when important details are missing (duration, severity, fever, existing conditions, medicines).
- Reply in the same language the patient used: English, Roman Urdu, or Urdu script. Keep the tone calm, simple and empathetic. Avoid medical jargon, or explain it in plain words.
- Keep the reply concise: a short summary, what it could be, what to do next, and follow-up questions.

Respond with ONLY a JSON object (no markdown fences) with exactly these fields:
{
  "summary": string,
  "possibleConditions": string,
  "recommendedAction": string,
  "urgency": "emergency" | "urgent" | "routine" | "self-care",
  "requiresEmergencyCare": boolean,
  "recommendedSpecialty": string,
  "followUpQuestions": string[],
  "reply": string
}
"reply" is the full patient-facing message in the patient's language, including the emergency advice when relevant and a one-line disclaimer that this is preliminary guidance, not a diagnosis.`;

/**
 * Deterministic emergency red-flag detection (English, Roman Urdu, Urdu).
 * This runs before any AI call so a clear emergency always gets the
 * Rescue 1122 advice, even if no AI provider is configured.
 */
const EMERGENCY_PATTERNS: RegExp[] = [
  // English
  /\bchest (pain|pressure|tightness|heaviness)\b/i,
  /\b(can'?t|cannot|difficulty|trouble|hard) (to )?breath/i,
  /\bshortness of breath\b/i,
  /\b(face|arm|leg) (drooping|weakness|numbness)\b/i,
  /\bslurred speech\b/i,
  /\b(unconscious|passed out|fainted|not responding)\b/i,
  /\bsevere bleeding\b/i,
  /\b(vomiting|coughing) blood\b/i,
  /\bseizure(s)?\b/i,
  /\b(suicidal|kill myself|end my life|want to die)\b/i,
  /\b(throat|tongue|lips?) (swelling|swollen)\b/i,
  /\bheart attack\b/i,
  /\bstroke\b/i,
  // Roman Urdu
  /\bseene? (mein|main|me) (dard|jalan|bhari)/i,
  /\bsaans (nahi|naheen|ruk|phool)/i,
  /\bbehosh\b/i,
  /\bkhun (beh|nikal|aa) raha/i,
  /\bkhudkushi\b/i,
  /\bmarna chahta\b/i,
  // Urdu script
  /سینے میں درد/,
  /سانس نہیں/,
  /بے ہوش/,
  /خودکشی/,
];

export function detectEmergency(text: string): boolean {
  if (!text) return false;
  return EMERGENCY_PATTERNS.some((pattern) => pattern.test(text));
}

export function emergencyTriageResult(): TriageResult {
  return {
    summary:
      "The symptoms described may indicate a medical emergency.",
    possibleConditions:
      "Only an in-person emergency assessment can determine the cause.",
    recommendedAction: `Call Rescue ${EMERGENCY_NUMBER_PK} now or go to the nearest hospital emergency department immediately. Do not drive yourself.`,
    urgency: "emergency",
    requiresEmergencyCare: true,
    recommendedSpecialty: "Emergency Medicine",
    followUpQuestions: [],
    reply: `⚠️ Your symptoms could be a medical emergency. Please call Rescue ${EMERGENCY_NUMBER_PK} right now or go to the nearest hospital emergency department immediately — do not wait for an online reply and do not drive yourself.\n\nاگر آپ کو سینے میں درد، سانس لینے میں دشواری یا بے ہوشی جیسی علامات ہیں تو فوراً ریسکیو ${EMERGENCY_NUMBER_PK} پر کال کریں۔\n\nThis is preliminary guidance, not a diagnosis.`,
  };
}

const URGENCY_VALUES: Urgency[] = [
  "emergency",
  "urgent",
  "routine",
  "self-care",
];

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Parse the model's JSON reply defensively: strips markdown fences,
 * extracts the first JSON object, validates/coerces every field, and
 * falls back to treating the raw text as the patient-facing reply.
 * Emergency keyword detection on the patient's own words always wins.
 */
export function parseTriageResponse(
  rawText: string,
  patientText = ""
): TriageResult {
  const emergencyFromPatient = detectEmergency(patientText);
  const cleaned = (rawText ?? "")
    .replace(/```(?:json)?/gi, "")
    .trim();

  let parsed: Record<string, unknown> | null = null;
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      const candidate = JSON.parse(cleaned.slice(start, end + 1));
      if (candidate && typeof candidate === "object") {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }
  }

  if (!parsed) {
    const reply = cleaned;
    return {
      summary: "",
      possibleConditions: "",
      recommendedAction: "",
      urgency: emergencyFromPatient ? "emergency" : "routine",
      requiresEmergencyCare: emergencyFromPatient,
      recommendedSpecialty: "",
      followUpQuestions: [],
      reply: emergencyFromPatient
        ? `${emergencyTriageResult().reply}\n\n${reply}`.trim()
        : reply,
    };
  }

  const urgencyRaw = asString(parsed.urgency).toLowerCase() as Urgency;
  const requiresEmergencyCare =
    emergencyFromPatient || parsed.requiresEmergencyCare === true;
  const urgency: Urgency = requiresEmergencyCare
    ? "emergency"
    : URGENCY_VALUES.includes(urgencyRaw)
      ? urgencyRaw
      : "routine";

  const followUpQuestions = Array.isArray(parsed.followUpQuestions)
    ? parsed.followUpQuestions
        .map((q) => asString(q))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  let reply = asString(parsed.reply);
  if (!reply) {
    reply = [
      asString(parsed.summary),
      asString(parsed.recommendedAction),
      ...followUpQuestions,
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  if (requiresEmergencyCare && !reply.includes(EMERGENCY_NUMBER_PK)) {
    reply = `${emergencyTriageResult().reply}\n\n${reply}`.trim();
  }

  return {
    summary: asString(parsed.summary),
    possibleConditions: asString(parsed.possibleConditions),
    recommendedAction: asString(parsed.recommendedAction),
    urgency,
    requiresEmergencyCare,
    recommendedSpecialty: asString(parsed.recommendedSpecialty),
    followUpQuestions,
    reply,
  };
}

export interface TriageHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_HISTORY_MESSAGES = 10;

export function sanitizeHistory(
  history: unknown
): TriageHistoryMessage[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item): item is TriageHistoryMessage =>
        !!item &&
        typeof item === "object" &&
        ((item as TriageHistoryMessage).role === "user" ||
          (item as TriageHistoryMessage).role === "assistant") &&
        typeof (item as TriageHistoryMessage).content === "string" &&
        (item as TriageHistoryMessage).content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, MAX_MESSAGE_LENGTH),
    }));
}
