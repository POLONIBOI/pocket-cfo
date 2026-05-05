// Break-even + viability — weighted GP across products.

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export interface LabourLine {
  monthlyCost: number;
  isActive?: boolean;
}

/**
 * Total monthly labour cost — sum of active employee monthly costs plus
 * an optional owner salary/draw. Should be folded into total fixed costs
 * before computing break-even.
 */
export function aggregateLabourMonthlyCost(
  employees: LabourLine[],
  ownerSalary?: number,
): number {
  const emp = (employees ?? [])
    .filter((e) => e.isActive !== false)
    .reduce((a, e) => a + Math.max(0, e.monthlyCost), 0);
  return round2(emp + Math.max(0, ownerSalary ?? 0));
}

/**
 * Per-unit allocation of monthly fixed costs over projected monthly unit volume.
 * Used by `calculateRetailFromGPWithFixedCosts` to enforce a price floor that
 * also covers expenses, not just unit cost.
 */
export function calculateFixedCostPerUnit(
  totalMonthlyFixedCosts: number,
  projectedMonthlyUnits: number,
): number {
  if (projectedMonthlyUnits <= 0) return 0;
  if (totalMonthlyFixedCosts <= 0) return 0;
  return round2(totalMonthlyFixedCosts / projectedMonthlyUnits);
}

export interface ProductSummary {
  id: string;
  name: string;
  costPrice: number;
  retailPrice: number;
  grossProfitPercent: number;
  unitsSold: number;
}

/** Weighted GP% — weighted by units sold. Equal weights if no sales yet. */
export function calculateWeightedGP(products: ProductSummary[]): number {
  if (!products?.length) return 0;
  const totalUnits = products.reduce((a, p) => a + p.unitsSold, 0);
  if (totalUnits === 0) {
    const avg = products.reduce((a, p) => a + p.grossProfitPercent, 0) / products.length;
    return round2(avg);
  }
  const weighted = products.reduce((a, p) => {
    const w = p.unitsSold / totalUnits;
    return a + p.grossProfitPercent * w;
  }, 0);
  return round2(weighted);
}

/** Revenue-weighted GP (alternative). */
export function calculateRevenueWeightedGP(products: ProductSummary[]): number {
  if (!products?.length) return 0;
  const rev = products.reduce((a, p) => a + p.retailPrice * p.unitsSold, 0);
  if (rev === 0) {
    const avg = products.reduce((a, p) => a + p.grossProfitPercent, 0) / products.length;
    return round2(avg);
  }
  const weighted = products.reduce((a, p) => {
    const w = (p.retailPrice * p.unitsSold) / rev;
    return a + p.grossProfitPercent * w;
  }, 0);
  return round2(weighted);
}

/** Break-even in ZAR = fixed / (weightedGP / 100). */
export function calculateBreakEvenPoint(
  fixedCosts: number,
  weightedGPPercent: number,
): number {
  if (fixedCosts < 0) return 0;
  if (weightedGPPercent <= 0) return Infinity;
  return round2(fixedCosts / (weightedGPPercent / 100));
}

/** Per-product break-even in UNITS from the ZAR target + this product's share. */
export function calculateBreakEvenUnits(
  breakEvenRands: number,
  productRetailPrice: number,
  productSalesPercent: number,
): number {
  if (breakEvenRands <= 0 || productRetailPrice <= 0) return 0;
  if (productSalesPercent <= 0 || productSalesPercent > 100) return 0;
  const revenueForThisProduct = breakEvenRands * (productSalesPercent / 100);
  return Math.ceil(revenueForThisProduct / productRetailPrice);
}

/** Break-even when you want a TARGET profit, not just zero. */
export function calculateBudgetedBEP(
  fixedCosts: number,
  targetProfit: number,
  weightedGPPercent: number,
): number {
  if (weightedGPPercent <= 0) return Infinity;
  const total = Math.max(0, fixedCosts) + Math.max(0, targetProfit);
  return round2(total / (weightedGPPercent / 100));
}

export interface ViabilityAssessment {
  isViable: boolean;
  status: "viable" | "at_risk" | "not_viable";
  salesGap: number;
  hoursGap: number;
  utilizationPercent: number;
  recommendations: string[];
}

export function assessViability(
  currentMonthlySales: number,
  breakEvenPoint: number,
  availableProductionHours: number,
  requiredProductionHours: number,
): ViabilityAssessment {
  const recs: string[] = [];
  const salesGap = breakEvenPoint - currentMonthlySales;
  const hoursGap = requiredProductionHours - availableProductionHours;
  const utilization =
    availableProductionHours > 0
      ? round2((requiredProductionHours / availableProductionHours) * 100)
      : 0;

  const meetsSalesTarget = currentMonthlySales >= breakEvenPoint;
  const hasCapacity = requiredProductionHours <= availableProductionHours;
  const isViable = meetsSalesTarget || (salesGap <= 0 && hasCapacity);

  let status: ViabilityAssessment["status"];
  if (isViable && utilization <= 80) status = "viable";
  else if (salesGap > 0 && salesGap <= breakEvenPoint * 0.2 && utilization <= 100) status = "at_risk";
  else status = "not_viable";

  if (salesGap > 0) {
    recs.push(`Grow monthly sales by R${round2(salesGap).toLocaleString("en-ZA")} to break even.`);
  }
  if (hoursGap > 0) {
    recs.push(`You need ${Math.ceil(hoursGap)} more production hours per month to hit break-even.`);
  }
  if (utilization > 100) {
    recs.push("You're over capacity — bring on help or reduce fixed costs.");
  } else if (utilization > 80) {
    recs.push("Operating near capacity — start planning for a second pair of hands.");
  }
  if (!meetsSalesTarget && hasCapacity) {
    recs.push("You have production headroom — focus on marketing and sales.");
  }
  if (status === "not_viable") {
    recs.push("Review pricing — consider raising margins on slow movers.");
    recs.push("Review fixed costs — find recurring expenses you can cut.");
  }

  return {
    isViable,
    status,
    salesGap: round2(salesGap),
    hoursGap: round2(hoursGap),
    utilizationPercent: utilization,
    recommendations: recs,
  };
}

export interface BreakEvenAnalysis {
  breakEvenRands: number;
  breakEvenByProduct: Array<{
    productId: string;
    productName: string;
    unitsNeeded: number;
    revenueNeeded: number;
  }>;
  totalFixedCosts: number;
  weightedGP: number;
  currentSales: number;
  salesGap: number;
  progressPercent: number;
}

export function performBreakEvenAnalysis(
  products: ProductSummary[],
  fixedCosts: number,
  currentMonthlySales = 0,
): BreakEvenAnalysis {
  const weightedGP = calculateWeightedGP(products);
  const bep = calculateBreakEvenPoint(fixedCosts, weightedGP);

  const totalUnits = products.reduce((a, p) => a + p.unitsSold, 0);

  const byProduct = products.map((p) => {
    const salesPct = totalUnits > 0 ? (p.unitsSold / totalUnits) * 100 : 100 / products.length;
    const units = calculateBreakEvenUnits(bep, p.retailPrice, salesPct);
    return {
      productId: p.id,
      productName: p.name,
      unitsNeeded: units,
      revenueNeeded: round2(units * p.retailPrice),
    };
  });

  const salesGap = Math.max(0, bep - currentMonthlySales);
  const progress =
    bep > 0 ? Math.min(100, round2((currentMonthlySales / bep) * 100)) : 0;

  return {
    breakEvenRands: isFinite(bep) ? bep : 0,
    breakEvenByProduct: byProduct,
    totalFixedCosts: fixedCosts,
    weightedGP,
    currentSales: currentMonthlySales,
    salesGap,
    progressPercent: progress,
  };
}
