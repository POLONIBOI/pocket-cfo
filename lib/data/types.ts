// TS types mirroring PocketCFO_Standalone_Schema.sql.
// Field names preserve the SQL contract so a later Supabase swap is data-source only.

export type IncomeCategory = "sales" | "services" | "grants" | "investments" | "other";
export type ExpenseCategory =
  | "materials"
  | "labor"
  | "rent"
  | "utilities"
  | "marketing"
  | "transport"
  | "equipment"
  | "professional_fees"
  | "stock"
  | "other";

export type InvoiceStatus = "draft" | "sent" | "viewed" | "paid" | "overdue" | "cancelled";
export type QuoteStatus = "draft" | "sent" | "viewed" | "accepted" | "rejected" | "expired";
export type SendMethod = "email" | "whatsapp" | "download";
export type TaxRegime = "standard" | "turnover_tax" | "not_registered";
export type VatStatus = "not_registered" | "voluntary" | "mandatory";
export type SubscriptionTier = "free" | "starter" | "pro";

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  subscriptionTier: SubscriptionTier;
  onboardingCompleted: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  tradingName?: string;
  industry: string;
  description?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  logoUrl?: string;
  brandColor?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankBranchCode?: string;
  defaultPaymentTerms: number;
  invoicePrefix: string;
  quotePrefix: string;
  currency: string;
  totalRevenueYtd: number;
  totalExpensesYtd: number;
  isPrimary: boolean;
  createdAt: string;
}

export interface TaxSettings {
  id: string;
  businessId: string;
  taxRegime: TaxRegime;
  incomeTaxNumber?: string;
  vatStatus: VatStatus;
  vatNumber?: string;
  vatRegisteredDate?: string;
  vatSubmissionFrequency: "monthly" | "bi-monthly";
  turnoverTaxRegistered: boolean;
  financialYearEndMonth: number;
  vatThreshold: number;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  companyName?: string;
  vatNumber?: string;
  address?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  notes?: string;
  totalInvoiced: number;
  totalPaid: number;
  invoiceCount: number;
  lastInvoiceDate?: string;
  isActive: boolean;
  createdAt: string;
}

export interface IncomeEntry {
  id: string;
  businessId: string;
  amount: number;
  amountExclVat?: number;
  vatAmount: number;
  category: IncomeCategory;
  description?: string;
  date: string;
  customerId?: string;
  customerName?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  isRecurring: boolean;
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  businessId: string;
  amount: number;
  amountExclVat?: number;
  vatAmount: number;
  category: ExpenseCategory;
  description?: string;
  date: string;
  vendorName: string;
  receiptUrl?: string;
  hasValidTaxInvoice: boolean;
  isTaxDeductible: boolean;
  deductionPercentage: number;
  isRecurring: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  unit?: string;
  lineTotal: number;
  sortOrder: number;
}

export interface Invoice {
  id: string;
  businessId: string;
  customerId?: string;
  invoiceNumber: string;
  reference?: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerVatNumber?: string;
  notes?: string;
  terms?: string;
  footerNote: string;
  sendMethod?: SendMethod;
  sentAt?: string;
  sentTo?: string;
  viewedAt?: string;
  paidAt?: string;
  paymentMethod?: string;
  paymentReference?: string;
  items: InvoiceItem[];
  createdAt: string;
}

export interface QuoteItem {
  id: string;
  quoteId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  unit?: string;
  lineTotal: number;
  sortOrder: number;
}

export interface Quote {
  id: string;
  businessId: string;
  customerId?: string;
  quoteNumber: string;
  title?: string;
  issueDate: string;
  validUntil: string;
  status: QuoteStatus;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  customerName: string;
  customerEmail?: string;
  notes?: string;
  items: QuoteItem[];
  convertedToInvoiceId?: string;
  createdAt: string;
}

export interface FinancialSummary {
  month: number;
  year: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  invoicesSent: number;
  invoicesPaid: number;
  invoicesOverdue: number;
}

export interface IncubatorConnection {
  id: string;
  organizationName: string;
  organizationSlug: string;
  programName: string;
  connectedAt: string;
  permissions: {
    shareRevenueSummary: boolean;
    shareExpenseSummary: boolean;
    shareProfitSummary: boolean;
    shareInvoiceCount: boolean;
    shareDetailedTransactions: false;
  };
  lastSyncedAt: string;
  isActive: boolean;
}

/* ============================================================
   Maker / profit calculator domain
   Products with embedded materials + labour + packaging,
   fixed costs, production settings, sales log
   ============================================================ */

export interface Material {
  id: string;
  name: string;
  quantity: number;
  unit: string; // "kg", "bag", "unit", etc.
  unitPrice: number;
}

export interface LabourTask {
  id: string;
  name: string;
  timeMinutes: number;
  /** Hourly rate in ZAR. Store per-task so different tasks can have different rates. */
  hourlyRate: number;
}

export interface PackagingItemLine {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

/** Catch-all variable cost line that doesn't fit Materials / Labour / Packaging. */
export interface OtherCostLine {
  id: string;
  name: string;
  amount: number;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  sku?: string;
  description?: string;
  category: string; // e.g. "Blend", "Single Origin", "Cold Brew", "Gift"
  imageColor: "emerald" | "amber" | "coral" | "blue" | "lavender";

  materials: Material[];
  labourTasks: LabourTask[];
  packaging: PackagingItemLine[];
  otherCosts: OtherCostLine[];

  /** Advanced override — when set, treated as the unit cost instead of the computed total. */
  manualTotalCostOverride?: number;

  retailPrice: number;
  wholesalePrice?: number;

  /** Units sold last 30 days — drives weighted GP on dashboard. Updated by Sales. */
  unitsSoldLast30Days: number;

  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FixedCostLine {
  id: string;
  name: string;
  category: "rent" | "utilities" | "salaries" | "subscriptions" | "insurance" | "other";
  monthlyAmount: number;
  isActive: boolean;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  /** Monthly cost in ZAR — wages, stipend, contractor fee. Folded into break-even. */
  monthlyCost: number;
  daysPerMonth: number;
  hoursPerDay: number;
  isActive: boolean;
}

export interface ProductionSettings {
  defaultHourlyRate: number;
  workingDaysPerMonth: number;
  ownerHoursPerDay: number;
  /** Optional owner draw / salary. When set, folded into break-even alongside employee costs. */
  ownerSalary?: number;
  employees: Employee[];
  monthlyProfitTarget: number;
}

export interface Sale {
  id: string;
  productId: string;
  quantity: number;
  date: string;
  unitPrice: number; // snapshot at sale time
  total: number;
  channel: "retail" | "wholesale" | "online" | "market" | "other";
  customerId?: string;
}

export interface AppSeed {
  profile: Profile;
  business: Business;
  taxSettings: TaxSettings;
  customers: Customer[];

  /* Maker profit calculator data */
  products: Product[];
  fixedCosts: FixedCostLine[];
  productionSettings: ProductionSettings;
  sales: Sale[];

  /* Existing accounting / invoicing data (kept as secondary) */
  income: IncomeEntry[];
  expenses: ExpenseEntry[];
  invoices: Invoice[];
  quotes: Quote[];
  financials: FinancialSummary[];
  incubator: IncubatorConnection;
}
