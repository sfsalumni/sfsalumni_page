# Gate reconciled admit + guest visibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gate admit only payment-reconciled registrations; show Guests/People on alumni pass-only and gate scanner.

**Architecture:** Pure `isPaymentReconciled` in `lib/gate/reconciled.ts`; gate lookup loads pending offline proofs and uses the helper for `confirmed`/`paid`; check-in API rejects non-reconciled; pass-only and scan UI surface guest counts; stats people-on-site uses venue-pass people math.

**Tech Stack:** Next.js 14, TypeScript, Supabase admin client, node assert check scripts (`--experimental-strip-types`)

**Spec:** `docs/superpowers/specs/2026-12-03-gate-reconciled-guest-visibility-design.md`

## Global Constraints

- Reconciled = settled (`paid` OR `core_committee_manually_verified`) AND combined due 0 AND no pending offline proof
- Lookup still returns non-reconciled rows; only admit/check-in is blocked
- Guests = `number_of_guests`; People = attending + guests
- No new DB column; no partial-admit UI in this plan

## Review Focus

- Paid + due 0 + pending proof → not reconciled, admit blocked
- Committee verified + due 0 + no pending → reconciled
- Pass-only mode must show Guests even when QR is verified
- Gate UI must use `total_due_paise` (not `amount_due_paise`)
- Stats people_on_site must count alumnus + guests when checked in

## File map

| File | Responsibility |
|------|----------------|
| `lib/gate/reconciled.ts` | `isPaymentReconciled` |
| `scripts/check-gate-reconciled.mjs` | Truth table + pass-only Guests assert |
| `lib/gate/lookup.ts` | Load pending proof; set confirmed via helper |
| `app/api/gate/check-in/route.ts` | Block non-reconciled admit |
| `app/gate/scan/page.tsx` | Guest emphasis; due field; errors |
| `components/member-venue-pass.tsx` | Guests/People in pass-only; align confirmed |
| `app/api/gate/stats/route.ts` | people_on_site math |

### Task 1: Reconciled helper

**Files:**
- Create: `lib/gate/reconciled.ts`
- Test: `scripts/check-gate-reconciled.mjs`

**Interfaces:**
- Produces: `isPaymentReconciled({ paymentStatus, committeeVerified?, totalDuePaise, pendingOfflineProof }) → boolean`

- [ ] Write failing check script asserting paid+pending→false, paid+due0→true, committee+due0→true, due>0→false
- [ ] Implement helper
- [ ] Run: `node --experimental-strip-types scripts/check-gate-reconciled.mjs` → ok

### Task 2: Gate lookup + check-in enforce

**Files:**
- Modify: `lib/gate/lookup.ts`, `app/api/gate/check-in/route.ts`

- [ ] Lookup loads `offline_payment_proofs` pending for registration; summarize uses helper; expose `total_due_paise`
- [ ] check-in refuses when `!registration.confirmed` with message `Not reconciled — pending verification or balance due.`
- [ ] Extend check script if needed for deny copy constant

### Task 3: Gate scan + member pass UI + stats

**Files:**
- Modify: `app/gate/scan/page.tsx`, `components/member-venue-pass.tsx`, `app/api/gate/stats/route.ts`
- Extend: `scripts/check-gate-reconciled.mjs` (grep pass-only Guests)

- [ ] Scan: Guests large; People secondary; `total_due_paise`; surface API error strings
- [ ] Pass-only: show Guests + People facts; confirmed via helper when possible
- [ ] Stats: people_on_site = sum of (attending?1:0)+guests for checked-in rows
- [ ] Run check script + `npm run type-check`
