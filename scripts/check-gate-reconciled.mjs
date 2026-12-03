/**
 * Gate payment-reconciled helper + pass-only guest visibility.
 * Run: node --experimental-strip-types scripts/check-gate-reconciled.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPaymentReconciled } from '../lib/gate/reconciled.ts';

assert.equal(
  isPaymentReconciled({
    paymentStatus: 'paid',
    committeeVerified: false,
    totalDuePaise: 0,
    pendingOfflineProof: false,
  }),
  true,
  'paid + due 0 + no pending → reconciled'
);

assert.equal(
  isPaymentReconciled({
    paymentStatus: 'paid',
    committeeVerified: false,
    totalDuePaise: 0,
    pendingOfflineProof: true,
  }),
  false,
  'paid + pending proof → not reconciled'
);

assert.equal(
  isPaymentReconciled({
    paymentStatus: 'pending',
    committeeVerified: true,
    totalDuePaise: 0,
    pendingOfflineProof: false,
  }),
  true,
  'committee verified + due 0 → reconciled'
);

assert.equal(
  isPaymentReconciled({
    paymentStatus: 'paid',
    committeeVerified: true,
    totalDuePaise: 50000,
    pendingOfflineProof: false,
  }),
  false,
  'due > 0 → not reconciled'
);

assert.equal(
  isPaymentReconciled({
    paymentStatus: 'partial',
    committeeVerified: false,
    totalDuePaise: 0,
    pendingOfflineProof: false,
  }),
  false,
  'partial without committee → not reconciled'
);

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const passSrc = readFileSync(join(root, 'components/member-venue-pass.tsx'), 'utf8');
assert.match(passSrc, /Guests/, 'venue pass labels Guests');
assert.doesNotMatch(
  passSrc,
  /\{\s*!passOnly\s*&&\s*\(\s*<dl[\s\S]*Guests/,
  'Guests facts must not be gated only behind !passOnly'
);
// Facts row (People/Guests) must render in pass-only: either unconditional or passOnly-inclusive
assert.match(
  passSrc,
  /passOnly[\s\S]{0,400}Guests|Guests[\s\S]{0,400}passOnly|facts[\s\S]{0,200}Guests|\[\s*['"]Guests['"]/,
  'pass source exposes Guests in facts'
);

const scanSrc = readFileSync(join(root, 'app/gate/scan/page.tsx'), 'utf8');
assert.match(scanSrc, /total_due_paise/, 'gate scan uses total_due_paise');
assert.match(scanSrc, /guest_count|Guests/, 'gate scan surfaces guests');

console.log('check-gate-reconciled: ok');
