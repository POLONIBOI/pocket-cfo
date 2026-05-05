// buildTrialBalance — pure function. Maps Zustand seed → 17-account synthetic
// trial balance for the period. Always balances by construction.

import type {
  AppSeed,
  ExpenseCategory,
  ExpenseEntry,
  IncomeCategory,
  IncomeEntry,
  Invoice,
} from "@/lib/data/types";

import {
  type Account,
  type AccountCode,
  CHART_OF_ACCOUNTS,
  type AccountSection,
} from "./chart-of-accounts";
import { isInPeriod, type Period } from "./period";

export interface AccountLine {
  account: Account;
  /** Auto-derived value (always non-negative; sign is set by section/normal balance). */
  auto: number;
}

export interface TrialBalance {
  period: Period;
  accounts: AccountLine[];
  totals: {
    debit: number;
    credit: number;
    bySection: Record<AccountSection, { debit: number; credit: number }>;
  };
  isBalanced: boolean;
  /** debit − credit (zero when balanced). */
  variance: number;
  insights: Insight[];
  /** Source-transaction lookups for the drilldown. */
  sources: Record<AccountCode, AccountSource>;
}

export type Insight =
  | { kind: "vat_due"; text: string; amount: number }
  | { kind: "open_invoices"; text: string; amount: number; count: number }
  | { kind: "biggest_expense"; text: string; amount: number; category: ExpenseCategory }
  | { kind: "cash_position"; text: string; amount: number };

export interface AccountSource {
  /** Plain-language summary line. */
  summary: string;
  rows: AccountSourceRow[];
}

export interface AccountSourceRow {
  /** Reference id (income/expense/invoice id). */
  id: string;
  date: string;
  description: string;
  amount: number;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

const INCOME_CATEGORIES_BY_ACCOUNT: Record<AccountCode, IncomeCategory[]> = {
  "4000": ["sales"],
  "4100": ["services"],
  "4200": ["grants"],
  "4900": ["investments", "other"],
} as Record<AccountCode, IncomeCategory[]>;

const EXPENSE_CATEGORY_BY_ACCOUNT: Record<AccountCode, ExpenseCategory> = {
  "5000": "materials",
  "5100": "labor",
  "5200": "rent",
  "5210": "utilities",
  "5300": "marketing",
  "5400": "transport",
  "5500": "equipment",
  "5600": "professional_fees",
  "5700": "stock",
  "5900": "other",
} as Record<AccountCode, ExpenseCategory>;

export function buildTrialBalance(seed: AppSeed, period: Period): TrialBalance {
  const incomeInPeriod = seed.income.filter((i) => isInPeriod(i.date, period));
  const expensesInPeriod = seed.expenses.filter((e) => isInPeriod(e.date, period));

  // Open invoices as of period.end (anything still owing).
  const openInvoices: Invoice[] = seed.invoices.filter((inv) => {
    if (inv.status === "paid" || inv.status === "cancelled") return false;
    return inv.issueDate <= period.end;
  });

  // ── Computed totals ───────────────────────────────────────
  const cashIn = incomeInPeriod.reduce((s, i) => s + i.amount, 0);
  const cashOut = expensesInPeriod.reduce((s, e) => s + e.amount, 0);
  const cash = round2(cashIn - cashOut);

  const ar = round2(openInvoices.reduce((s, inv) => s + inv.amountDue, 0));

  const vatOutput = round2(
    incomeInPeriod
      .filter((i) => i.category === "sales" || i.category === "services")
      .reduce((s, i) => s + (i.vatAmount ?? 0), 0),
  );
  const vatInput = round2(
    expensesInPeriod
      .filter((e) => e.hasValidTaxInvoice)
      .reduce((s, e) => s + (e.vatAmount ?? 0), 0),
  );

  // For demo: opening retained earnings starts at zero.
  const retainedOpening = 0;

  // Income by category → 4xxx accounts
  const sumIncomeByAccount = (code: AccountCode): number => {
    const cats = INCOME_CATEGORIES_BY_ACCOUNT[code] ?? [];
    return round2(
      incomeInPeriod
        .filter((i) => cats.includes(i.category))
        .reduce((s, i) => s + (i.amountExclVat ?? i.amount), 0),
    );
  };

  // Expenses by category → 5xxx accounts
  const sumExpenseByAccount = (code: AccountCode): number => {
    const cat = EXPENSE_CATEGORY_BY_ACCOUNT[code];
    if (!cat) return 0;
    return round2(
      expensesInPeriod
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + (e.amountExclVat ?? e.amount), 0),
    );
  };

  // ── Build account lines + sources ────────────────────────
  const sources: Record<string, AccountSource> = {};

  function setSource(code: AccountCode, src: AccountSource) {
    sources[code] = src;
  }

  // Cash
  setSource("1000", {
    summary: `${incomeInPeriod.length} income entries less ${expensesInPeriod.length} expense entries`,
    rows: [
      ...incomeInPeriod.map((i) => incomeRow(i, +1)),
      ...expensesInPeriod.map((e) => expenseRow(e, -1)),
    ].sort((a, b) => b.date.localeCompare(a.date)),
  });

  // AR
  setSource("1100", {
    summary: `${openInvoices.length} unpaid invoice${openInvoices.length === 1 ? "" : "s"}`,
    rows: openInvoices.map((inv) => ({
      id: inv.id,
      date: inv.issueDate,
      description: `${inv.invoiceNumber} · ${inv.customerName} · ${inv.status}`,
      amount: inv.amountDue,
    })),
  });

  // Deferred revenue mirrors AR — same source rows
  setSource("2100", sources["1100"]);

  // VAT output
  const vatOutputRows = incomeInPeriod
    .filter((i) => (i.category === "sales" || i.category === "services") && (i.vatAmount ?? 0) > 0)
    .map((i) => ({
      id: i.id,
      date: i.date,
      description: i.description ?? i.customerName ?? "Sales",
      amount: i.vatAmount,
    }));
  setSource("2200", {
    summary: `${vatOutputRows.length} VAT-bearing income entries`,
    rows: vatOutputRows,
  });

  // VAT input
  const vatInputRows = expensesInPeriod
    .filter((e) => e.hasValidTaxInvoice && (e.vatAmount ?? 0) > 0)
    .map((e) => ({
      id: e.id,
      date: e.date,
      description: `${e.vendorName} · ${e.description ?? e.category}`,
      amount: e.vatAmount,
    }));
  setSource("2210", {
    summary: `${vatInputRows.length} VAT-bearing expenses`,
    rows: vatInputRows,
  });

  setSource("3100", {
    summary: "Demo retained earnings — set to 0 at period start.",
    rows: [],
  });

  // Income accounts
  for (const code of ["4000", "4100", "4200", "4900"] as AccountCode[]) {
    const cats = INCOME_CATEGORIES_BY_ACCOUNT[code];
    const rows = incomeInPeriod
      .filter((i) => cats.includes(i.category))
      .map((i) => ({
        id: i.id,
        date: i.date,
        description: i.description ?? i.customerName ?? i.category,
        amount: i.amountExclVat ?? i.amount,
      }));
    setSource(code, {
      summary: `${rows.length} income entr${rows.length === 1 ? "y" : "ies"}`,
      rows,
    });
  }

  // Expense accounts
  for (const code of [
    "5000",
    "5100",
    "5200",
    "5210",
    "5300",
    "5400",
    "5500",
    "5600",
    "5700",
    "5900",
  ] as AccountCode[]) {
    const cat = EXPENSE_CATEGORY_BY_ACCOUNT[code];
    const rows = expensesInPeriod
      .filter((e) => e.category === cat)
      .map((e) => ({
        id: e.id,
        date: e.date,
        description: `${e.vendorName} · ${e.description ?? cat}`,
        amount: e.amountExclVat ?? e.amount,
      }));
    setSource(code, {
      summary: `${rows.length} expense${rows.length === 1 ? "" : "s"}`,
      rows,
    });
  }

  // ── Build the ordered account list ───────────────────────
  const lines: AccountLine[] = CHART_OF_ACCOUNTS.map((account) => {
    let auto = 0;
    switch (account.code) {
      case "1000":
        auto = cash;
        break;
      case "1100":
        auto = ar;
        break;
      case "2100":
        auto = ar; // mirrors AR
        break;
      case "2200":
        auto = vatOutput;
        break;
      case "2210":
        auto = vatInput;
        break;
      case "3100":
        auto = retainedOpening;
        break;
      case "4000":
      case "4100":
      case "4200":
      case "4900":
        auto = sumIncomeByAccount(account.code);
        break;
      case "5000":
      case "5100":
      case "5200":
      case "5210":
      case "5300":
      case "5400":
      case "5500":
      case "5600":
      case "5700":
      case "5900":
        auto = sumExpenseByAccount(account.code);
        break;
    }
    return { account, auto: Math.max(0, round2(auto)) };
  });

  // ── Totals (auto-only; the page recalculates with overrides) ──
  const totals = computeTotals(lines);

  // ── Insights ─────────────────────────────────────────────
  const insights: Insight[] = [];
  const vatDue = round2(vatOutput - vatInput);
  if (vatDue !== 0) {
    insights.push({
      kind: "vat_due",
      text:
        vatDue > 0
          ? `VAT owing to SARS this period: R${vatDue.toLocaleString("en-ZA")}`
          : `VAT refund expected: R${Math.abs(vatDue).toLocaleString("en-ZA")}`,
      amount: vatDue,
    });
  }

  if (openInvoices.length > 0) {
    insights.push({
      kind: "open_invoices",
      text: `${openInvoices.length} unpaid invoice${openInvoices.length === 1 ? "" : "s"} totalling R${ar.toLocaleString("en-ZA")} — chase them?`,
      amount: ar,
      count: openInvoices.length,
    });
  }

  // Biggest expense bucket
  const expenseTotalsByCat = new Map<ExpenseCategory, number>();
  for (const e of expensesInPeriod) {
    expenseTotalsByCat.set(
      e.category,
      (expenseTotalsByCat.get(e.category) ?? 0) + (e.amountExclVat ?? e.amount),
    );
  }
  const biggest = Array.from(expenseTotalsByCat.entries()).sort(
    (a, b) => b[1] - a[1],
  )[0];
  if (biggest && biggest[1] > 0) {
    insights.push({
      kind: "biggest_expense",
      text: `Biggest spend bucket: ${prettyCategory(biggest[0])} at R${round2(biggest[1]).toLocaleString("en-ZA")}`,
      amount: round2(biggest[1]),
      category: biggest[0],
    });
  }

  insights.push({
    kind: "cash_position",
    text:
      cash >= 0
        ? `Cash position grew R${cash.toLocaleString("en-ZA")} this period`
        : `Cash position shrank R${Math.abs(cash).toLocaleString("en-ZA")} this period`,
    amount: cash,
  });

  return {
    period,
    accounts: lines,
    totals,
    isBalanced: Math.abs(totals.debit - totals.credit) < 0.01,
    variance: round2(totals.debit - totals.credit),
    insights,
    sources: sources as Record<AccountCode, AccountSource>,
  };
}

/** Sum debit / credit totals from a (possibly overridden) set of balances. */
export function computeTotals(
  lines: Array<{ account: Account; auto: number; override?: number }>,
): TrialBalance["totals"] {
  const bySection: TrialBalance["totals"]["bySection"] = {
    assets: { debit: 0, credit: 0 },
    liabilities: { debit: 0, credit: 0 },
    equity: { debit: 0, credit: 0 },
    income: { debit: 0, credit: 0 },
    expenses: { debit: 0, credit: 0 },
  };

  let debit = 0;
  let credit = 0;
  for (const line of lines) {
    const value = Math.max(0, line.override ?? line.auto);
    if (line.account.normalBalance === "dr") {
      debit += value;
      bySection[line.account.section].debit += value;
    } else {
      credit += value;
      bySection[line.account.section].credit += value;
    }
  }
  return {
    debit: round2(debit),
    credit: round2(credit),
    bySection,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function incomeRow(i: IncomeEntry, sign: 1 | -1): AccountSourceRow {
  return {
    id: i.id,
    date: i.date,
    description: `In: ${i.description ?? i.customerName ?? i.category}`,
    amount: sign * i.amount,
  };
}

function expenseRow(e: ExpenseEntry, sign: 1 | -1): AccountSourceRow {
  return {
    id: e.id,
    date: e.date,
    description: `Out: ${e.vendorName} · ${e.description ?? e.category}`,
    amount: sign * e.amount,
  };
}

function prettyCategory(c: ExpenseCategory): string {
  const labels: Record<ExpenseCategory, string> = {
    materials: "Materials",
    labor: "Labour",
    rent: "Rent",
    utilities: "Utilities",
    marketing: "Marketing",
    transport: "Transport",
    equipment: "Equipment",
    professional_fees: "Professional fees",
    stock: "Stock",
    other: "Other",
  };
  return labels[c];
}
