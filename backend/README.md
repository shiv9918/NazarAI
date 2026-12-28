# NazarAI Backend (PostgreSQL Auth)

## Setup

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` and `JWT_SECRET`.
3. Install deps: `npm install`
4. Run migration: `npm run migrate`
5. Start dev server: `npm run dev`

## Auth Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)

## Staff accounts

Anyone can sign up as a citizen. Municipal, department and admin accounts also need the code in `STAFF_SIGNUP_CODE`. While it is empty, new staff accounts cannot be created; existing ones keep working.

Make a code with `openssl rand -hex 16`, share it privately, and change it when someone leaves.

## WhatsApp Reporting (Twilio)

Citizens can submit reports by WhatsApp photo + location text using Twilio webhook integration.

### Required environment variables

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_NUMBER` (example: `whatsapp:+14155238886` for sandbox)
- `GEMINI_API_KEY` (for image issue detection, on WhatsApp and in the web portal)
- `GEMINI_MODEL` (optional, defaults to `gemini-3.8-flash`). Remove it if it is still set to `gemini-2.5-flash`: Google retired that model on December 1, 2026 and sends its requests to a smaller one.

### Twilio setup

1. Open Twilio WhatsApp Sandbox or your approved WhatsApp sender.
2. Set inbound webhook URL to:

`POST /api/whatsapp/webhook`

Example local URL via ngrok:

`https://<ngrok-id>.ngrok-free.app/api/whatsapp/webhook`

3. Every incoming message must carry a valid Twilio signature. The address saved in Twilio has to match the one the backend sees. If real messages are rejected, set `TWILIO_WEBHOOK_URL` to that exact address.
4. Citizen must have their WhatsApp number saved in profile `phone` field in app settings.

### Incoming message format

- Attach one image.
- Include address and coordinates in text, for example:

`Location: MG Road, Bengaluru 12.9756,77.6050`

### What backend does

1. Identifies citizen from WhatsApp phone.
2. Downloads media from Twilio.
3. Uses Gemini vision to detect issue type/severity.
4. Assigns department automatically.
5. Creates a new report in `reports` table so dashboards update.
6. Replies with complaint ID and assignment confirmation on WhatsApp.

## Deploy On Render

This repository includes a root `render.yaml` configured for the backend service.

1. Push code to GitHub.
2. In Render, choose "New" -> "Blueprint" and select your repository.
3. Confirm service settings:
	- Root Directory: `backend`
	- Build Command: `npm install && npm run build`
	- Start Command: `npm run start`
	- Health Check Path: `/api/health`
4. Set environment variables in Render:
	- `DATABASE_URL`: copy the **full Internal Database URL** from your Render PostgreSQL instance when the database and backend are in the same account and region. A hostname such as `dpg-example-a` is valid inside this URL; do not paste only the hostname. For connections from outside that account/region, use the full External Database URL with `sslmode=require`.
	- `JWT_SECRET` (secure random string)
	- `CORS_ORIGINS` (comma-separated frontend URLs)
5. Deploy.

Example `CORS_ORIGINS` value:

`https://your-frontend.onrender.com,http://localhost:3000`

### Troubleshooting startup

Older versions rejected Render internal database URLs because their hostnames do not contain a dot. If logs show `DATABASE_URL looks incomplete` for a full internal URL, deploy the updated backend. A valid internal URL has the form `postgresql://USER:PASSWORD@dpg-example-a/DATABASE` (example placeholders only).

Keep database credentials in Render's environment settings, not in Git. After deploying, check `/api/health` for `"ok": true`. A `No open ports detected` message alongside the configuration error is a consequence of startup failing before the server listens; the server already binds to `0.0.0.0` and Render's `PORT`.

Run the configuration regression tests with `npm test` from `backend/`.
