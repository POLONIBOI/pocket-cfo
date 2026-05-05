// Deterministic seed — the Busi Abrahams / Salt River Coffee Roastery demo persona.
// Ties back to the CDI Incubator Platform demo for narrative continuity.

import seedrandom from "seedrandom";

import type {
  AppSeed,
  Business,
  Customer,
  Employee,
  ExpenseEntry,
  FinancialSummary,
  FixedCostLine,
  IncomeEntry,
  Invoice,
  InvoiceItem,
  Product,
  ProductionSettings,
  Profile,
  Quote,
  QuoteItem,
  Sale,
  TaxSettings,
  IncubatorConnection,
} from "./types";
import { VAT_RATE } from "@/lib/money";

const SEED = "pocket-cfo-busi-v1";
const NOW = new Date("2026-04-23T10:00:00.000Z");

let rng = seedrandom(SEED);
const randBetween = (min: number, max: number) => min + rng() * (max - min);
const randInt = (min: number, max: number) => Math.floor(randBetween(min, max + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

function id(prefix: string, n: number) {
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

function isoDate(d: Date) {
  return d.toISOString();
}

function dateOnly(d: Date) {
  return d.toISOString().slice(0, 10);
}

function monthsAgo(n: number, anchor = NOW): Date {
  const d = new Date(anchor);
  d.setMonth(d.getMonth() - n);
  return d;
}

function daysAgo(n: number, anchor = NOW): Date {
  const d = new Date(anchor);
  d.setDate(d.getDate() - n);
  return d;
}

export function generateSeed(): AppSeed {
  rng = seedrandom(SEED);

  /* ----- Profile ----- */
  const profile: Profile = {
    id: "user-busi",
    email: "busi@saltrivercoffee.co.za",
    fullName: "Busi Abrahams",
    phone: "+27 73 421 8804",
    subscriptionTier: "starter",
    onboardingCompleted: true,
    lastLoginAt: isoDate(daysAgo(0, NOW)),
    createdAt: isoDate(monthsAgo(14)),
  };

  /* ----- Business ----- */
  const business: Business = {
    id: "biz-srcr",
    ownerId: profile.id,
    name: "Salt River Coffee Roastery",
    tradingName: "Salt River Coffee",
    industry: "Food & Beverage — Coffee Roastery",
    description:
      "Small-batch specialty coffee roastery supplying cafés, offices, and direct customers across Cape Town.",
    email: "hello@saltrivercoffee.co.za",
    phone: "+27 21 447 8822",
    whatsapp: "+27 73 421 8804",
    website: "https://saltrivercoffee.co.za",
    addressLine1: "14 Albert Road",
    city: "Salt River",
    province: "Western Cape",
    postalCode: "7925",
    brandColor: "#3F5A3A",
    bankName: "Capitec Business",
    bankAccountNumber: "**** **** 4412",
    bankBranchCode: "470010",
    defaultPaymentTerms: 14,
    invoicePrefix: "INV",
    quotePrefix: "QUO",
    currency: "ZAR",
    totalRevenueYtd: 0, // filled below
    totalExpensesYtd: 0,
    isPrimary: true,
    createdAt: isoDate(monthsAgo(14)),
  };

  /* ----- Tax settings: voluntary VAT ----- */
  const taxSettings: TaxSettings = {
    id: "tax-001",
    businessId: business.id,
    taxRegime: "standard",
    incomeTaxNumber: "9870234567",
    vatStatus: "voluntary",
    vatNumber: "4100284512",
    vatRegisteredDate: dateOnly(monthsAgo(8)),
    vatSubmissionFrequency: "bi-monthly",
    turnoverTaxRegistered: false,
    financialYearEndMonth: 2,
    vatThreshold: 1_000_000,
  };

  /* ----- Customers ----- */
  const customerSpecs = [
    {
      name: "Rosetta Roasters",
      company: "Rosetta Roasters (Pty) Ltd",
      city: "Cape Town",
      email: "orders@rosettaroasters.co.za",
      phone: "+27 21 555 1010",
      type: "café chain",
    },
    {
      name: "Mama's Table",
      company: "Mama's Table Restaurant",
      city: "Woodstock",
      email: "admin@mamastable.co.za",
      phone: "+27 21 447 9011",
      type: "restaurant",
    },
    {
      name: "The Book Lounge",
      company: "Book Lounge Bookshop",
      city: "Cape Town CBD",
      email: "hello@booklounge.co.za",
      phone: "+27 21 462 2425",
      type: "indie retail",
    },
    {
      name: "Truth Coffee HQ",
      company: "Truth Coffee Roasting",
      city: "Cape Town CBD",
      email: "procurement@truth.coffee",
      phone: "+27 21 200 0440",
      type: "wholesale",
    },
    {
      name: "Salt Hair Studio",
      company: "Salt Hair Studio",
      city: "Sea Point",
      email: "book@salthair.co.za",
      phone: "+27 71 555 2266",
      type: "boutique",
    },
  ];

  const customers: Customer[] = customerSpecs.map((c, i) => ({
    id: id("cust", i + 1),
    businessId: business.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    whatsapp: c.phone,
    companyName: c.company,
    city: c.city,
    province: "Western Cape",
    isActive: true,
    totalInvoiced: 0, // filled after invoices generated
    totalPaid: 0,
    invoiceCount: 0,
    createdAt: isoDate(monthsAgo(randInt(6, 12))),
  }));

  /* ----- Invoices (4 with staged statuses) ----- */
  const invoices: Invoice[] = [];

  function makeInvoice(
    n: number,
    customer: Customer,
    items: { description: string; qty: number; unitPrice: number; unit?: string }[],
    overrides: Partial<Invoice>,
  ): Invoice {
    const invId = id("inv", n);
    const invoiceItems: InvoiceItem[] = items.map((it, i) => ({
      id: id(`${invId}-item`, i + 1),
      invoiceId: invId,
      description: it.description,
      quantity: it.qty,
      unitPrice: it.unitPrice,
      unit: it.unit,
      lineTotal: Math.round(it.qty * it.unitPrice * 100) / 100,
      sortOrder: i,
    }));
    const subtotal = invoiceItems.reduce((a, x) => a + x.lineTotal, 0);
    const vatAmount = Math.round(subtotal * VAT_RATE * 100) / 100;
    const total = Math.round((subtotal + vatAmount) * 100) / 100;
    const issueDate = overrides.issueDate ?? dateOnly(daysAgo(randInt(5, 60)));
    const dueDate = overrides.dueDate ?? dateOnly(
      new Date(new Date(issueDate).getTime() + 14 * 86400000),
    );

    return {
      id: invId,
      businessId: business.id,
      customerId: customer.id,
      invoiceNumber: `${business.invoicePrefix}-2026-${String(n).padStart(4, "0")}`,
      issueDate,
      dueDate,
      status: "draft",
      subtotal,
      vatRate: VAT_RATE * 100,
      vatAmount,
      discountAmount: 0,
      total,
      amountPaid: 0,
      amountDue: total,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      customerAddress: `${customer.city}, ${customer.province ?? ""}`.trim(),
      footerNote: "Thank you for keeping local coffee brewing.",
      items: invoiceItems,
      createdAt: isoDate(new Date(issueDate)),
      ...overrides,
    };
  }

  invoices.push(
    makeInvoice(
      287,
      customers[0], // Rosetta
      [
        { description: "House Blend — 1kg bag (roasted to order)", qty: 20, unitPrice: 345 },
        { description: "Single Origin — Ethiopia Yirgacheffe 250g", qty: 24, unitPrice: 165 },
      ],
      {
        status: "paid",
        issueDate: dateOnly(daysAgo(28)),
        dueDate: dateOnly(daysAgo(14)),
        sentAt: isoDate(daysAgo(28)),
        sentTo: customers[0].email,
        viewedAt: isoDate(daysAgo(27)),
        paidAt: isoDate(daysAgo(12)),
        paymentMethod: "EFT",
        paymentReference: "ROS-APR-2026",
        amountPaid: 0, // filled below
        sendMethod: "email",
      },
    ),
  );
  invoices.push(
    makeInvoice(
      288,
      customers[1], // Mama's Table
      [
        { description: "Espresso Blend — 1kg bag", qty: 12, unitPrice: 320 },
        { description: "Decaf Colombia — 500g bag", qty: 4, unitPrice: 210 },
        { description: "Cold brew concentrate — 1L bottle", qty: 6, unitPrice: 145 },
      ],
      {
        status: "overdue",
        issueDate: dateOnly(daysAgo(32)),
        dueDate: dateOnly(daysAgo(18)),
        sentAt: isoDate(daysAgo(32)),
        sentTo: customers[1].email,
        viewedAt: isoDate(daysAgo(30)),
        sendMethod: "email",
      },
    ),
  );
  invoices.push(
    makeInvoice(
      289,
      customers[2], // Book Lounge
      [
        { description: "House Blend — 500g bag", qty: 8, unitPrice: 185 },
        { description: "Gift card set (3 × 250g)", qty: 2, unitPrice: 520 },
      ],
      {
        status: "viewed",
        issueDate: dateOnly(daysAgo(6)),
        dueDate: dateOnly(daysAgo(-8)),
        sentAt: isoDate(daysAgo(6)),
        sentTo: customers[2].email,
        viewedAt: isoDate(daysAgo(4)),
        sendMethod: "whatsapp",
      },
    ),
  );
  invoices.push(
    makeInvoice(
      290,
      customers[4], // Salt Hair Studio
      [
        { description: "Single Origin — Kenya AA 250g (staff gift)", qty: 6, unitPrice: 175 },
      ],
      {
        status: "draft",
        issueDate: dateOnly(NOW),
        dueDate: dateOnly(daysAgo(-14)),
      },
    ),
  );

  /* Fill amountPaid on paid invoice */
  invoices[0].amountPaid = invoices[0].total;
  invoices[0].amountDue = 0;

  /* Update customer stats */
  invoices.forEach((inv) => {
    const c = customers.find((x) => x.id === inv.customerId);
    if (!c) return;
    c.totalInvoiced += inv.total;
    c.totalPaid += inv.amountPaid;
    c.invoiceCount += 1;
    c.lastInvoiceDate = inv.issueDate;
  });

  /* ----- Quotes (2) ----- */
  const quotes: Quote[] = [];
  const quoteItemsA: QuoteItem[] = [
    {
      id: "q-001-item-1",
      quoteId: "q-001",
      description: "Monthly subscription — Espresso blend 1kg × 12",
      quantity: 12,
      unitPrice: 300,
      lineTotal: 3600,
      sortOrder: 0,
    },
    {
      id: "q-001-item-2",
      quoteId: "q-001",
      description: "Once-off barista training session (2h)",
      quantity: 1,
      unitPrice: 2400,
      lineTotal: 2400,
      sortOrder: 1,
    },
  ];
  const quoteASubtotal = 6000;
  const quoteAVat = Math.round(quoteASubtotal * VAT_RATE * 100) / 100;
  quotes.push({
    id: "q-001",
    businessId: business.id,
    customerId: customers[3].id,
    quoteNumber: "QUO-2026-0041",
    title: "Wholesale partnership — launch month",
    issueDate: dateOnly(daysAgo(9)),
    validUntil: dateOnly(daysAgo(-21)),
    status: "sent",
    subtotal: quoteASubtotal,
    vatRate: VAT_RATE * 100,
    vatAmount: quoteAVat,
    total: quoteASubtotal + quoteAVat,
    customerName: customers[3].name,
    customerEmail: customers[3].email,
    items: quoteItemsA,
    createdAt: isoDate(daysAgo(9)),
  });

  const quoteItemsB: QuoteItem[] = [
    {
      id: "q-002-item-1",
      quoteId: "q-002",
      description: "Corporate event coffee cart — 4h service, 100 guests",
      quantity: 1,
      unitPrice: 8400,
      lineTotal: 8400,
      sortOrder: 0,
    },
  ];
  const quoteBSubtotal = 8400;
  const quoteBVat = Math.round(quoteBSubtotal * VAT_RATE * 100) / 100;
  quotes.push({
    id: "q-002",
    businessId: business.id,
    customerId: customers[1].id,
    quoteNumber: "QUO-2026-0040",
    title: "Private event — coffee cart",
    issueDate: dateOnly(daysAgo(22)),
    validUntil: dateOnly(daysAgo(-8)),
    status: "accepted",
    subtotal: quoteBSubtotal,
    vatRate: VAT_RATE * 100,
    vatAmount: quoteBVat,
    total: quoteBSubtotal + quoteBVat,
    customerName: customers[1].name,
    customerEmail: customers[1].email,
    items: quoteItemsB,
    convertedToInvoiceId: "inv-288",
    createdAt: isoDate(daysAgo(22)),
  });

  /* ----- Income entries this month (mixed categories) ----- */
  const income: IncomeEntry[] = [];

  // Big ones from the paid invoice
  income.push({
    id: id("inc", 1),
    businessId: business.id,
    amount: invoices[0].total,
    amountExclVat: invoices[0].subtotal,
    vatAmount: invoices[0].vatAmount,
    category: "sales",
    description: `Invoice ${invoices[0].invoiceNumber} — ${invoices[0].customerName}`,
    date: invoices[0].paidAt!.slice(0, 10),
    customerId: invoices[0].customerId,
    customerName: invoices[0].customerName,
    invoiceId: invoices[0].id,
    invoiceNumber: invoices[0].invoiceNumber,
    isRecurring: false,
    createdAt: invoices[0].paidAt!,
  });

  // Walk-in sales (~8 smaller cash/card entries)
  for (let i = 0; i < 8; i++) {
    const amt = Math.round(randBetween(420, 2400) * 100) / 100;
    income.push({
      id: id("inc", income.length + 1),
      businessId: business.id,
      amount: amt,
      amountExclVat: Math.round((amt / (1 + VAT_RATE)) * 100) / 100,
      vatAmount: Math.round((amt - amt / (1 + VAT_RATE)) * 100) / 100,
      category: "sales",
      description: pick([
        "Roastery walk-in — retail bags",
        "Saturday market stall",
        "Direct subscription customer",
        "Café retail top-up",
        "Online store order",
      ] as const),
      date: dateOnly(daysAgo(randInt(0, 25))),
      customerName: undefined,
      isRecurring: false,
      createdAt: isoDate(daysAgo(randInt(0, 25))),
    });
  }

  // One grant / other (credit note refund)
  income.push({
    id: id("inc", income.length + 1),
    businessId: business.id,
    amount: 5000,
    amountExclVat: 5000,
    vatAmount: 0,
    category: "grants",
    description: "CDI Access to Finance small-business top-up grant",
    date: dateOnly(daysAgo(14)),
    isRecurring: false,
    createdAt: isoDate(daysAgo(14)),
  });

  /* ----- Expense entries this month ----- */
  const expenseSpecs: Array<{ vendor: string; amt: number; cat: ExpenseEntry["category"]; desc: string; receipt?: boolean }> = [
    { vendor: "Unparallel Trading", amt: 12500, cat: "materials", desc: "Green coffee beans — Ethiopia 30kg", receipt: true },
    { vendor: "Sasol Welkom", amt: 850, cat: "transport", desc: "Delivery fuel (Apr 1-15)" },
    { vendor: "Tafelberg Property Trust", amt: 6800, cat: "rent", desc: "Roastery unit — April" },
    { vendor: "City of Cape Town", amt: 1240, cat: "utilities", desc: "Electricity — April" },
    { vendor: "City of Cape Town", amt: 380, cat: "utilities", desc: "Water & refuse — April" },
    { vendor: "Mailchimp", amt: 220, cat: "marketing", desc: "Newsletter tool subscription" },
    { vendor: "Canva Pro", amt: 185, cat: "marketing", desc: "Design tool subscription" },
    { vendor: "Packworld", amt: 2100, cat: "materials", desc: "Kraft bags + labels (500)", receipt: true },
    { vendor: "Makro Ottery", amt: 640, cat: "stock", desc: "Retail display supplies" },
    { vendor: "SARS eFiling", amt: 0, cat: "professional_fees", desc: "VAT201 submission (no fee)" },
    { vendor: "Accountant Maia van Wyk", amt: 1800, cat: "professional_fees", desc: "Monthly bookkeeping" },
    { vendor: "Uber", amt: 320, cat: "transport", desc: "Customer pickup meeting" },
    { vendor: "Checkers", amt: 280, cat: "stock", desc: "Cleaning + staff supplies", receipt: true },
    { vendor: "Takealot Business", amt: 1450, cat: "equipment", desc: "Scale replacement" },
    { vendor: "Khayelitsha Creative Co-op", amt: 2400, cat: "labor", desc: "Weekend barista — 2 shifts" },
  ];

  const expenses: ExpenseEntry[] = expenseSpecs.map((e, i) => ({
    id: id("exp", i + 1),
    businessId: business.id,
    amount: e.amt,
    amountExclVat: e.amt > 0 ? Math.round((e.amt / (1 + VAT_RATE)) * 100) / 100 : 0,
    vatAmount: e.amt > 0 ? Math.round((e.amt - e.amt / (1 + VAT_RATE)) * 100) / 100 : 0,
    category: e.cat,
    description: e.desc,
    date: dateOnly(daysAgo(randInt(0, 28))),
    vendorName: e.vendor,
    receiptUrl: e.receipt ? `/mock-receipt-${i + 1}.jpg` : undefined,
    hasValidTaxInvoice: e.cat !== "professional_fees" || e.amt > 0,
    isTaxDeductible: true,
    deductionPercentage: 100,
    isRecurring: ["rent", "utilities", "marketing"].includes(e.cat),
    createdAt: isoDate(daysAgo(randInt(0, 28))),
  }));

  /* ----- Financial summaries: 12 months rolling, targeting ~R850k trailing-12 ----- */
  const financials: FinancialSummary[] = [];
  // Profile: steady growth R55k → R72k/month revenue, trending up
  for (let mo = 11; mo >= 0; mo--) {
    const d = monthsAgo(mo);
    // Gradual growth curve
    const monthIndex = 11 - mo;
    const baseRevenue = 55_000 + monthIndex * 1600;
    const wobble = randBetween(-2800, 2800);
    const revenue = Math.round(baseRevenue + wobble);
    const expenseRatio = randBetween(0.68, 0.82);
    const exp = Math.round(revenue * expenseRatio);
    const sent = randInt(5, 12);
    const paid = Math.max(0, sent - randInt(0, 3));
    const overdue = Math.max(0, sent - paid - randInt(0, 2));
    financials.push({
      month: d.getUTCMonth() + 1,
      year: d.getUTCFullYear(),
      totalRevenue: revenue,
      totalExpenses: exp,
      netProfit: revenue - exp,
      invoicesSent: sent,
      invoicesPaid: paid,
      invoicesOverdue: overdue,
    });
  }

  // Normalize trailing-12 to ≈ R850k for the VAT-threshold demo
  const rolling12 = financials.reduce((a, f) => a + f.totalRevenue, 0);
  const targetRolling = 850_000;
  if (rolling12 > 0) {
    const scale = targetRolling / rolling12;
    financials.forEach((f) => {
      f.totalRevenue = Math.round(f.totalRevenue * scale);
      f.totalExpenses = Math.round(f.totalExpenses * scale);
      f.netProfit = f.totalRevenue - f.totalExpenses;
    });
  }

  business.totalRevenueYtd = financials.slice(-4).reduce((a, f) => a + f.totalRevenue, 0);
  business.totalExpensesYtd = financials.slice(-4).reduce((a, f) => a + f.totalExpenses, 0);

  /* ----- Incubator connection — CDI Business Support ----- */
  const incubator: IncubatorConnection = {
    id: "conn-cdi",
    organizationName: "The Craft + Design Institute",
    organizationSlug: "cdi",
    programName: "Business Support",
    connectedAt: isoDate(monthsAgo(3)),
    permissions: {
      shareRevenueSummary: true,
      shareExpenseSummary: true,
      shareProfitSummary: true,
      shareInvoiceCount: true,
      shareDetailedTransactions: false,
    },
    lastSyncedAt: isoDate(daysAgo(1)),
    isActive: true,
  };

  /* ----- Products — the real Pocket CFO hero ----- */
  const HOURLY_RATE = 150;
  const products: Product[] = [
    {
      id: "prod-house-blend",
      businessId: business.id,
      name: "House Blend — 1kg",
      sku: "HB-1KG",
      description: "Signature Salt River blend. Smooth, nutty, crowd-pleaser for cafés.",
      category: "Blend",
      imageColor: "emerald",
      materials: [
        { id: "m1", name: "Green coffee beans (blend)", quantity: 1, unit: "kg", unitPrice: 160 },
        { id: "m2", name: "Kraft bag with valve", quantity: 1, unit: "bag", unitPrice: 4 },
        { id: "m3", name: "Custom label", quantity: 1, unit: "label", unitPrice: 2 },
      ],
      labourTasks: [
        { id: "l1", name: "Roasting", timeMinutes: 8, hourlyRate: HOURLY_RATE },
        { id: "l2", name: "Packing & labelling", timeMinutes: 5, hourlyRate: HOURLY_RATE },
      ],
      packaging: [
        { id: "p1", name: "Box of 12 (prorated)", quantity: 1, unit: "share", unitPrice: 1 },
      ],
      otherCosts: [
        { id: "o1", name: "Card-machine fees (avg)", amount: 2 },
      ],
      retailPrice: 345,
      wholesalePrice: 300,
      unitsSoldLast30Days: 60,
      isActive: true,
      createdAt: isoDate(monthsAgo(8)),
      updatedAt: isoDate(daysAgo(2)),
    },
    {
      id: "prod-ethiopia",
      businessId: business.id,
      name: "Single Origin Ethiopia — 250g",
      sku: "SO-ETH-250",
      description: "Washed Yirgacheffe. Bright, floral, jasmine and bergamot notes.",
      category: "Single Origin",
      imageColor: "amber",
      materials: [
        { id: "m1", name: "Green beans — Ethiopia Yirgacheffe", quantity: 0.25, unit: "kg", unitPrice: 320 },
        { id: "m2", name: "Small kraft bag", quantity: 1, unit: "bag", unitPrice: 3 },
        { id: "m3", name: "Single-origin label", quantity: 1, unit: "label", unitPrice: 1.5 },
      ],
      labourTasks: [
        { id: "l1", name: "Light roast profile", timeMinutes: 10, hourlyRate: HOURLY_RATE },
      ],
      packaging: [
        { id: "p1", name: "Tissue wrap", quantity: 1, unit: "share", unitPrice: 1 },
      ],
      otherCosts: [],
      retailPrice: 165,
      unitsSoldLast30Days: 35,
      isActive: true,
      createdAt: isoDate(monthsAgo(5)),
      updatedAt: isoDate(daysAgo(4)),
    },
    {
      id: "prod-decaf",
      businessId: business.id,
      name: "Decaf Colombia — 500g",
      sku: "DC-COL-500",
      description: "Mountain Water decaf. All the flavour, none of the jitters.",
      category: "Decaf",
      imageColor: "blue",
      materials: [
        { id: "m1", name: "Green beans — Colombia decaf", quantity: 0.5, unit: "kg", unitPrice: 120 },
        { id: "m2", name: "Mid-size bag", quantity: 1, unit: "bag", unitPrice: 3 },
      ],
      labourTasks: [
        { id: "l1", name: "Roast + pack", timeMinutes: 12, hourlyRate: HOURLY_RATE },
      ],
      packaging: [
        { id: "p1", name: "Tissue wrap", quantity: 1, unit: "share", unitPrice: 1 },
      ],
      otherCosts: [],
      retailPrice: 210,
      unitsSoldLast30Days: 12,
      isActive: true,
      createdAt: isoDate(monthsAgo(4)),
      updatedAt: isoDate(daysAgo(10)),
    },
    {
      id: "prod-cold-brew",
      businessId: business.id,
      name: "Cold Brew Concentrate — 1L",
      sku: "CB-1L",
      description: "Slow-steeped 18h. Just add milk or ice. Keeps 14 days refrigerated.",
      category: "Ready-to-drink",
      imageColor: "lavender",
      materials: [
        { id: "m1", name: "Coffee grounds for cold brew", quantity: 0.18, unit: "kg", unitPrice: 220 },
        { id: "m2", name: "Glass bottle 1L", quantity: 1, unit: "bottle", unitPrice: 12 },
        { id: "m3", name: "Printed label", quantity: 1, unit: "label", unitPrice: 2 },
      ],
      labourTasks: [
        { id: "l1", name: "Steeping setup + strain + bottle", timeMinutes: 18, hourlyRate: HOURLY_RATE },
      ],
      packaging: [
        { id: "p1", name: "Carrier sleeve", quantity: 1, unit: "share", unitPrice: 2 },
      ],
      otherCosts: [],
      retailPrice: 145,
      unitsSoldLast30Days: 18,
      isActive: true,
      createdAt: isoDate(monthsAgo(3)),
      updatedAt: isoDate(daysAgo(1)),
    },
    {
      id: "prod-gift-set",
      businessId: business.id,
      name: "Discovery Gift Set (3 × 250g)",
      sku: "GIFT-3X250",
      description: "Three single origins in a branded gift box. Great for first-timers.",
      category: "Gift",
      imageColor: "coral",
      materials: [
        { id: "m1", name: "3 × 250g roasted bags (internal COGS)", quantity: 3, unit: "bag", unitPrice: 85 },
        { id: "m2", name: "Branded gift box", quantity: 1, unit: "box", unitPrice: 25 },
        { id: "m3", name: "Tasting card", quantity: 1, unit: "card", unitPrice: 3 },
      ],
      labourTasks: [
        { id: "l1", name: "Assembly + ribbon", timeMinutes: 10, hourlyRate: HOURLY_RATE },
      ],
      packaging: [
        { id: "p1", name: "Ribbon + tissue", quantity: 1, unit: "share", unitPrice: 5 },
      ],
      otherCosts: [
        { id: "o1", name: "Branded box label printing", amount: 4 },
      ],
      retailPrice: 520,
      unitsSoldLast30Days: 3,
      isActive: true,
      createdAt: isoDate(monthsAgo(2)),
      updatedAt: isoDate(daysAgo(12)),
    },
  ];

  /* ----- Fixed costs — monthly recurring (employee wages live on the Employee list, not here) ----- */
  const fixedCosts: FixedCostLine[] = [
    { id: "fc-rent", name: "Roastery unit — Albert Road", category: "rent", monthlyAmount: 6800, isActive: true },
    { id: "fc-elec", name: "Electricity", category: "utilities", monthlyAmount: 1240, isActive: true },
    { id: "fc-water", name: "Water + refuse", category: "utilities", monthlyAmount: 380, isActive: true },
    { id: "fc-book", name: "Bookkeeper — Maia van Wyk", category: "salaries", monthlyAmount: 1800, isActive: true },
    { id: "fc-ins", name: "Business insurance", category: "insurance", monthlyAmount: 420, isActive: true },
    { id: "fc-phone", name: "Phone + internet", category: "subscriptions", monthlyAmount: 780, isActive: true },
    { id: "fc-mktg", name: "Mailchimp + Canva", category: "subscriptions", monthlyAmount: 405, isActive: true },
  ];

  /* ----- Employees ----- */
  const employees: Employee[] = [
    {
      id: "emp-thandi",
      name: "Thandi Mokoena",
      role: "Weekend barista",
      monthlyCost: 2400,
      daysPerMonth: 8,
      hoursPerDay: 8,
      isActive: true,
    },
  ];

  /* ----- Production settings ----- */
  const productionSettings: ProductionSettings = {
    defaultHourlyRate: HOURLY_RATE,
    workingDaysPerMonth: 22,
    ownerHoursPerDay: 8,
    ownerSalary: 0,
    employees,
    monthlyProfitTarget: 8000,
  };

  /* ----- Sales log — last ~60 days worth, matches unitsSoldLast30Days ----- */
  const sales: Sale[] = [];
  products.forEach((p) => {
    const baseUnits = p.unitsSoldLast30Days;
    // Spread units across ~30 days
    let remaining = baseUnits;
    for (let d = 0; d < 30 && remaining > 0; d++) {
      const qty = Math.min(remaining, Math.max(1, Math.floor(baseUnits / 30) + (d % 3 === 0 ? 1 : 0)));
      if (qty <= 0) continue;
      sales.push({
        id: id("sale", sales.length + 1),
        productId: p.id,
        quantity: qty,
        date: dateOnly(daysAgo(d)),
        unitPrice: p.retailPrice,
        total: qty * p.retailPrice,
        channel: d % 4 === 0 ? "wholesale" : d % 3 === 0 ? "market" : "retail",
      });
      remaining -= qty;
    }
  });

  return {
    profile,
    business,
    taxSettings,
    customers,

    products,
    fixedCosts,
    productionSettings,
    sales,

    income,
    expenses,
    invoices,
    quotes,
    financials,
    incubator,
  };
}
