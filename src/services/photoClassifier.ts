const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const AUTH_TOKEN_KEY = 'nazarai_auth_token';

export interface PhotoClassification {
  issueType: string | null;
  department: string | null;
  severity: number;
  /** 0 to 1. */
  confidence: number;
  description: string;
  /** confident: use as is. unsure: a guess to confirm. no_issue: nothing found. unavailable: the photo was never checked. */
  outcome: 'confident' | 'unsure' | 'no_issue' | 'unavailable';
}

const OUTCOMES: Record<string, PhotoClassification['outcome']> = {
  ok: 'confident',
  low_confidence: 'unsure',
  no_issue_found: 'no_issue',
};

const UNAVAILABLE: PhotoClassification = {
  issueType: null, department: null, severity: 5, confidence: 0, description: '', outcome: 'unavailable',
};

/** Asks the backend what a photo shows. Never throws: citizens can always pick the type themselves. */
export async function classifyPhoto(imageUrl: string): Promise<PhotoClassification> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/reports/classify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem(AUTH_TOKEN_KEY) || ''}`,
      },
      body: JSON.stringify({ imageUrl }),
    });
    if (!response.ok) throw new Error(`Photo check failed with status ${response.status}`);

    const { status, ...result } = await response.json();
    return { ...result, outcome: OUTCOMES[status] || 'unavailable' };
  } catch (error) {
    console.error('Photo check error:', error);
    return UNAVAILABLE;
  }
}
