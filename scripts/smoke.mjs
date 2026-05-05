// Playwright smoke for Pocket CFO on port 3001.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";

const ROUTES = [
  "/",
  "/dashboard",
  "/products",
  "/products/prod-house-blend",
  "/products/new",
  "/calculator",
  "/scenarios",
  "/sales",
  "/fixed-costs",
  "/production",
  "/invoices",
  "/invoices/inv-287",
  "/invoices/new",
  "/quotes",
  "/quotes/q-001",
  "/quotes/new",
  "/income",
  "/income/new",
  "/expenses",
  "/expenses/new",
  "/customers",
  "/customers/cust-001",
  "/reports",
  "/tax",
  "/tax/settings",
  "/incubator",
  "/settings",
  "/login",
  "/onboarding",
];

const OUT_DIR = path.resolve("demo-screenshots");
fs.mkdirSync(OUT_DIR, { recursive: true });

const targets = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await context.newPage();

const errors = [];
page.on("pageerror", (err) => errors.push({ type: "pageerror", message: err.message }));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push({ type: "console.error", message: msg.text() });
});

// Clear storage once so the seed is fresh.
await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 15000 });
await page.evaluate(() => localStorage.clear());

let passed = 0;
let failed = 0;

for (const route of targets) {
  const url = `${BASE}${route}`;
  const safeName = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "__");
  const file = path.join(OUT_DIR, `${safeName}.png`);
  errors.length = 0;

  try {
    const res = await page.goto(url, { waitUntil: "networkidle", timeout: 15000 });
    const status = res?.status() ?? 0;
    // Let animations settle before screenshotting.
    await page.waitForTimeout(1100);
    await page.screenshot({ path: file, fullPage: true });

    if (status >= 400) {
      console.log(`✗ ${route.padEnd(32)} HTTP ${status}  → ${file}`);
      failed++;
    } else if (errors.length) {
      console.log(`⚠ ${route.padEnd(32)} HTTP ${status}  (${errors.length} console errors) → ${file}`);
      errors.slice(0, 2).forEach((e) => console.log(`    ${e.type}: ${e.message.split("\n")[0].slice(0, 140)}`));
      passed++;
    } else {
      console.log(`✓ ${route.padEnd(32)} HTTP ${status}  → ${file}`);
      passed++;
    }
  } catch (err) {
    console.log(`✗ ${route.padEnd(32)} ERROR  ${err.message.split("\n")[0]}`);
    failed++;
  }
}

await browser.close();
console.log(`\nDone: ${passed} ok · ${failed} failed · screenshots in ${OUT_DIR}`);
process.exit(failed > 0 ? 1 : 0);
