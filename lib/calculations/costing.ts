// Costing pure functions — ported from the original Excel-derived calculator.
// No side effects, no storage — just math. Currency rounded to 2dp.

export interface MaterialInput {
  quantity: number;
  unitPrice: number;
}

export interface LabourTaskInput {
  timeMinutes: number;
  /** Rate per hour. We compute per-minute internally. */
  hourlyRate: number;
}

export interface PackagingItemInput {
  quantity: number;
  unitPrice: number;
}

export interface OtherCostInput {
  amount: number;
}

export interface CostBreakdown {
  materials: number;
  labour: number;
  packaging: number;
  other: number;
  total: number;
  percentages: { materials: number; labour: number; packaging: number; other: number };
}

export interface ProductCostInput {
  materials: MaterialInput[];
  labourTasks: LabourTaskInput[];
  packaging: PackagingItemInput[];
  otherCosts?: OtherCostInput[];
  manualTotalCostOverride?: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calculateMaterialCost(q: number, p: number): number {
  if (q < 0 || p < 0) return 0;
  return round2(q * p);
}

export function calculateTotalMaterialsCost(ms: MaterialInput[]): number {
  if (!ms?.length) return 0;
  return round2(ms.reduce((a, m) => a + calculateMaterialCost(m.quantity, m.unitPrice), 0));
}

export function calculateLabourCost(minutes: number, hourlyRate: number): number {
  if (minutes < 0 || hourlyRate < 0) return 0;
  return round2((minutes / 60) * hourlyRate);
}

export function calculateTotalLabourCost(tasks: LabourTaskInput[]): number {
  if (!tasks?.length) return 0;
  return round2(
    tasks.reduce((a, t) => a + calculateLabourCost(t.timeMinutes, t.hourlyRate), 0),
  );
}

export function calculateTotalPackagingCost(items: PackagingItemInput[]): number {
  if (!items?.length) return 0;
  return round2(
    items.reduce((a, i) => a + calculateMaterialCost(i.quantity, i.unitPrice), 0),
  );
}

export function calculateTotalOtherCosts(items?: OtherCostInput[]): number {
  if (!items?.length) return 0;
  return round2(items.reduce((a, i) => a + Math.max(0, i.amount), 0));
}

export function calculateTotalCost(
  materials: MaterialInput[],
  labour: LabourTaskInput[],
  packaging: PackagingItemInput[],
  other?: OtherCostInput[],
): number {
  return round2(
    calculateTotalMaterialsCost(materials) +
      calculateTotalLabourCost(labour) +
      calculateTotalPackagingCost(packaging) +
      calculateTotalOtherCosts(other),
  );
}

export function calculateProductionTime(labour: LabourTaskInput[]): number {
  if (!labour?.length) return 0;
  return labour.reduce((a, t) => a + Math.max(0, t.timeMinutes), 0);
}

export function formatProductionTime(minutes: number): string {
  if (minutes <= 0) return "0min";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function calculateCostBreakdown(
  materials: MaterialInput[],
  labour: LabourTaskInput[],
  packaging: PackagingItemInput[],
  other?: OtherCostInput[],
): CostBreakdown {
  const m = calculateTotalMaterialsCost(materials);
  const l = calculateTotalLabourCost(labour);
  const p = calculateTotalPackagingCost(packaging);
  const o = calculateTotalOtherCosts(other);
  const total = round2(m + l + p + o);
  const pct = (x: number) => (total > 0 ? round2((x / total) * 100) : 0);
  return {
    materials: m,
    labour: l,
    packaging: p,
    other: o,
    total,
    percentages: { materials: pct(m), labour: pct(l), packaging: pct(p), other: pct(o) },
  };
}

/**
 * Effective unit cost for a product — honors `manualTotalCostOverride` if set,
 * otherwise sums the four cost buckets.
 */
export function getEffectiveProductCost(p: ProductCostInput): number {
  if (typeof p.manualTotalCostOverride === "number" && p.manualTotalCostOverride >= 0) {
    return round2(p.manualTotalCostOverride);
  }
  return calculateTotalCost(p.materials, p.labourTasks, p.packaging, p.otherCosts);
}

/** True if this product's unit cost is overridden (computed buckets ignored). */
export function hasManualCostOverride(p: ProductCostInput): boolean {
  return typeof p.manualTotalCostOverride === "number" && p.manualTotalCostOverride >= 0;
}
