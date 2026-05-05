// Synthetic chart of accounts for the trial-balance demo.
// Maps existing single-entry Pocket CFO data into a slim ledger.

export type AccountSection =
  | "assets"
  | "liabilities"
  | "equity"
  | "income"
  | "expenses";

export type NormalBalance = "dr" | "cr";

/** Stable code used throughout the trial-balance machinery. */
export type AccountCode =
  | "1000"
  | "1100"
  | "2100"
  | "2200"
  | "2210"
  | "3100"
  | "4000"
  | "4100"
  | "4200"
  | "4900"
  | "5000"
  | "5100"
  | "5200"
  | "5210"
  | "5300"
  | "5400"
  | "5500"
  | "5600"
  | "5700"
  | "5900";

export interface Account {
  code: AccountCode;
  name: string;
  section: AccountSection;
  normalBalance: NormalBalance;
  /** Plain-language hint shown in tooltip / drilldown. */
  hint: string;
}

export const CHART_OF_ACCOUNTS: Account[] = [
  // Assets
  {
    code: "1000",
    name: "Cash on hand",
    section: "assets",
    normalBalance: "dr",
    hint: "Money in − money out for the period.",
  },
  {
    code: "1100",
    name: "Accounts receivable",
    section: "assets",
    normalBalance: "dr",
    hint: "What customers still owe you on open invoices.",
  },

  // Liabilities
  {
    code: "2100",
    name: "Deferred revenue",
    section: "liabilities",
    normalBalance: "cr",
    hint: "Mirrors AR — invoiced but not yet recognised under cash basis.",
  },
  {
    code: "2200",
    name: "VAT output (collected)",
    section: "liabilities",
    normalBalance: "cr",
    hint: "VAT you've collected from customers and owe SARS.",
  },
  {
    code: "2210",
    name: "VAT input (paid)",
    section: "liabilities",
    normalBalance: "dr",
    hint: "VAT you've paid suppliers — claimed back from SARS.",
  },

  // Equity
  {
    code: "3100",
    name: "Retained earnings (opening)",
    section: "equity",
    normalBalance: "cr",
    hint: "Profits kept in the business at the start of this period.",
  },

  // Income
  {
    code: "4000",
    name: "Sales revenue",
    section: "income",
    normalBalance: "cr",
    hint: "Cash sales of products and goods (excl. VAT).",
  },
  {
    code: "4100",
    name: "Service revenue",
    section: "income",
    normalBalance: "cr",
    hint: "Cash from services rendered (excl. VAT).",
  },
  {
    code: "4200",
    name: "Grant income",
    section: "income",
    normalBalance: "cr",
    hint: "Grants and subsidies received.",
  },
  {
    code: "4900",
    name: "Other income",
    section: "income",
    normalBalance: "cr",
    hint: "Investments, refunds, miscellaneous.",
  },

  // Expenses
  { code: "5000", name: "Materials", section: "expenses", normalBalance: "dr", hint: "Raw materials used in production." },
  { code: "5100", name: "Labour", section: "expenses", normalBalance: "dr", hint: "Wages and contractor labour." },
  { code: "5200", name: "Rent", section: "expenses", normalBalance: "dr", hint: "Premises rent." },
  { code: "5210", name: "Utilities", section: "expenses", normalBalance: "dr", hint: "Electricity, water, internet, refuse." },
  { code: "5300", name: "Marketing", section: "expenses", normalBalance: "dr", hint: "Promotion, branding, ad spend." },
  { code: "5400", name: "Transport", section: "expenses", normalBalance: "dr", hint: "Delivery fuel, fleet, courier." },
  { code: "5500", name: "Equipment", section: "expenses", normalBalance: "dr", hint: "Tools, machinery, fit-out." },
  { code: "5600", name: "Professional fees", section: "expenses", normalBalance: "dr", hint: "Bookkeeping, legal, consulting." },
  { code: "5700", name: "Stock", section: "expenses", normalBalance: "dr", hint: "Resale stock, retail goods." },
  { code: "5900", name: "Other expenses", section: "expenses", normalBalance: "dr", hint: "Anything that doesn't fit elsewhere." },
];

export const SECTION_ORDER: AccountSection[] = [
  "assets",
  "liabilities",
  "equity",
  "income",
  "expenses",
];

export const SECTION_LABELS: Record<AccountSection, string> = {
  assets: "Assets",
  liabilities: "Liabilities",
  equity: "Equity",
  income: "Income",
  expenses: "Expenses",
};

export function getAccount(code: AccountCode): Account {
  const acc = CHART_OF_ACCOUNTS.find((a) => a.code === code);
  if (!acc) throw new Error(`Unknown account code: ${code}`);
  return acc;
}
