import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { detectIssueFromImage } from '../src/services/geminiVision';
import { ISSUE_TYPES, inferIssueTypeFromText, normalizeIssueType } from '../src/utils/issueTypes';
import { assignDepartment } from '../src/utils/reportAssignment';

const realFetch = globalThis.fetch;
const realLog = console.log;
console.log = () => {};
afterEach(() => { globalThis.fetch = realFetch; });
test.after(() => { console.log = realLog; });

type Reply = { status?: number; parts?: unknown[]; networkError?: boolean };
const says = (answer: Record<string, unknown>): Reply => ({ parts: [{ text: JSON.stringify(answer) }] });

// Stand in for Google's API: one reply per call, recording what was asked.
function stubGemini(...replies: Reply[]) {
  const calls: { model: string; url: string; body: any }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const reply = replies[Math.min(calls.length, replies.length - 1)];
    calls.push({ url, model: url.match(/models\/([^:]+):/)![1], body: JSON.parse(String(init.body)) });
    if (reply.networkError) throw new TypeError('fetch failed');
    return new Response(JSON.stringify({ candidates: [{ content: { parts: reply.parts ?? [] } }] }), { status: reply.status ?? 200 });
  }) as typeof fetch;
  return calls;
}

const detect = (extra = {}) => detectIssueFromImage({ imageBase64: 'AAAA', mimeType: 'image/png', geminiApiKey: 'secret-key', geminiModel: 'gemini-3.8-flash', ...extra });
const pothole = { issueType: 'pothole', confidence: 0.93, severity: 8, aiDescription: 'Deep pothole.' };

test('a clear photo is classified with one request', async () => {
  const calls = stubGemini(says(pothole));
  const result = await detect();
  assert.deepEqual([result.issueType, result.severity, result.confidence, result.diagnosticCode], ['pothole', 8, 0.93, 'ok']);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.contents[0].parts[0].inlineData.mimeType, 'image/png');
});

test('the key is sent as a header, never in the address', async () => {
  const calls = stubGemini(says(pothole));
  await detect();
  assert.ok(!calls[0].url.includes('secret-key'));
});

test('Gemini may only answer with types that can be saved and routed', async () => {
  const calls = stubGemini(says(pothole));
  await detect();
  assert.deepEqual(calls[0].body.generationConfig.responseJsonSchema.properties.issueType.enum, [...ISSUE_TYPES, 'unknown']);
  for (const type of ISSUE_TYPES) {
    assert.equal(normalizeIssueType(type), type);
    if (!type.startsWith('park') && !type.startsWith('public')) assert.notEqual(assignDepartment(type), 'administration', type);
  }
});

test('an unsure answer keeps its type and severity, so a person can confirm it', async () => {
  stubGemini(says({ ...pothole, confidence: 0.6 }));
  const result = await detect();
  assert.deepEqual([result.issueType, result.severity, result.diagnosticCode], ['pothole', 8, 'low_confidence']);
});

test('a photo without a civic issue is reported as such', async () => {
  stubGemini(says({ issueType: 'unknown', confidence: 0.95, severity: 1, aiDescription: 'A cat.' }));
  const result = await detect({ reportText: 'pothole here' });
  assert.deepEqual([result.issueType, result.diagnosticCode], ['unknown', 'no_issue_found']);
});

test('confidence given as a percentage is understood', async () => {
  stubGemini(says({ ...pothole, confidence: 92 }));
  assert.equal((await detect()).confidence, 0.92);
});

test('an answer split into parts after a thought is read in full', async () => {
  const text = JSON.stringify(pothole);
  stubGemini({ parts: [{ text: 'Looking {at} the road', thought: true }, { text: text.slice(0, 20) }, { text: text.slice(20) }] });
  assert.equal((await detect()).issueType, 'pothole');
});

for (const [name, first] of Object.entries<Reply>({
  'is retired': { status: 404 },
  'is over quota': { status: 429 },
  'is overloaded': { status: 503 },
  'cannot be reached': { networkError: true },
  'returns nothing readable': { parts: [] },
})) {
  test(`the next model is tried when one ${name}`, async () => {
    const calls = stubGemini(first, says(pothole));
    assert.equal((await detect()).issueType, 'pothole');
    assert.deepEqual(calls.map((call) => call.model), ['gemini-3.8-flash', 'gemini-3.6-flash']);
  });
}

test('a rejected key is not retried and is not blamed on the photo', async () => {
  const calls = stubGemini({ status: 403 });
  const result = await detect();
  assert.deepEqual([result.diagnosticCode, result.geminiStatus, calls.length], ['gemini_access_denied', 403, 1]);
});

test('without an answer from Gemini, the citizen note is used', async () => {
  stubGemini({ status: 429 });
  assert.equal((await detect({ reportText: 'Kachra on the road' })).issueType, 'garbage_overflow');
  const noKey = await detect({ geminiApiKey: undefined, reportText: 'hello' });
  assert.deepEqual([noKey.issueType, noKey.diagnosticCode], ['unknown', 'missing_api_key']);
});

test('text hints match whole words and prefer the specific issue', () => {
  const cases: [string, string | null][] = [
    ['traffic signal not working', 'traffic_signal'],
    ['Tree fallen near water tank', 'fallen_tree'],
    ['hanging wire near drain', 'hanging_wire'],
    ['bijli ka taar gir gaya', 'hanging_wire'],
    ['nal se paani beh raha hai', 'water_leakage'],
    ['street light not working', 'broken_streetlight'],
    ['sadak par gaddha', 'pothole'],
    ['malba on footpath', 'illegal_dumping'],
    ['final notice', null],
    ['', null],
  ];
  for (const [text, expected] of cases) assert.equal(inferIssueTypeFromText(text), expected, text);
});

test('older and loosely written type names still resolve', () => {
  assert.equal(normalizeIssueType('Garbage'), 'garbage_overflow');
  assert.equal(normalizeIssueType('illegal_dump'), 'illegal_dumping');
  assert.equal(normalizeIssueType(' Pothole. '), 'pothole');
  assert.equal(normalizeIssueType('unknown'), null);
  assert.equal(normalizeIssueType(null), null);
});
