# Provider – Lead Generation & Automatic Distribution System

A full-stack Lead Distribution & Real-Time Provider Dashboard built with *Next.js (App Router), **PostgreSQL, and **Prisma ORM*.

## Links
- *Live Demo URL:* https://provider-lead-system-zeta.vercel.app
- *GitHub Repository:* https://github.com/naveencs4302-bot/provider-lead-system.git
- *Admin Test Tools Passkey:* admin123

## Database Setup & Local Installation
1. Clone the repository & run npm install
2. Add DATABASE_URL, WEBHOOK_SECRET, and ADMIN_TEST_KEY in .env
3. Run npx prisma db push
4. Run npm run dev

## API Endpoints
- GET /api/leads: Fetches providers, quotas, allocated leads, and pending leads.
- POST /api/leads: Validates enquiry, blocks duplicate (mobileNumber, serviceType), and atomically distributes lead to 3 providers.
- GET /api/events: Server-Sent Events (SSE) stream for zero-refresh dashboard updates.
- POST /api/subscribe: Creates a pending subscription payment event.
- POST /api/webhook/payment-success: Verifies x-webhook-signature, prevents duplicate webhook execution, and resets quota to 10.
- POST /api/retry: Retries failed email notifications (FAILED -> SENT).

## Architecture & Concurrency
- *Database Integrity*: Composite unique constraints @@unique([mobileNumber, serviceType]) and @@unique([leadId, providerId]) prevent duplicate leads/assignments even under simultaneous requests.
- *Atomic Transactions*: Lead creation, rotation index updates (RotationState), quota increments, and allocation creation run inside a single prisma.$transaction().
- *Webhook Security*: Validates x-webhook-signature against WEBHOOK_SECRET and uses unique eventId tracking for idempotency.
-