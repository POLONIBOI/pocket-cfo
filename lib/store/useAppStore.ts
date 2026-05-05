"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { generateSeed } from "@/lib/data/seed";
import type {
  AppSeed,
  Business,
  Employee,
  ExpenseEntry,
  FixedCostLine,
  IncomeEntry,
  Invoice,
  Product,
  ProductionSettings,
  Sale,
  TaxSettings,
} from "@/lib/data/types";

const STORE_VERSION = 3;
const STORE_KEY = "pocket-cfo-store-v3";

type AppState = {
  seed: AppSeed;
  isAuthenticated: boolean;

  signIn: () => void;
  signOut: () => void;
  resetDemo: () => void;

  addIncome: (input: Omit<IncomeEntry, "id" | "businessId" | "createdAt">) => IncomeEntry;
  addExpense: (input: Omit<ExpenseEntry, "id" | "businessId" | "createdAt">) => ExpenseEntry;
  createInvoice: (input: Omit<Invoice, "id" | "businessId" | "createdAt" | "amountDue">) => Invoice;
  updateInvoiceStatus: (invoiceId: string, status: Invoice["status"], opts?: { paidAt?: string; viewedAt?: string; sentAt?: string; sendMethod?: Invoice["sendMethod"] }) => void;
  convertQuoteToInvoice: (quoteId: string) => Invoice | null;

  updateIncubatorPermissions: (perms: Partial<AppSeed["incubator"]["permissions"]>) => void;
  disconnectIncubator: () => void;

  /* Maker / profit-calculator actions */
  createProduct: (p: Omit<Product, "id" | "businessId" | "createdAt" | "updatedAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  addFixedCost: (f: Omit<FixedCostLine, "id">) => FixedCostLine;
  updateFixedCost: (id: string, patch: Partial<FixedCostLine>) => void;
  deleteFixedCost: (id: string) => void;

  updateProductionSettings: (patch: Partial<ProductionSettings>) => void;

  updateBusiness: (patch: Partial<Business>) => void;
  updateTaxSettings: (patch: Partial<TaxSettings>) => void;
  setOnboardingCompleted: (value: boolean) => void;

  addEmployee: (e: Omit<Employee, "id">) => Employee;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  removeEmployee: (id: string) => void;

  recordSale: (s: Omit<Sale, "id" | "total">) => Sale;
};

const initialSeed = generateSeed();

function genId(prefix: string) {
  return `${prefix}-live-${Math.random().toString(36).slice(2, 8)}`;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      seed: initialSeed,
      // Demo mode — auth is always true so cold visits to any route work.
      isAuthenticated: true,

      signIn: () => set({ isAuthenticated: true }),
      signOut: () => set({ isAuthenticated: false }),

      resetDemo: () => set({ seed: generateSeed(), isAuthenticated: true }),

      addIncome: (input) => {
        const entry: IncomeEntry = {
          ...input,
          id: genId("inc"),
          businessId: get().seed.business.id,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          seed: { ...s.seed, income: [entry, ...s.seed.income] },
        }));
        return entry;
      },

      addExpense: (input) => {
        const entry: ExpenseEntry = {
          ...input,
          id: genId("exp"),
          businessId: get().seed.business.id,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          seed: { ...s.seed, expenses: [entry, ...s.seed.expenses] },
        }));
        return entry;
      },

      createInvoice: (input) => {
        const inv: Invoice = {
          ...input,
          id: genId("inv"),
          businessId: get().seed.business.id,
          createdAt: new Date().toISOString(),
          amountDue: input.total - input.amountPaid,
        };
        set((s) => ({
          seed: { ...s.seed, invoices: [inv, ...s.seed.invoices] },
        }));
        return inv;
      },

      updateInvoiceStatus: (invoiceId, status, opts) =>
        set((s) => ({
          seed: {
            ...s.seed,
            invoices: s.seed.invoices.map((inv) =>
              inv.id === invoiceId
                ? {
                    ...inv,
                    status,
                    sentAt: opts?.sentAt ?? (status === "sent" ? new Date().toISOString() : inv.sentAt),
                    viewedAt: opts?.viewedAt ?? inv.viewedAt,
                    paidAt: opts?.paidAt ?? (status === "paid" ? new Date().toISOString() : inv.paidAt),
                    amountPaid: status === "paid" ? inv.total : inv.amountPaid,
                    amountDue: status === "paid" ? 0 : inv.amountDue,
                    sendMethod: opts?.sendMethod ?? inv.sendMethod,
                  }
                : inv,
            ),
          },
        })),

      convertQuoteToInvoice: (quoteId) => {
        const q = get().seed.quotes.find((x) => x.id === quoteId);
        if (!q) return null;
        const now = new Date();
        const due = new Date(now.getTime() + 14 * 86400000);
        const invoiceNumber = `${get().seed.business.invoicePrefix}-2026-${String(
          Math.floor(Math.random() * 9000) + 1000,
        )}`;
        const inv: Invoice = {
          id: genId("inv"),
          businessId: get().seed.business.id,
          customerId: q.customerId,
          invoiceNumber,
          issueDate: now.toISOString().slice(0, 10),
          dueDate: due.toISOString().slice(0, 10),
          status: "draft",
          subtotal: q.subtotal,
          vatRate: q.vatRate,
          vatAmount: q.vatAmount,
          discountAmount: 0,
          total: q.total,
          amountPaid: 0,
          amountDue: q.total,
          customerName: q.customerName,
          customerEmail: q.customerEmail,
          footerNote: "Thank you — converted from quote " + q.quoteNumber,
          items: q.items.map((it) => ({
            id: genId("item"),
            invoiceId: "",
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            unit: it.unit,
            lineTotal: it.lineTotal,
            sortOrder: it.sortOrder,
          })),
          createdAt: now.toISOString(),
        };
        set((s) => ({
          seed: {
            ...s.seed,
            invoices: [inv, ...s.seed.invoices],
            quotes: s.seed.quotes.map((x) =>
              x.id === quoteId ? { ...x, convertedToInvoiceId: inv.id, status: "accepted" } : x,
            ),
          },
        }));
        return inv;
      },

      updateIncubatorPermissions: (perms) =>
        set((s) => ({
          seed: {
            ...s.seed,
            incubator: {
              ...s.seed.incubator,
              permissions: { ...s.seed.incubator.permissions, ...perms },
            },
          },
        })),

      disconnectIncubator: () =>
        set((s) => ({
          seed: {
            ...s.seed,
            incubator: { ...s.seed.incubator, isActive: false },
          },
        })),

      createProduct: (input) => {
        const now = new Date().toISOString();
        const product: Product = {
          ...input,
          id: genId("prod"),
          businessId: get().seed.business.id,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ seed: { ...s.seed, products: [product, ...s.seed.products] } }));
        return product;
      },

      updateProduct: (id, patch) =>
        set((s) => ({
          seed: {
            ...s.seed,
            products: s.seed.products.map((p) =>
              p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
            ),
          },
        })),

      deleteProduct: (id) =>
        set((s) => ({
          seed: { ...s.seed, products: s.seed.products.filter((p) => p.id !== id) },
        })),

      addFixedCost: (input) => {
        const fc: FixedCostLine = { ...input, id: genId("fc") };
        set((s) => ({ seed: { ...s.seed, fixedCosts: [...s.seed.fixedCosts, fc] } }));
        return fc;
      },

      updateFixedCost: (id, patch) =>
        set((s) => ({
          seed: {
            ...s.seed,
            fixedCosts: s.seed.fixedCosts.map((f) => (f.id === id ? { ...f, ...patch } : f)),
          },
        })),

      deleteFixedCost: (id) =>
        set((s) => ({
          seed: { ...s.seed, fixedCosts: s.seed.fixedCosts.filter((f) => f.id !== id) },
        })),

      updateProductionSettings: (patch) =>
        set((s) => ({
          seed: {
            ...s.seed,
            productionSettings: { ...s.seed.productionSettings, ...patch },
          },
        })),

      updateBusiness: (patch) =>
        set((s) => ({
          seed: { ...s.seed, business: { ...s.seed.business, ...patch } },
        })),

      updateTaxSettings: (patch) =>
        set((s) => ({
          seed: { ...s.seed, taxSettings: { ...s.seed.taxSettings, ...patch } },
        })),

      setOnboardingCompleted: (value) =>
        set((s) => ({
          seed: {
            ...s.seed,
            profile: { ...s.seed.profile, onboardingCompleted: value },
          },
        })),

      addEmployee: (input) => {
        const employee: Employee = { ...input, id: genId("emp") };
        set((s) => ({
          seed: {
            ...s.seed,
            productionSettings: {
              ...s.seed.productionSettings,
              employees: [...s.seed.productionSettings.employees, employee],
            },
          },
        }));
        return employee;
      },

      updateEmployee: (id, patch) =>
        set((s) => ({
          seed: {
            ...s.seed,
            productionSettings: {
              ...s.seed.productionSettings,
              employees: s.seed.productionSettings.employees.map((e) =>
                e.id === id ? { ...e, ...patch } : e,
              ),
            },
          },
        })),

      removeEmployee: (id) =>
        set((s) => ({
          seed: {
            ...s.seed,
            productionSettings: {
              ...s.seed.productionSettings,
              employees: s.seed.productionSettings.employees.filter((e) => e.id !== id),
            },
          },
        })),

      recordSale: (input) => {
        const sale: Sale = {
          ...input,
          id: genId("sale"),
          total: input.quantity * input.unitPrice,
        };
        set((s) => ({
          seed: {
            ...s.seed,
            sales: [sale, ...s.seed.sales],
            products: s.seed.products.map((p) =>
              p.id === input.productId
                ? { ...p, unitsSoldLast30Days: p.unitsSoldLast30Days + input.quantity }
                : p,
            ),
          },
        }));
        return sale;
      },
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => undefined,
            removeItem: () => undefined,
          };
        }
        return window.localStorage;
      }),
      skipHydration: true,
    },
  ),
);

/* ============================================================
   Selectors
   ============================================================ */

export function selectCurrentMonthIncome(state: AppState): number {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  return state.seed.income
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === month && d.getFullYear() === year;
    })
    .reduce((a, e) => a + e.amount, 0);
}

export function selectCurrentMonthExpenses(state: AppState): number {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  return state.seed.expenses
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === month && d.getFullYear() === year;
    })
    .reduce((a, e) => a + e.amount, 0);
}

export function selectRollingTurnover(state: AppState): number {
  return state.seed.financials.reduce((a, f) => a + f.totalRevenue, 0);
}

export function selectInvoiceById(state: AppState, id: string) {
  return state.seed.invoices.find((i) => i.id === id);
}

export function selectQuoteById(state: AppState, id: string) {
  return state.seed.quotes.find((q) => q.id === id);
}

export function selectCustomerById(state: AppState, id: string) {
  return state.seed.customers.find((c) => c.id === id);
}
