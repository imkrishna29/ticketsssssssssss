# Midnight Event — Ticket Booking & Management System

Complete full-stack ticket booking system for **MIDNIGHT EVENT — 31 December 2026**.

- Premium dark customer website (mobile-first)
- Manual UPI payment verification workflow
- Secure admin dashboard (approve / reject / settings / check-in)
- **Complete PNG entry tickets** with embedded QR codes
- WhatsApp Click-to-Chat delivery (admin attaches PNG manually)
- Public ticket verification + staff check-in
- **DEMO MODE** works with zero external services

---

## Quick start (Windows PowerShell) — DEMO

```powershell
Copy-Item .env.example .env
npm install
npm run demo
```

Open:

| Page | URL |
|------|-----|
| Customer site | http://localhost:3000 |
| Admin login | http://localhost:3000/admin/login |

### Default demo admin credentials

| Field | Value |
|-------|--------|
| Email | `krishnasaxena315@gmail.com` |
| Password | `Admin@Midnight2026` |

**Change the password before any public / production deployment.**

macOS / Linux:

```bash
cp .env.example .env
npm install
npm run demo
```

---

## Demo vs production

| Feature | DEMO (`DEMO_MODE=true`) | PRODUCTION (`DEMO_MODE=false`) |
|---------|-------------------------|--------------------------------|
| Database | In-memory (lost on restart) | MongoDB Atlas |
| Admin emails | Logged to server console | Gmail SMTP (App Password) |
| UPI | Manual; admin verifies in bank app | Same (no paid gateway) |
| Ticket PNG + QR | Real PNG files | Real PNG files |
| WhatsApp | Click-to-Chat + PNG download | Same |
| Verification / check-in | Real | Real |

A **DEMO MODE** banner is always shown when demo is active.

Production **does not** silently fall back to demo. Missing required env vars cause startup to exit with a clear error list.

---

## Customer → admin workflow

1. Customer selects a pass, enters name + WhatsApp number.
2. Sees UPI QR / UPI ID and **server-calculated** amount.
3. Pays in any UPI app, then clicks **I HAVE PAID — SUBMIT BOOKING**.
4. Booking is stored as `pending`. Admin gets an email (or console log in demo).
5. Admin logs in, opens the booking, **verifies payment in UPI/bank**, clicks **Approve**.
6. System generates Ticket ID (`MID-2026-000001`), secure QR token, and a **full PNG ticket**.
7. Admin downloads the PNG and uses **Send Ticket on WhatsApp** (prefilled message). Attach the PNG and send.
8. At the gate: scan QR → verification page, or Admin → Check-in with Ticket ID. First check-in marks **USED**.

**Security:** Opening an email review link never approves a booking. Approval is always an authenticated POST with CSRF protection.

---

## Ticket format (PNG)

Tickets are high-resolution **PNG** images generated with:

- Event branding and “OFFICIAL ENTRY PASS”
- Customer name, pass type, quantity/guests, Ticket ID
- Event date (31 December 2026)
- Embedded QR linking to a secure verification URL (opaque token, not personal data)
- Validity note

Rendered via SVG design → `sharp` → PNG (works on Windows and Render when `npm install` completes).

On hosts with ephemeral disks (e.g. Render free tier), ticket PNGs are regenerated from stored tokens if the file is missing after restart.

---

## WhatsApp delivery

Basic flow does **not** require WhatsApp Business API:

1. Approve booking → PNG generated.
2. **Download Ticket PNG**.
3. **Send Ticket on WhatsApp** opens `wa.me` with a prefilled confirmation.
4. Attach the downloaded PNG in the chat and press Send.

Click-to-Chat cannot auto-attach local files. Optional WhatsApp Cloud API is not required and is not enabled by default (Meta Business account + possible charges).

---

## Environment variables

See `.env.example`.

Production (`DEMO_MODE=false`) requires:

- `MONGODB_URI`
- `SESSION_SECRET` (≥ 32 characters)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- `GMAIL_USER` / `GMAIL_APP_PASSWORD`
- `BASE_URL` (public URL of the app)

### Gmail App Password

Google Account → Security → 2-Step Verification → App passwords → generate for Mail.

---

## Deploy on Render

1. Push this repo to GitHub.
2. Render → New Web Service → connect repo.
3. Build: `npm install` · Start: `npm start`
4. Set env vars for production (`DEMO_MODE=false`, Atlas URI, Gmail, `SESSION_SECRET`, `BASE_URL`, admin credentials).
5. Atlas network access: allow `0.0.0.0/0` (or Render IPs).

---

## Security

- Server-side price calculation only
- bcrypt password hashing
- Session cookies (`httpOnly`, `sameSite`)
- CSRF tokens on admin state-changing requests
- Rate limits on booking and login
- Helmet headers
- Indian mobile validation
- Idempotent booking submit
- Opaque ticket tokens in QR codes
- Approval only via authenticated POST (never via email GET link)
- Duplicate approval / ticket generation guards
- Production refuses to start with missing secrets

---

## Project structure

```
server.js      # start here
src/           # backend (all files, no subfolders)
public/        # website + admin UI
```

---

## License

Private / unlicensed — for the Midnight Event organiser.
