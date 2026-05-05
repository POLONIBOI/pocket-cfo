// Diagnostic: click each scenario tab, capture pageerrors, report what each panel renders.
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

const errors = [];
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

await page.goto(`${BASE}/scenarios`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);

const TABS = ["Price", "Cost", "Volume", "Fixed costs", "Staffing", "Growth stage"];

for (const name of TABS) {
  errors.length = 0;
  // Click the tab by its visible label
  await page.getByRole("button", { name }).first().click().catch((e) => console.log(`click fail for ${name}: ${e.message}`));
  await page.waitForTimeout(400);

  // Check whether the right-hand result card has content
  const hasResult = await page
    .locator('text=/Projected impact/i')
    .first()
    .isVisible()
    .catch(() => false);
  const hasEmpty = await page
    .locator('text=/Pick a scenario to preview/i')
    .first()
    .isVisible()
    .catch(() => false);

  const snippet = await page.locator("main").innerText().catch(() => "");
  const mainLen = snippet.length;

  console.log(
    `[${name.padEnd(13)}] result=${hasResult ? "YES" : "no "} empty=${hasEmpty ? "YES" : "no "} main.len=${mainLen} errors=${errors.length}`,
  );
  if (errors.length) errors.slice(0, 4).forEach((e) => console.log(`    ${e.split("\n")[0].slice(0, 220)}`));
  await page.screenshot({ path: `demo-screenshots/debug-${name.toLowerCase().replace(/\s+/g, "-")}.png`, fullPage: true });
}

await browser.close();
