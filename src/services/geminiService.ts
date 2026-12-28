import { GoogleGenerativeAI } from "@google/generative-ai";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPESCRIPT INTERFACES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface GeminiTextResult {
  isComplaint: boolean;
  issueType: string | null;
  location: string | null;
  ward: string | null;
  area: string | null;
  landmark: string | null;
  duration: string | null;
  severity: number;
  department: string | null;
  language: string;
  summaryEnglish: string;
  summaryHindi: string;
  confidence: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GEMINI CLIENT INITIALIZATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
if (!apiKey) {
  console.error('VITE_GEMINI_API_KEY is not set in environment variables');
}

const client = new GoogleGenerativeAI(apiKey || '');
const MODEL_CANDIDATES = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
];

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const errorText = (error: unknown) =>
  error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

const shouldTryNextModel = (error: unknown) => {
  const text = errorText(error);
  return text.includes('404') || text.includes('not found') || text.includes('not supported');
};

const isQuotaError = (error: unknown) => {
  const text = errorText(error);
  return text.includes('429') || text.includes('quota exceeded') || text.includes('rate limit');
};

const isApiConfigError = (error: unknown) => {
  const text = errorText(error);
  return text.includes('api key') || text.includes('permission denied') || text.includes('forbidden');
};

const generateContentWithFallback = async (input: string | Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>) => {
  let lastError: unknown;

  for (const modelName of MODEL_CANDIDATES) {
    const model = client.getGenerativeModel({ model: modelName });

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await model.generateContent(input as any);
      } catch (error) {
        lastError = error;

        // Retry same model for transient 429/quota spikes with exponential backoff.
        if (isQuotaError(error) && attempt < 2) {
          const waitMs = 700 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
          await delay(waitMs);
          continue;
        }

        if (shouldTryNextModel(error)) break;
        if (isQuotaError(error)) break;
        throw error;
      }
    }
  }

  throw lastError || new Error('No compatible Gemini Flash model is currently available for this API key.');
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FUNCTION 1: analyzeIssueText
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const analyzeIssueText = async (
  message: string
): Promise<GeminiTextResult> => {
  try {
    const prompt = `You are NazarAI complaint analyzer for Indian cities. Citizen sent this message in Hindi, Hinglish, or English:
'${message}'

Extract all information and respond ONLY in this exact JSON format:
{
  "isComplaint": true or false,
  "issueType": "garbage_overflow / pothole / broken_streetlight / water_leakage / illegal_dump / other / null",
  "location": "extracted location or null",
  "ward": "ward number as string or null",
  "area": "colony/sector name or null",
  "landmark": "nearby landmark or null",
  "duration": "how long problem exists or null",
  "severity": 1 to 10,
  "department": "sanitation / roads / electrical / water / administration / null",
  "language": "hindi / hinglish / english",
  "summaryEnglish": "one sentence in English",
  "summaryHindi": "ek line Hindi mein",
  "confidence": 0.0 to 1.0
}

Only JSON. No extra text.`;

    const response = await generateContentWithFallback(prompt);
    const responseText = response.response.text();

    // Parse JSON response carefully
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const parsedResult = JSON.parse(jsonMatch[0]);

    // Validate and map response to interface
    const result: GeminiTextResult = {
      isComplaint: Boolean(parsedResult.isComplaint),
      issueType: parsedResult.issueType || null,
      location: parsedResult.location || null,
      ward: parsedResult.ward || null,
      area: parsedResult.area || null,
      landmark: parsedResult.landmark || null,
      duration: parsedResult.duration || null,
      severity: Number(parsedResult.severity) || 5,
      department: parsedResult.department || null,
      language: String(parsedResult.language || 'english'),
      summaryEnglish: String(parsedResult.summaryEnglish || ''),
      summaryHindi: String(parsedResult.summaryHindi || ''),
      confidence: Number(parsedResult.confidence) || 0,
    };

    return result;
  } catch (error) {
    if (isQuotaError(error) || isApiConfigError(error) || !apiKey) {
      return {
        isComplaint: false,
        issueType: null,
        location: null,
        ward: null,
        area: null,
        landmark: null,
        duration: null,
        severity: 5,
        department: null,
        language: 'english',
        summaryEnglish: 'AI analysis is temporarily unavailable. Please enter issue details manually.',
        summaryHindi: 'AI seva abhi uplabdh nahin hai. Kripya vivaran manually bharen.',
        confidence: 0,
      };
    }

    console.error('Text analysis error:', error);
    throw new Error(`Failed to analyze text: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

export const chatWithBot = async (message: string): Promise<string> => {
  if (!apiKey) {
    return 'Gemini API key is missing. Please set VITE_GEMINI_API_KEY and restart the app.';
  }

  try {
    const prompt = `You are CivicBot, an AI assistant for NazarAI, a smart civic issue reporting platform for Indian cities.
Respond in the same language as the user (Hindi, Hinglish, or English) and keep responses concise and helpful.
If complaint details are provided, guide the user on issue type, likely department, and next steps.

User message: ${message}`;

    const response = await generateContentWithFallback(prompt);
    return response.response.text() || 'I could not generate a response right now.';
  } catch (error) {
    console.error('CivicBot error:', error);
    return 'Unable to process your request right now. Please try again.';
  }
};
