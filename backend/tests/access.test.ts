import assert from 'node:assert/strict';
import test from 'node:test';

// Settings are read once at import, so set them first. No database connection is made.
process.env.DATABASE_URL ||= 'postgresql://user:password@localhost:5432/nazarai';
process.env.TWILIO_AUTH_TOKEN = '12345';
process.env.TWILIO_WEBHOOK_URL = '';

const { canReadReport, canSignUpAs } = await import('../src/utils/access');
const { requireTwilioSignature, twilioSignature } = await import('../src/utils/twilioSignature');

const report = { citizen_id: 'citizen-1', department: 'pwd' };
const user = (role: any, extra = {}) => ({ id: 'someone', role, department: null, ...extra });

test('citizens can read only their own reports', () => {
  assert.equal(canReadReport(user('citizen', { id: 'citizen-1' }), report), true);
  assert.equal(canReadReport(user('citizen', { id: 'citizen-2' }), report), false);
});

test('officers can read only their own department, including under its older name', () => {
  assert.equal(canReadReport(user('department', { department: 'pwd' }), report), true);
  assert.equal(canReadReport(user('department', { department: 'roads' }), report), true);
  assert.equal(canReadReport(user('department', { department: 'djb' }), report), false);
  assert.equal(canReadReport(user('department'), report), false);
  assert.equal(canReadReport(user('department'), { ...report, department: null }), false);
});

test('city staff can read every report', () => {
  assert.equal(canReadReport(user('municipal'), report), true);
  assert.equal(canReadReport(user('admin'), report), true);
});

test('anyone can sign up as a citizen, but staff roles need the right code', () => {
  assert.equal(canSignUpAs('citizen', undefined, undefined), true);
  for (const role of ['admin', 'municipal', 'department'] as const) {
    assert.equal(canSignUpAs(role, 'right-code', 'right-code'), true);
    assert.equal(canSignUpAs(role, 'wrong-code', 'right-code'), false);
    assert.equal(canSignUpAs(role, undefined, 'right-code'), false);
    // With no code configured, staff sign-up stays closed.
    assert.equal(canSignUpAs(role, '', undefined), false);
    assert.equal(canSignUpAs(role, '', ''), false);
    assert.equal(canSignUpAs(role, 'anything', undefined), false);
  }
});

// The example and expected value from the test suite of Twilio's own Node library.
const example = { CallSid: 'CA1234567890ABCDE', Caller: '+14158675309', Digits: '1234', From: '+14158675309', To: '+18005551212' };
const exampleSignature = 'RSOYDt4T1cUTdK1PDd93/VVr8B8=';

test("signatures match Twilio's published example", () => {
  assert.equal(twilioSignature('12345', 'https://mycompany.com/myapp.php?foo=1&bar=2', example), exampleSignature);
});

function callWebhook(body: Record<string, unknown>, signature?: string) {
  const headers: Record<string, string | undefined> = { host: 'mycompany.com', 'x-twilio-signature': signature };
  const outcome = { passed: false, status: 0 };
  const req: any = { protocol: 'https', originalUrl: '/myapp.php?foo=1&bar=2', body, get: (name: string) => headers[name.toLowerCase()] };
  const res: any = { status(code: number) { outcome.status = code; return this; }, send() { return this; } };
  const realWarn = console.warn;
  console.warn = () => {};
  requireTwilioSignature(req, res, () => { outcome.passed = true; });
  console.warn = realWarn;
  return outcome;
}

test('the webhook accepts a signed message and rejects forged ones', () => {
  assert.deepEqual(callWebhook(example, exampleSignature), { passed: true, status: 0 });
  assert.deepEqual(callWebhook(example), { passed: false, status: 403 });
  assert.deepEqual(callWebhook(example, 'made-up'), { passed: false, status: 403 });
  assert.deepEqual(callWebhook({ ...example, From: '+910000000000' }, exampleSignature), { passed: false, status: 403 });
});
