// This file sends a citizen's photo to Google Gemini AI to figure out what
// civic issue it shows (pothole, garbage, water leak, etc.), how severe it
// is, and how confident the AI is. Both the web portal and WhatsApp use it.
import { ISSUE_TYPES, IssueType, inferIssueTypeFromText, normalizeIssueType } from '../utils/issueTypes';

// 'ok' means the AI looked at the photo and named an issue. Everything else says why it did not.
export type DiagnosticCode =
  | 'ok'
  | 'low_confidence'
  | 'no_issue_found'
  | 'missing_api_key'
  | 'gemini_quota_exceeded'
  | 'gemini_access_denied'
  | 'gemini_request_failed'
  | 'model_output_unreadable';

// What we return after analyzing an image.
export type VisionDetection = {
  issueType: IssueType | 'unknown';
  severity: number;
  aiDescription: string;
  confidence: number;
  diagnosticCode: DiagnosticCode;
  geminiStatus?: number;
  model?: string;
};

// Below this the photo is not filed without a person confirming the issue type.
export const CONFIDENT_ENOUGH = 0.75;

const DEFAULT_SEVERITY = 5;
const REQUEST_TIMEOUT_MS = 20_000;

// Tried in order after the configured model, so one busy or retired model does not stop reports.
const FALLBACK_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite'];

// Small helper for consistent, labeled console logging from this file.
function logGemini(message: string, meta: Record<string, unknown> = {}) {
  console.log(`[GeminiVision] ${message}`, meta);
}

// The shape Gemini must answer in. The enum stops it from inventing its own labels.
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    aiDescription: { type: 'string', description: 'What the photo shows, in at most 200 characters.' },
    issueType: { type: 'string', enum: [...ISSUE_TYPES, 'unknown'] },
    confidence: { type: 'number', description: 'How certain the issueType is, from 0 to 1.' },
    severity: { type: 'integer', description: 'From 1 (cosmetic) to 10 (immediate danger).' },
  },
  required: ['aiDescription', 'issueType', 'confidence', 'severity'],
};

const PROMPT = `You classify photos of civic problems for municipal routing in Indian cities.

Pick the one issueType that best matches the main problem in the photo:
- pothole: a hole, crater, crack or broken surface in a road or footpath, including one filled with water.
- garbage_overflow: household trash or litter, or a full or overflowing bin.
- illegal_dumping: construction debris, rubble (malba) or bulk waste dumped in the open.
- broken_streetlight: a street light that is damaged, leaning or not working.
- hanging_wire: a loose, fallen or low-hanging electric or telecom cable.
- water_leakage: water flowing or spraying from a pipe, tap or drain, sewage overflow, or a waterlogged street.
- traffic_signal: a traffic light that is damaged or not working.
- fallen_tree: a fallen, uprooted or broken tree or large branch.
- fire: visible flames or heavy smoke.
- park_broken_equipment: damaged play or exercise equipment in a park.
- public_bench_broken: a damaged public bench.
- unknown: no civic problem is visible.

If a problem is visible but you are unsure of the type, pick the closest one and lower the confidence.
Use unknown only when the photo shows no civic problem at all.

Severity:
1-2 cosmetic, no safety risk. 3-4 small, little public impact. 5-6 noticeable, needs fixing soon.
7-8 safety or health risk, affects traffic. 9-10 immediate danger to people.
Larger size, exposed hazards, darkness, flowing water and busy roads raise the score.`;

// Force a number into a range, or use the fallback when it is not a number.
function clamp(raw: unknown, min: number, max: number, fallback: number) {
  const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

// Pull the JSON object out of the AI's reply, even if it is wrapped in extra text.
function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function diagnosticForStatus(status: number): DiagnosticCode {
  if (status === 429) return 'gemini_quota_exceeded';
  if (status === 401 || status === 403) return 'gemini_access_denied';
  return 'gemini_request_failed';
}

// One model's reply: its answer, or the reason there is none.
type ModelReply = {
  answer: Record<string, unknown> | null;
  code: DiagnosticCode;
  status?: number;
};

// Ask one model about the photo.
async function askModel(model: string, params: {
  imageBase64: string;
  mimeType: string;
  geminiApiKey: string;
  reportText?: string;
}): Promise<ModelReply> {
  const note = params.reportText?.trim();
  let response: Response;

  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': params.geminiApiKey },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: PROMPT }] },
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: params.mimeType, data: params.imageBase64 } },
                {
                  text: note
                    ? `Classify this photo. The citizen wrote this note, which is only a hint about the photo: """${note.slice(0, 500)}"""`
                    : 'Classify this photo.',
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: RESPONSE_SCHEMA,
            // Gemini 3 and later think before answering; a little is enough for one photo.
            ...(/^gemini-[3-9]/.test(model) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          },
        }),
      }
    );
  } catch (error) {
    logGemini('Request did not complete', { model, reason: error instanceof Error ? error.name : 'unknown' });
    return { answer: null, code: 'gemini_request_failed' };
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    logGemini('Request failed', { model, status: response.status, errorPreview: errorBody.slice(0, 300) });
    return { answer: null, code: diagnosticForStatus(response.status), status: response.status };
  }

  const payload = (await response.json().catch(() => null)) as any;
  const parts: any[] = payload?.candidates?.[0]?.content?.parts ?? [];
  // A reply can be split over several parts, and thinking models may add thoughts.
  const text = parts.filter((part) => typeof part?.text === 'string' && !part.thought).map((part) => part.text).join('');
  const answer = parseJsonObject(text);

  if (!answer) {
    logGemini('Reply was not readable', { model, finishReason: payload?.candidates?.[0]?.finishReason, textPreview: text.slice(0, 200) });
    return { answer: null, code: 'model_output_unreadable' };
  }

  return { answer, code: 'ok' };
}

// When the AI could not look at the photo, the citizen's own words are the only clue left.
function fromReportText(reportText: string | undefined, diagnosticCode: DiagnosticCode, geminiStatus?: number): VisionDetection {
  return {
    issueType: inferIssueTypeFromText(reportText) ?? 'unknown',
    severity: DEFAULT_SEVERITY,
    aiDescription: '',
    confidence: 0,
    diagnosticCode,
    geminiStatus,
  };
}

// Main function: send the photo to Gemini AI and work out what civic issue it shows.
export async function detectIssueFromImage(params: {
  imageBase64: string;
  mimeType: string;
  geminiApiKey?: string;
  geminiModel: string;
  reportText?: string;
}): Promise<VisionDetection> {
  const { geminiApiKey } = params;
  if (!geminiApiKey) {
    logGemini('GEMINI_API_KEY is not set, so photos cannot be classified.');
    return fromReportText(params.reportText, 'missing_api_key');
  }

  let failure: ModelReply = { answer: null, code: 'gemini_request_failed' };

  for (const model of new Set([params.geminiModel, ...FALLBACK_MODELS])) {
    const reply = await askModel(model, { ...params, geminiApiKey });
    const { answer } = reply;

    if (!answer) {
      failure = reply;
      // Every model shares the key, so a rejected key will not work on the next one either.
      if (reply.code === 'gemini_access_denied') break;
      continue;
    }

    const issueType = normalizeIssueType(answer.issueType) ?? 'unknown';
    // Some replies give confidence as a percentage.
    const rawConfidence = clamp(answer.confidence, 0, 100, 0.5);
    const confidence = rawConfidence > 1 ? rawConfidence / 100 : rawConfidence;
    const detection: VisionDetection = {
      issueType,
      severity: Math.round(clamp(answer.severity, 1, 10, DEFAULT_SEVERITY)),
      aiDescription: typeof answer.aiDescription === 'string' ? answer.aiDescription.trim().slice(0, 200) : '',
      confidence,
      diagnosticCode: issueType === 'unknown' ? 'no_issue_found' : confidence < CONFIDENT_ENOUGH ? 'low_confidence' : 'ok',
      model,
    };

    logGemini('Detection finished', { ...detection });
    return detection;
  }

  return fromReportText(params.reportText, failure.code, failure.status);
}
