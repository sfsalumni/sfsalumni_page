# Gate check-in: payment-reconciled only + guest visibility — design

**Status:** Approved in conversation (2026-12-03)  
**Audience:** Gate volunteers (`/gate`) and alumni with an event pass (`/event-app`, venue pass)  
**Approach:** Shared “payment reconciled” helper; enforce on admit; show Guests/People on pass-only and gate hit

## Goal

1. **Gate admit** only for **payment-reconciled** registrations (same meaning as the “Paid reconciled” bucket in committee reconciliation exports).
2. **Guest count** is visible to **both** alumni (event/pass app) and gate agents (scanner hit card).

## Definitions

### Payment reconciled

A registration is reconciled when **all** of the following hold:

- Settled: `payment_status === 'paid'` **or** `core_committee_manually_verified === true`
- Combined fee + donation due is `0` (same total used on the venue pass)
- There is **no** pending offline remittance proof (`pending_offline_proof` absent / not awaiting approval)

This matches the spirit of `scripts/_tmp-paid-registrations-report.mjs` (`paid_reconciled`): settled online or committee-cleared, not “proof submitted, still pending verification.”

Zero-due / free attending registrations that are settled with no pending proof count as reconciled.

### Guests vs people

- **Guests** = `number_of_guests` (clamped as today)
- **People** = (alumnus if `attending`) + guests — same math as `venuePassSummary`

## Admission behavior

| Action | Behavior |
|--------|----------|
| Lookup (QR / code) | Always returns the row when found, including non-reconciled, so agents can explain a denial |
| Mark arrived / admit | **Only** if reconciled (and attending rules already in place) |
| Non-reconciled admit | Fail with a clear message, e.g. “Not reconciled — pending verification or balance due” |

Preview / pending verification passes remain invalid for venue entry (existing pass-state messaging stays).

## Guest visibility

### Alumni pass (`MemberVenuePass`, including `pass-only` / event-app)

Always show a compact facts row with at least:

- **Guests**
- **People**

Do **not** hide this block when `mode === 'pass-only'`. Lunch/meals may remain as today where already shown.

### Gate scanner (`/gate/scan`)

On a successful lookup hit:

- Status chip remains loudest (reconciled / paid vs blocked / due)
- **Guests** is a large primary figure; **People** secondary
- Meals / event stay supporting detail

## UI / API fixes included (from testing)

- Gate hit card must use the API’s due field (`total_due_paise`), not the stale `amount_due_paise` name, so unpaid/non-reconciled never shows `₹NaN.00`
- Lookup / admit errors from the API should surface the server message (not only a generic “Lookup failed”) when present
- Stats “people on site” should use alumnus+guests people math when checked in, not `number_of_guests` alone (aligned with venue-pass)

## Architecture

### Shared helper

Add a small pure helper in `lib/gate/reconciled.ts`:

`isPaymentReconciled({ paymentStatus, committeeVerified, totalDuePaise, pendingOfflineProof }) → boolean`

- Gate `summarize` / admit gates use this for `confirmed` / `paid` / `can_admit_*`
- Member pass “verified” / confirmed display stays aligned with the same meaning (no second divergent rule)

Wire `pending_offline_proof` into gate lookup select/summarize if not already present so the helper can evaluate pending remittance.

### Files (expected)

| Area | Touch |
|------|--------|
| Reconciled helper | New or extend existing offline-proof / gate module |
| `lib/gate/lookup.ts` | Reconciled for admit; include pending proof in confirmation |
| `app/api/gate/check-in/route.ts` | Enforce reconciled (or call admit path that does) |
| `app/gate/scan/page.tsx` | Guest emphasis; due field; clearer errors |
| `components/member-venue-pass.tsx` | Show Guests/People in pass-only |
| `app/api/gate/stats/route.ts` | People-on-site count alignment |
| Check script | Assert reconciled truth table + pass-only shows Guests |

### Out of scope

- Partial guest admit UI (backend `admitAtGate` may remain unused by the scan UI for now)
- Offline queue / multi-gate dashboards / per-agent accounts
- New DB column `payment_reconciled`
- Production deploy / `/gate-app` alias (follow-up after implementation)

## Testing

1. **Reconciled** registration → lookup succeeds → Mark arrived succeeds  
2. **Pending offline proof** (or unpaid / due > 0) → lookup succeeds → admit blocked with explicit message  
3. Pass-only venue pass shows **Guests** (and People) next to the QR  
4. Gate hit shows **Guests** prominently  
5. Runnable check script covers reconciled helper cases (paid+pending → false; paid+due0+no pending → true)

## Success criteria

- Gate agents cannot check in non-reconciled alumni  
- Alumni see guest count on the phone pass without leaving pass-only  
- Gate agents see guest count without hunting secondary fields  
- One shared reconciled definition; no CSV upload at the gate  
