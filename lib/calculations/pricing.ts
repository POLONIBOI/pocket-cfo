// Pricing pure functions — gross profit, margin, markup, suggested retail.

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Factor presets matching the doc's table — clickable in the calculator UI. */
export const FACTOR_PRESETS = [1.0, 1.25, 1.5, 2.0, 3.0] as const;

/** Factor → markup% (e.g. 2.0 → 100%, 1.25 → 25%). */
export function factorToMarkup(factor: number): number {
  if (factor <= 0) return 0;
  return round2((factor - 1) * 100);
}

/** Markup% → factor (e.g. 50% → 1.5, 100% → 2.0). */
export function markupToFactor(markupPercent: number): number {
  return round2(1 + markupPercent / 100);
}

/** retail = cost × factor */
export function calculateRetailFromFactor(costPrice: number, factor: number): number {
  if (costPrice <= 0 || factor <= 0) return 0;
  return round2(costPrice * factor);
}

/** retail − cost */
export function calculateGrossProfit(retailPrice: number, costPrice: number): number {
  return round2(retailPrice - costPrice);
}

/** GP% = (retail − cost) / retail × 100 — sales-based. */
export function calculateGrossProfitPercent(retailPrice: number, costPrice: number): number {
  if (retailPrice <= 0) return 0;
  return round2(((retailPrice - costPrice) / retailPrice) * 100);
}

/** Markup% = (retail − cost) / cost × 100 — cost-based. */
export function calculateMarkupPercent(retailPrice: number, costPrice: number): number {
  if (costPrice <= 0) return 0;
  return round2(((retailPrice - costPrice) / costPrice) * 100);
}

/** retail = cost / (1 − targetGP/100) */
export function calculateRetailFromGP(costPrice: number, targetGPPercent: number): number {
  if (costPrice <= 0 || targetGPPercent <= 0 || targetGPPercent >= 100) return 0;
  return round2(costPrice / (1 - targetGPPercent / 100));
}

/** retail = cost × (1 + targetMarkup/100) */
export function calculateRetailFromMarkup(
  costPrice: number,
  targetMarkupPercent: number,
): number {
  if (costPrice <= 0 || targetMarkupPercent < 0) return 0;
  return round2(costPrice * (1 + targetMarkupPercent / 100));
}

export interface SuggestedPrices {
  minimum: number;     // 15% margin
  recommended: number; // 30% margin
  premium: number;     // 50% margin
}

export function suggestPrice(costPrice: number): SuggestedPrices {
  return {
    minimum: calculateRetailFromGP(costPrice, 15),
    recommended: calculateRetailFromGP(costPrice, 30),
    premium: calculateRetailFromGP(costPrice, 50),
  };
}

/**
 * Cost-plus that allocates a slice of monthly fixed costs into each unit's price floor.
 * Doc Section C5: cost-plus should cover "your costs **and expenses**".
 */
export function calculateRetailFromGPWithFixedCosts(
  unitCost: number,
  fixedCostPerUnit: number,
  targetGPPercent: number,
): number {
  if (targetGPPercent <= 0 || targetGPPercent >= 100) return 0;
  const totalCost = Math.max(0, unitCost) + Math.max(0, fixedCostPerUnit);
  if (totalCost <= 0) return 0;
  return round2(totalCost / (1 - targetGPPercent / 100));
}

/** Same 15/30/50% margin tiers as suggestPrice, but apportioning fixed costs in. */
export function suggestPriceWithFixedCosts(
  unitCost: number,
  fixedCostPerUnit: number,
): SuggestedPrices {
  return {
    minimum: calculateRetailFromGPWithFixedCosts(unitCost, fixedCostPerUnit, 15),
    recommended: calculateRetailFromGPWithFixedCosts(unitCost, fixedCostPerUnit, 30),
    premium: calculateRetailFromGPWithFixedCosts(unitCost, fixedCostPerUnit, 50),
  };
}

export type MarginHealth = "healthy" | "tight" | "unviable";

export function marginHealth(gpPercent: number): MarginHealth {
  if (gpPercent >= 30) return "healthy";
  if (gpPercent >= 15) return "tight";
  return "unviable";
}
