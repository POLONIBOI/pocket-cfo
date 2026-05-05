// Money + VAT helpers for Pocket CFO.

export const VAT_RATE = 0.15;
export const VAT_THRESHOLD = 1_000_000; // R1M — will be R2.3M from Apr 2026

export function fmtZAR(amount: number, opts: { showCents?: boolean } = {}): string {
  const rounded = opts.showCents ? amount : Math.round(amount);
  const formatted = rounded.toLocaleString("en-ZA", {
    minimumFractionDigits: opts.showCents ? 2 : 0,
    maximumFractionDigits: opts.showCents ? 2 : 0,
  });
  return `R${formatted}`;
}

export function fmtZARCompact(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) return `R${(amount / 1_000_000).toFixed(2)}M`;
  if (Math.abs(amount) >= 10_000) return `R${Math.round(amount / 1000)}k`;
  if (Math.abs(amount) >= 1_000) return `R${(amount / 1000).toFixed(1)}k`;
  return `R${Math.round(amount)}`;
}

export function fmtNumber(n: number, maxDecimals = 1): string {
  return n.toLocaleString("en-ZA", { maximumFractionDigits: maxDecimals });
}

/** Calculate VAT on a VAT-exclusive amount. */
export function addVat(exclusive: number, rate = VAT_RATE) {
  const vat = Math.round(exclusive * rate * 100) / 100;
  return { exclusive, vat, inclusive: exclusive + vat };
}

/** Extract VAT from a VAT-inclusive amount. */
export function extractVat(inclusive: number, rate = VAT_RATE) {
  const exclusive = Math.round((inclusive / (1 + rate)) * 100) / 100;
  const vat = Math.round((inclusive - exclusive) * 100) / 100;
  return { exclusive, vat, inclusive };
}

export type VatThresholdTone = "safe" | "approaching" | "over";

export function vatThresholdTone(turnover: number, threshold = VAT_THRESHOLD): VatThresholdTone {
  const pct = turnover / threshold;
  if (pct >= 1) return "over";
  if (pct >= 0.7) return "approaching";
  return "safe";
}
