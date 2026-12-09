import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(
  "c:/Users/Nik/Desktop/PUBLIC AI AGENTS/simforge-city/package.json"
);
const puppeteer = require("puppeteer-core");

const browserPaths = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const EDGE = browserPaths.find((p) => fs.existsSync(p));
const OUT_DIR = path.resolve("c:/Users/Nik/Desktop/SwiggyrecipeMCP/scripts/video/captures");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function clickByText(page, textIncludes) {
  return page.evaluate((needle) => {
    const all = Array.from(document.querySelectorAll("button, a, h2, h3, h4, span, div"));
    // Find the deepest element matching textIncludes so we don't click a huge wrapper
    const matches = all.filter((el) => el.textContent && el.textContent.includes(needle));
    const target = matches[matches.length - 1];
    if (target) {
      target.click();
      return true;
    }
    return false;
  }, textIncludes);
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  await page.goto("http://localhost:4000", { waitUntil: "networkidle2" });
  await sleep(700);
  // Dismiss onboarding sheet if visible
  await clickByText(page, "Skip");
  await sleep(700);

  await page.screenshot({ path: path.join(OUT_DIR, "01_home.png") });
  console.log("Captured 01_home.png");

  // Click Creamy Paneer Lababdar card
  await clickByText(page, "Creamy Paneer Lababdar");
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, "02_recipe.png") });
  console.log("Captured 02_recipe.png");

  // Open Stove / Cook Mode
  await clickByText(page, "Start Stove Mode");
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, "03_cook_mode.png") });
  console.log("Captured 03_cook_mode.png");

  // Exit Stove Mode back to Recipe Detail (X button is btns[2]), then open Smart Cart
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    if (btns[2]) btns[2].click();
  });
  await sleep(700);
  await clickByText(page, "Instamart");
  await sleep(1200);
  await page.screenshot({ path: path.join(OUT_DIR, "04_smart_cart.png") });
  console.log("Captured 04_smart_cart.png");

  // Go back to Home, then open Planner tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    if (btns[0]) btns[0].click();
  });
  await sleep(500);
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    if (btns[0]) btns[0].click();
  });
  await sleep(600);
  await clickByText(page, "Planner");
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, "05_planner.png") });
  console.log("Captured 05_planner.png");

  await browser.close();
  console.log("DONE_CAPTURES");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
