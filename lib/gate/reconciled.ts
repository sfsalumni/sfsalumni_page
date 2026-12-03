/** Shared gate / pass rule: only payment-reconciled registrations may enter. */

export type PaymentReconciledInput = {
  paymentStatus: string | null | undefined;
  committeeVerified?: boolean | null;
  /** Combined fee + donation still owed (paise). */
  totalDuePaise: number | null | undefined;
  pendingOfflineProof: boolean;
};

export const GATE_NOT_RECONCILED_MESSAGE =
  'Not reconciled — pending verification or balance due.';

export function isPaymentReconciled(input: PaymentReconciledInput): boolean {
  const due = Math.max(0, Math.floor(Number(input.totalDuePaise) || 0));
  if (due > 0) return false;
  if (input.pendingOfflineProof) return false;
  return input.paymentStatus === 'paid' || input.committeeVerified === true;
}
