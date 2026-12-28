// Checks that a webhook request was really sent by Twilio.
import { createHmac } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { sameSecret } from './access';

// Twilio signs the full webhook URL followed by every form field, sorted by name.
export function twilioSignature(authToken: string, url: string, fields: Record<string, unknown>) {
  const signed = Object.keys(fields).sort().reduce((text, name) => {
    const value = fields[name];
    const values = Array.isArray(value) ? [...new Set(value)].sort() : [value];
    return text + values.map((item) => name + item).join('');
  }, url);
  return createHmac('sha1', authToken).update(signed, 'utf8').digest('base64');
}

// Middleware for the WhatsApp webhook.
export function requireTwilioSignature(req: Request, res: Response, next: NextFunction) {
  if (!env.twilioAuthToken) {
    // Lets the flow be tried locally with curl. In production a missing token must not open the webhook.
    if (process.env.NODE_ENV !== 'production') return next();
    console.error('[WhatsApp] TWILIO_AUTH_TOKEN is not set, so incoming messages are rejected.');
    return res.status(403).send('Forbidden');
  }

  const url = env.twilioWebhookUrl || `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  const given = req.get('X-Twilio-Signature') || '';
  if (sameSecret(given, twilioSignature(env.twilioAuthToken, url, req.body ?? {}))) return next();

  console.warn(`[WhatsApp] Rejected a message without a valid Twilio signature. Checked against ${url}. If real messages are rejected, set TWILIO_WEBHOOK_URL to the exact address saved in Twilio.`);
  return res.status(403).send('Forbidden');
}
