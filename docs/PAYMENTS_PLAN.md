# MedNoviAI Payments Plan (Phase 3)

Status: **no payment gateway is integrated.** The booking flow only
records the patient's preference (`pay_at_clinic` or `advance_wallet`)
in appointment notes, and the Phase 3 migration adds an
`appointments.payment_method` column for when the API starts writing it
directly. Nothing is charged in the app today, and the UI says so.

## Why advance payment matters

Advance fee payment reduces no-shows and lets clinics hold slots with
confidence. It should launch only with a real merchant account,
webhook-confirmed payment status, and a refund/cancellation policy.

## Options (Pakistan)

| Option | What it gives | What XICTEK needs |
|---|---|---|
| JazzCash merchant (Payment Gateway / Raast) | Wallet + card acceptance, widely trusted | JazzCash merchant account, business docs (NTN/SECP), integration credentials, sandbox testing |
| Easypaisa merchant (Telenor Microfinance) | Wallet acceptance | Easypaisa merchant account, business verification, API credentials |
| Safepay | Cards + wallets via one API, developer-friendly | Safepay merchant onboarding, KYC, secret keys in env |
| PayFast (APPS) | Cards + bank accounts | PayFast merchant account, integration docs/credentials |

Recommendation: start with **one** aggregator (Safepay or PayFast) for
cards+wallets, or JazzCash merchant if wallet-first is preferred.
Confirm current fees, settlement time and refund support directly with
the provider before committing — do not rely on old blog figures.

## Implementation sketch (when accounts exist)

1. `payments` table: appointment_id, amount, currency (PKR), provider,
   provider_ref, status (`pending|paid|failed|refunded`), timestamps.
   RLS: patient reads own; writes only via service role/webhook.
2. Server route creates a checkout session for the consultation fee;
   never trust amount from the client — read doctor fee server-side.
3. Provider webhook (signature-verified) marks payment paid and
   appointment confirmed; idempotent on provider_ref.
4. Slot hold expiry: unpaid advance bookings release the slot after a
   defined window (e.g. 30 minutes) via scheduled cleanup.
5. Cancellation/refund policy shown before payment; refunds through
   provider dashboard/API with audit log.
6. Secrets in deployment env only (`*_SECRET_KEY`, webhook secret),
   sandbox first, then small live pilot with 1–2 doctors.

## Blockers (user decisions/accounts)

- Choose provider and open merchant account (business documents).
- Decide advance amount policy: full fee vs token amount, refund rules.
- Dedicated support contact for payment disputes.
