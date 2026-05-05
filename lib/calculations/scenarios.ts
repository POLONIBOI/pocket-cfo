// Scenario simulator — what-if for the 6 lever types.

import {
  calculateBreakEvenPoint,
  calculateWeightedGP,
  type ProductSummary,
} from "./breakeven";
import {
  calculateGrossProfit,
  calculateGrossProfitPercent,
} from "./pricing";

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export type ScenarioType =
  | "price"
  | "cost"
  | "volume"
  | "fixed_cost"
  | "staffing"
  | "growth";

export interface ScenarioState {
  totalCost: number;
  retailPrice: number;
  grossProfit: number;
  gpPercent: number;
  breakEvenPoint: number;
  monthlyProfit: number;
}

export interface ScenarioImpact {
  profitChange: number;
  profitChangePercent: number;
  bepChange: number;
  bepChangePercent: number;
  viabilityChange: "improved" | "unchanged" | "worsened";
}

export interface ScenarioResult {
  type: ScenarioType;
  label: string;
  currentState: ScenarioState;
  projectedState: ScenarioState;
  impact: ScenarioImpact;
  insights: string[];
}

function state(
  totalCost: number,
  retailPrice: number,
  fixedCosts: number,
  weightedGP: number,
  unitsSold: number,
): ScenarioState {
  const bep = calculateBreakEvenPoint(fixedCosts, weightedGP);
  const revenue = retailPrice * unitsSold;
  return {
    totalCost: round2(totalCost),
    retailPrice: round2(retailPrice),
    grossProfit: round2(calculateGrossProfit(retailPrice, totalCost)),
    gpPercent: round2(calculateGrossProfitPercent(retailPrice, totalCost)),
    breakEvenPoint: isFinite(bep) ? bep : 0,
    monthlyProfit: round2(revenue - totalCost * unitsSold - fixedCosts),
  };
}

function impact(current: ScenarioState, projected: ScenarioState): ScenarioImpact {
  const pc = projected.monthlyProfit - current.monthlyProfit;
  const pcp = current.monthlyProfit !== 0 ? (pc / Math.abs(current.monthlyProfit)) * 100 : 0;
  const bc = projected.breakEvenPoint - current.breakEvenPoint;
  const bcp = current.breakEvenPoint !== 0 ? (bc / current.breakEvenPoint) * 100 : 0;
  let v: ScenarioImpact["viabilityChange"] = "unchanged";
  if (pc > 0 && bc <= 0) v = "improved";
  else if (pc < 0 || bc > 0) v = "worsened";
  return {
    profitChange: round2(pc),
    profitChangePercent: round2(pcp),
    bepChange: round2(bc),
    bepChangePercent: round2(bcp),
    viabilityChange: v,
  };
}

export interface ProductForScenario {
  id: string;
  name: string;
  costPrice: number;
  retailPrice: number;
  unitsSold: number;
}

function toProductSummary(p: ProductForScenario): ProductSummary {
  return {
    id: p.id,
    name: p.name,
    costPrice: p.costPrice,
    retailPrice: p.retailPrice,
    grossProfitPercent: calculateGrossProfitPercent(p.retailPrice, p.costPrice),
    unitsSold: p.unitsSold,
  };
}

/** Price change — target product's retail price moves. */
export function simulatePriceChange(
  product: ProductForScenario,
  newRetailPrice: number,
  allProducts: ProductForScenario[],
  fixedCosts: number,
): ScenarioResult {
  const currSummaries = allProducts.map(toProductSummary);
  const currWGP = calculateWeightedGP(currSummaries);

  const projectedProducts = allProducts.map((p) =>
    p.id === product.id ? { ...p, retailPrice: newRetailPrice } : p,
  );
  const projSummaries = projectedProducts.map(toProductSummary);
  const projWGP = calculateWeightedGP(projSummaries);

  const current = state(
    product.costPrice,
    product.retailPrice,
    fixedCosts,
    currWGP,
    product.unitsSold,
  );
  const projected = state(
    product.costPrice,
    newRetailPrice,
    fixedCosts,
    projWGP,
    product.unitsSold,
  );

  const insights: string[] = [];
  const delta = newRetailPrice - product.retailPrice;
  const pct = (delta / product.retailPrice) * 100;
  insights.push(
    delta >= 0
      ? `Raising ${product.name} by R${round2(Math.abs(delta))} (${round2(Math.abs(pct))}%) lifts margin to ${projected.gpPercent}%.`
      : `Cutting ${product.name} by R${round2(Math.abs(delta))} (${round2(Math.abs(pct))}%) drops margin to ${projected.gpPercent}%.`,
  );
  const bepDelta = projected.breakEvenPoint - current.breakEvenPoint;
  if (Math.abs(bepDelta) > 100) {
    insights.push(
      bepDelta < 0
        ? `You need R${round2(Math.abs(bepDelta)).toLocaleString("en-ZA")} less in monthly sales to break even.`
        : `You now need R${round2(bepDelta).toLocaleString("en-ZA")} more in monthly sales to break even.`,
    );
  }
  insights.push(
    projected.gpPercent >= 30
      ? "Margin is healthy — well above the 30% rule of thumb for makers."
      : projected.gpPercent >= 15
        ? "Margin is tight — still workable, but leaves no room for surprises."
        : "Margin is unviable — SA makers typically need 30%+ to absorb hidden costs.",
  );

  return {
    type: "price",
    label: `Change ${product.name} to R${round2(newRetailPrice)}`,
    currentState: current,
    projectedState: projected,
    impact: impact(current, projected),
    insights,
  };
}

/** Cost change — e.g. suppliers raise prices by X%. */
export function simulateCostChange(
  product: ProductForScenario,
  percentChange: number,
  allProducts: ProductForScenario[],
  fixedCosts: number,
  affected: "single" | "all" = "single",
): ScenarioResult {
  const scale = 1 + percentChange / 100;
  const currSummaries = allProducts.map(toProductSummary);
  const projectedProducts = allProducts.map((p) =>
    affected === "all" || p.id === product.id ? { ...p, costPrice: p.costPrice * scale } : p,
  );
  const currWGP = calculateWeightedGP(currSummaries);
  const projWGP = calculateWeightedGP(projectedProducts.map(toProductSummary));

  const newCost = product.costPrice * scale;
  const current = state(
    product.costPrice,
    product.retailPrice,
    fixedCosts,
    currWGP,
    product.unitsSold,
  );
  const projected = state(
    newCost,
    product.retailPrice,
    fixedCosts,
    projWGP,
    product.unitsSold,
  );

  const insights: string[] = [];
  insights.push(
    percentChange >= 0
      ? `Materials going up ${round2(percentChange)}% shrinks margin from ${current.gpPercent}% to ${projected.gpPercent}%.`
      : `Materials dropping ${round2(Math.abs(percentChange))}% grows margin from ${current.gpPercent}% to ${projected.gpPercent}%.`,
  );
  if (projected.gpPercent < 15) {
    insights.push("Margin drops below 15% — you'd need to raise prices to stay viable.");
  }

  return {
    type: "cost",
    label:
      affected === "all"
        ? `Materials ${percentChange >= 0 ? "+" : ""}${round2(percentChange)}% across all products`
        : `Materials ${percentChange >= 0 ? "+" : ""}${round2(percentChange)}% on ${product.name}`,
    currentState: current,
    projectedState: projected,
    impact: impact(current, projected),
    insights,
  };
}

/** Volume change — sell X% more / fewer units across the board. */
export function simulateVolumeChange(
  allProducts: ProductForScenario[],
  volumeMultiplier: number,
  fixedCosts: number,
): ScenarioResult {
  const summaries = allProducts.map(toProductSummary);
  const wGP = calculateWeightedGP(summaries);

  const currRevenue = allProducts.reduce((a, p) => a + p.retailPrice * p.unitsSold, 0);
  const currCost = allProducts.reduce((a, p) => a + p.costPrice * p.unitsSold, 0);
  const projRevenue = currRevenue * volumeMultiplier;
  const projCost = currCost * volumeMultiplier;

  const current: ScenarioState = {
    totalCost: round2(currCost),
    retailPrice: 0,
    grossProfit: round2(currRevenue - currCost),
    gpPercent: wGP,
    breakEvenPoint: calculateBreakEvenPoint(fixedCosts, wGP),
    monthlyProfit: round2(currRevenue - currCost - fixedCosts),
  };
  const projected: ScenarioState = {
    totalCost: round2(projCost),
    retailPrice: 0,
    grossProfit: round2(projRevenue - projCost),
    gpPercent: wGP,
    breakEvenPoint: current.breakEvenPoint,
    monthlyProfit: round2(projRevenue - projCost - fixedCosts),
  };

  const pct = (volumeMultiplier - 1) * 100;
  const insights: string[] = [];
  insights.push(
    pct >= 0
      ? `Selling ${round2(pct)}% more units adds R${round2(projected.monthlyProfit - current.monthlyProfit).toLocaleString("en-ZA")} to monthly profit.`
      : `Selling ${round2(Math.abs(pct))}% less drops monthly profit by R${round2(current.monthlyProfit - projected.monthlyProfit).toLocaleString("en-ZA")}.`,
  );

  return {
    type: "volume",
    label: `Volume ${pct >= 0 ? "+" : ""}${round2(pct)}%`,
    currentState: current,
    projectedState: projected,
    impact: impact(current, projected),
    insights,
  };
}

/** Fixed-cost change — e.g. rent goes up R2k. */
export function simulateFixedCostChange(
  allProducts: ProductForScenario[],
  currentFixedCosts: number,
  newFixedCosts: number,
): ScenarioResult {
  const summaries = allProducts.map(toProductSummary);
  const wGP = calculateWeightedGP(summaries);

  const revenue = allProducts.reduce((a, p) => a + p.retailPrice * p.unitsSold, 0);
  const cogs = allProducts.reduce((a, p) => a + p.costPrice * p.unitsSold, 0);

  const current: ScenarioState = {
    totalCost: round2(cogs),
    retailPrice: 0,
    grossProfit: round2(revenue - cogs),
    gpPercent: wGP,
    breakEvenPoint: calculateBreakEvenPoint(currentFixedCosts, wGP),
    monthlyProfit: round2(revenue - cogs - currentFixedCosts),
  };
  const projected: ScenarioState = {
    ...current,
    breakEvenPoint: calculateBreakEvenPoint(newFixedCosts, wGP),
    monthlyProfit: round2(revenue - cogs - newFixedCosts),
  };

  const delta = newFixedCosts - currentFixedCosts;
  const insights: string[] = [];
  insights.push(
    delta >= 0
      ? `Fixed costs +R${round2(delta).toLocaleString("en-ZA")}/mo raise break-even to R${current.breakEvenPoint === 0 ? 0 : projected.breakEvenPoint.toLocaleString("en-ZA")}.`
      : `Fixed costs −R${round2(Math.abs(delta)).toLocaleString("en-ZA")}/mo drop break-even to R${projected.breakEvenPoint.toLocaleString("en-ZA")}.`,
  );

  return {
    type: "fixed_cost",
    label: `Fixed costs ${delta >= 0 ? "+" : ""}R${round2(delta)}`,
    currentState: current,
    projectedState: projected,
    impact: impact(current, projected),
    insights,
  };
}

/** Staffing — add/remove employees (wages become fixed costs). */
export function simulateStaffingChange(
  allProducts: ProductForScenario[],
  currentFixedCosts: number,
  newEmployeeCount: number,
  wagePerEmployee: number,
  currentEmployeeCount = 0,
): ScenarioResult {
  const delta = (newEmployeeCount - currentEmployeeCount) * wagePerEmployee;
  const result = simulateFixedCostChange(
    allProducts,
    currentFixedCosts,
    currentFixedCosts + delta,
  );
  const humans = newEmployeeCount === 1 ? "one person" : `${newEmployeeCount} people`;
  return {
    ...result,
    type: "staffing",
    label: `Staff to ${humans}`,
    insights: [
      newEmployeeCount > currentEmployeeCount
        ? `Hiring adds R${round2(Math.abs(delta)).toLocaleString("en-ZA")}/mo in wages — break-even shifts by R${round2(Math.abs(result.impact.bepChange)).toLocaleString("en-ZA")}.`
        : `Reducing staff saves R${round2(Math.abs(delta)).toLocaleString("en-ZA")}/mo — break-even drops by R${round2(Math.abs(result.impact.bepChange)).toLocaleString("en-ZA")}.`,
      ...result.insights.slice(1),
    ],
  };
}

/** Growth stage — preset transitions with SA-realistic fixed-cost jumps. */
export type GrowthStage = "home_business" | "small_workshop" | "factory";

export const GROWTH_PRESETS: Record<
  GrowthStage,
  { label: string; fixedCosts: number; ownerHoursPerDay: number; employees: number }
> = {
  home_business: { label: "Home business", fixedCosts: 2000, ownerHoursPerDay: 5, employees: 0 },
  small_workshop: { label: "Small workshop", fixedCosts: 18000, ownerHoursPerDay: 8, employees: 2 },
  factory: { label: "Factory", fixedCosts: 80000, ownerHoursPerDay: 8, employees: 10 },
};

export function simulateGrowthStage(
  allProducts: ProductForScenario[],
  currentFixedCosts: number,
  targetStage: GrowthStage,
): ScenarioResult {
  const preset = GROWTH_PRESETS[targetStage];
  const result = simulateFixedCostChange(allProducts, currentFixedCosts, preset.fixedCosts);
  return {
    ...result,
    type: "growth",
    label: `Grow to ${preset.label}`,
    insights: [
      `${preset.label} = R${preset.fixedCosts.toLocaleString("en-ZA")}/mo fixed costs (rent, utilities, wages).`,
      `Break-even moves from R${result.currentState.breakEvenPoint.toLocaleString("en-ZA")} to R${result.projectedState.breakEvenPoint.toLocaleString("en-ZA")}/mo.`,
      preset.employees > 0
        ? `You'll need ~${preset.employees} employees to run it — that's already factored into the fixed-cost preset.`
        : "You'll run this mostly solo.",
    ],
  };
}
