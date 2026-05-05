// Production capacity pure functions.

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export interface EmployeeHoursInput {
  daysPerMonth: number;
  hoursPerDay: number;
  isActive?: boolean;
}

export interface ProductionCapacity {
  workingDaysPerMonth: number;
  ownerHoursPerDay: number;
  employees: EmployeeHoursInput[];
}

/** Total monthly production hours available across owner + each active employee. */
export function calculateAvailableHours(c: ProductionCapacity): number {
  const owner = Math.max(0, c.workingDaysPerMonth) * Math.max(0, c.ownerHoursPerDay);
  const emp = (c.employees ?? [])
    .filter((e) => e.isActive !== false)
    .reduce(
      (a, e) => a + Math.max(0, e.daysPerMonth) * Math.max(0, e.hoursPerDay),
      0,
    );
  return round2(owner + emp);
}

/** Hours needed to produce `unitsNeeded` of each product. */
export function calculateRequiredHours(
  products: Array<{ productionTimeMinutes: number; unitsNeeded: number }>,
): number {
  if (!products?.length) return 0;
  const minutes = products.reduce(
    (a, p) => a + Math.max(0, p.productionTimeMinutes) * Math.max(0, p.unitsNeeded),
    0,
  );
  return round2(minutes / 60);
}

export function calculateCapacityUtilization(required: number, available: number): number {
  if (available <= 0) return 0;
  return round2((required / available) * 100);
}
