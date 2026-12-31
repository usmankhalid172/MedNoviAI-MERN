# WhatsApp appointment reminders — implementation plan (not built)

Status: **planned only**. Nothing here is implemented yet; it needs a
provider account and a dedicated business number first. Do not register
a personal number for this.

## Why

Pakistan mein email se zyada WhatsApp chalta hai. Appointment reminder
(booking confirmation + day-before + 1-hour-before) no-shows kam karega
aur patients ko reschedule/cancel ka asaan rasta dega.

## Decisions needed from owner

1. **Dedicated SIM/number** for MedNoviAI WhatsApp Business (never a
   personal number).
2. **Provider**: Meta WhatsApp Business Platform (Cloud API) directly,
   or a BSP (e.g. Twilio, 360dialog, local Pakistani providers).
   Cloud API is cheapest per conversation but needs Meta Business
   verification; a BSP is faster to start.
3. **Budget**: per-conversation pricing (utility template messages) +
   BSP fee if any.

## Implementation sketch (once provider + number exist)

1. **Templates** (Meta-approved, utility category, EN + Urdu):
   - `appointment_confirmed` — doctor, date, time, clinic/address
   - `appointment_reminder_24h`
   - `appointment_reminder_1h`
   - `appointment_cancelled` / `appointment_rescheduled`
2. **Data**: `profiles.phone` (E.164, +92…), `whatsapp_opt_in boolean`
   collected at signup/booking; `reminder_log` table (appointment_id,
   template, sent_at, provider_message_id, status) for audit/dedup.
3. **Sending**: server route/cron (Vercel Cron or Supabase pg_cron)
   every 15 min: appointments in next 24h/1h without a log row → send
   template via provider API (server env keys only) → write log.
   Booking confirmation sends immediately from the booking API route.
4. **Replies**: webhook for delivery status + patient replies
   (CONFIRM / CANCEL keywords update appointment status; anything else
   goes to a human inbox — no AI medical advice over WhatsApp).
5. **Compliance**: opt-in required, utility templates only (no
   marketing without separate consent), stop/opt-out handling, no
   medical details beyond appointment logistics in messages.

## Effort estimate

2–4 days of development after provider approval; Meta template/business
verification can take longer and is outside our control.
