// Takes the pictures in docs/screenshots and the example sheet from a running server. usage: node tools/shots.mjs [address] [folder]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const at = process.argv[2] ?? "http://127.0.0.1:5210", out = process.argv[3] ?? "docs/screenshots", browser = await chromium.launch({ channel: process.env.PW_CHANNEL }); mkdirSync(out, { recursive: true });
for (const [size, viewport] of [["", { width: 1280, height: 800 }], ["-phone", { width: 360, height: 740 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: size ? 2 : 1 }); page.on("pageerror", (e) => console.log("ERROR", page.url(), e.message));
  const shot = async (name, path, fullPage = true) => { if (path) await page.goto(path.startsWith("http") ? path : at + path); await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${name}${size}.png`, fullPage }); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) console.log("WIDE", name + size, wide); };
  await shot("home", "/", false);
  if (process.env.ALL) await shot("home-all", "/");
  if (!size || process.env.ALL) for (const n of ["how-it-works", "method", "pricing", ...(process.env.ALL ? ["help", "contact"] : [])]) await shot(n, `/${n}`);
  await page.goto(at); await page.getByRole("button", { name: "Open a sample store" }).first().click(); await page.waitForURL("**/app"); await page.locator(".fills li").first().waitFor(); await shot("fills", null, false);
  const open = page.locator(".fills li", { hasText: "Open" }).first(); await open.locator("a").first().click(); await page.waitForURL("**/app/fills/**"); await page.locator(".tills").waitFor(); const fill = page.url(); await shot("fill");
  if (!size) { const got = page.waitForEvent("download"); await page.getByRole("link", { name: "Print the two prices (PDF)" }).click(); await (await got).saveAs(`${out}/two-prices.pdf`); }
  if (!size || process.env.ALL) for (const n of ["month", "plans", "costs", "price", "history", "add"]) await shot(n, `/app/${n}`);
  if (process.env.ALL) for (const s of ["short", "all"]) await shot(`list-${s}`, `/app?show=${s}&days=7`, false);
  await page.goto(fill); await page.getByRole("button", { name: "Make a link" }).click(); await shot("patient", await page.locator("[data-part=share] code").innerText());
}
await browser.close();
