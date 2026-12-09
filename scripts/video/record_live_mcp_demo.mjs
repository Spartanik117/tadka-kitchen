import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import { createRequire } from "module";

const require = createRequire(
  "c:/Users/Nik/Desktop/PUBLIC AI AGENTS/simforge-city/package.json"
);
const puppeteer = require("puppeteer-core");
const FFMPEG = "c:/Users/Nik/Desktop/PUBLIC AI AGENTS/simforge-city/node_modules/ffmpeg-static/ffmpeg.exe";

const browserPaths = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const EDGE = browserPaths.find((p) => fs.existsSync(p));

const OUT_DIR = "c:/Users/Nik/Desktop/SwiggyrecipeMCP/video_output";
const ARTIFACT_DIR = "C:/Users/Nik/.gemini/antigravity/brain/f559d9a9-2678-4d46-8b54-2b7ffcfc321a";
fs.mkdirSync(OUT_DIR, { recursive: true });

const LIVE_VIDEO = path.join(OUT_DIR, "Tadka_Live_MCP_Working_Demo_2026.mp4");
const ARTIFACT_LIVE = path.join(ARTIFACT_DIR, "Tadka_Live_MCP_Working_Demo_2026.mp4");

const VW = 390;
const VH = 844;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getBoxAndClick(page, needle) {
  const box = await page.evaluate((txt) => {
    const all = Array.from(document.querySelectorAll("button, a, h2, h3, h4, span, div"));
    const matches = all.filter((el) => el.textContent && el.textContent.includes(txt));
    const target = matches[matches.length - 1];
    if (!target) return null;
    const r = target.getBoundingClientRect();
    return {
      rx: Math.max(0.08, Math.min(0.92, (r.left + r.width / 2) / window.innerWidth)),
      ry: Math.max(0.08, Math.min(0.92, (r.top + r.height / 2) / window.innerHeight)),
    };
  }, needle);
  if (box) {
    await page.mouse.click(box.rx * VW, box.ry * VH);
  }
  return box || { rx: 0.5, ry: 0.5 };
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const appPage = await browser.newPage();
  await appPage.setViewport({ width: VW, height: VH, deviceScaleFactor: 2 });
  await appPage.goto("http://localhost:4000", { waitUntil: "networkidle2", timeout: 30000 });
  await sleep(700);
  await getBoxAndClick(appPage, "Skip");
  await sleep(900);

  const steps = [];
  const recordStep = async (label, title, desc, durationSec, tapTargetText) => {
    const b64 = await appPage.screenshot({ encoding: "base64" });
    let tap = null;
    if (tapTargetText) {
      tap = await getBoxAndClick(appPage, tapTargetText);
    }
    steps.push({
      label,
      title,
      desc,
      durationSec,
      img: `data:image/png;base64,${b64}`,
      tap, // { rx, ry } shown as animated ripple in final 0.7s of this step
    });
  };

  // 1. Home -> tap Creamy Paneer Lababdar
  await recordStep(
    "STEP 01 • RECIPE INTENT",
    "High-intent meal discovery",
    "Users start with a craving — not a grocery list. Every dish maps directly to live Instamart SKUs.",
    3.0,
    "Creamy Paneer Lababdar"
  );
  await sleep(800);

  // 2. Recipe Detail -> tap Instamart button
  await recordStep(
    "STEP 02 • DYNAMIC BASKET SCALING",
    "Servings scale the entire basket",
    "Adjusting portions or richness updates every ingredient quantity and skips Home Pantry staples automatically.",
    3.0,
    "Instamart"
  );
  await sleep(5500);

  // 3. Smart Cart -> tap Choose
  await recordStep(
    "STEP 03 • DARK-STORE INVENTORY SYNC",
    "Live stock, pack math & brand picks",
    "Matches nearest dark-store inventory, computes exact multi-pack counts, and surfaces sponsored Brand Partner SKUs.",
    4.0,
    "Choose"
  );
  await sleep(3200);

  // 4. Choose from Instamart Drawer -> tap Close (X)
  const closeDrawerBox = await appPage.evaluate(() => {
    const btns = Array.from(document.querySelectorAll(".fixed button"));
    const b = btns[0];
    if (!b) return { rx: 0.9, ry: 0.23 };
    const r = b.getBoundingClientRect();
    b.click();
    return { rx: (r.left + r.width / 2) / window.innerWidth, ry: (r.top + r.height / 2) / window.innerHeight };
  });
  steps.push({
    label: "STEP 04 • FULL SKU CHOICE",
    title: "Browse Instamart without leaving",
    desc: "Users swap brands or pack sizes from live dark-store stock — preserving familiar Instamart discovery.",
    durationSec: 3.5,
    img: `data:image/png;base64,${await appPage.screenshot({ encoding: "base64" })}`,
    tap: closeDrawerBox,
  });
  await sleep(700);

  // 5. Push Clean Cart & Checkout
  await recordStep(
    "STEP 05 • ONE-TAP CART REPLACEMENT",
    "Clean cart pushed via MCP",
    "Replaces stale cart items with a clean, recipe-ready basket via update_cart.",
    3.5,
    "Push Clean Cart"
  );
  await sleep(4500);

  // 6. Confirm Instamart Order -> close sheet & go back to Recipe
  const confirmImg = await appPage.screenshot({ encoding: "base64" });
  const closeConfirmBox = await appPage.evaluate(() => {
    const btns = Array.from(document.querySelectorAll(".fixed button"));
    const b = btns[0];
    if (!b) return { rx: 0.9, ry: 0.78 };
    const r = b.getBoundingClientRect();
    b.click();
    return { rx: (r.left + r.width / 2) / window.innerWidth, ry: (r.top + r.height / 2) / window.innerHeight };
  });
  steps.push({
    label: "STEP 06 • DIRECT SWIGGY CHECKOUT",
    title: "Ready to order on Swiggy",
    desc: "4-item basket (₹344) synced live to the user's Swiggy account — checkout in-app or COD.",
    durationSec: 4.0,
    img: `data:image/png;base64,${confirmImg}`,
    tap: closeConfirmBox,
  });
  await sleep(600);

  // Back from Smart Cart to Recipe Detail
  await appPage.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    if (btns[0]) btns[0].click();
  });
  await sleep(700);

  // 7. Recipe Detail -> tap Start Stove Mode
  await recordStep(
    "STEP 07 • POST-PURCHASE RETENTION",
    "Seamless handoff to the kitchen",
    "Once ordered, users jump straight into guided cooking — driving repeat recipe-to-cart sessions.",
    2.8,
    "Start Stove Mode"
  );
  await sleep(900);

  // 8. Stove Mode live screen
  await recordStep(
    "STEP 08 • GUIDED STOVE MODE",
    "Cook like a chef",
    "Built-in step timers, whistle tracking, and SOS fixes complete the end-to-end kitchen loop.",
    4.0,
    null
  );

  // Render 1920x1080 video with larger 440x910 phone mockup + animated tap ripples
  const stagePage = await browser.newPage();
  await stagePage.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  const FPS = 30;
  const totalSec = steps.reduce((a, s) => a + s.durationSec, 0);
  const totalFrames = Math.round(totalSec * FPS);

  const stageHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    body { width:1920px; height:1080px; overflow:hidden; background: radial-gradient(circle at 75% 20%, #FFFDF9 0%, #FDF5EE 65%, #F6EADF 100%); font-family:'Plus Jakarta Sans',sans-serif; color:#18181B; padding:36px 72px; display:flex; flex-direction:column; justify-content:space-between; }
    .serif { font-family:'Fraunces',Georgia,serif; }
    .topbar { display:flex; justify-content:space-between; align-items:center; }
    .pill { display:inline-flex; align-items:center; gap:10px; padding:9px 20px; border-radius:999px; background:#fff; border:1px solid rgba(24,24,27,0.08); font-size:15px; font-weight:700; box-shadow:0 8px 24px rgba(24,24,27,0.05); }
    .split { flex:1; display:flex; align-items:center; justify-content:space-between; gap:72px; max-width:1660px; width:100%; margin:0 auto; }
    .left { flex:1; max-width:780px; }
    .badge { display:inline-block; padding:8px 18px; border-radius:999px; background:#0050FF; color:#fff; font-size:14px; font-weight:800; letter-spacing:0.06em; margin-bottom:18px; }
    .h2 { font-size:64px; font-weight:800; line-height:1.08; margin-bottom:18px; color:#18181B; }
    .desc { font-size:27px; line-height:1.45; color:#3F3F46; font-weight:500; min-height:110px; }

    /* Bigger Phone Mockup: 440 x 910 */
    .phone { width:440px; height:910px; flex-shrink:0; background:#18181B; border-radius:56px; padding:14px; box-shadow:0 40px 90px rgba(24,24,27,0.24); position:relative; }
    .screen { width:100%; height:100%; border-radius:44px; overflow:hidden; background:#FDF5EE; position:relative; }
    .screen img { width:100%; height:100%; object-fit:cover; object-position:top; display:block; }

    /* Touch Feedback Indicator */
    #touch-ring {
      position:absolute; width:44px; height:44px; border-radius:50%;
      transform:translate(-50%, -50%) scale(1);
      background:rgba(255,82,0,0.34); border:3px solid #FF5200;
      box-shadow:0 0 0 10px rgba(255,82,0,0.16);
      pointer-events:none; opacity:0; z-index:40;
    }
    #touch-ripple {
      position:absolute; width:44px; height:44px; border-radius:50%;
      transform:translate(-50%, -50%) scale(1);
      border:3px solid rgba(255,82,0,0.7);
      pointer-events:none; opacity:0; z-index:39;
    }
  </style></head><body>
    <div class="topbar">
      <div class="pill" style="padding:8px 18px 8px 10px;">
        <span style="width:28px;height:28px;border-radius:9px;background:#FF5200;display:inline-flex;align-items:center;justify-content:center;color:#fff;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
        </span>
        <span>Tadka</span>
      </div>
      <div class="pill"><span style="width:10px;height:10px;border-radius:50%;background:#10B981;"></span>LIVE MCP WORKING DEMO</div>
    </div>
    <div class="split">
      <div class="left">
        <div id="step-badge" class="badge">LIVE DEMO</div>
        <h2 id="step-title" class="h2 serif">Pick any dish</h2>
        <p id="step-desc" class="desc"></p>
      </div>
      <div class="phone">
        <div class="screen">
          <img id="step-img" />
          <div id="touch-ring"></div>
          <div id="touch-ripple"></div>
        </div>
      </div>
    </div>
    <div style="font-size:14px;font-weight:700;color:#64748B;">Live localhost:4000 → mcp.swiggy.com/im</div>
    <script>
      const STEPS = ${JSON.stringify(steps)};
      window.setFrame = function(t) {
        let acc = 0;
        let cur = STEPS[STEPS.length - 1];
        let localT = 0;
        for (const s of STEPS) {
          if (t < acc + s.durationSec) { cur = s; localT = t - acc; break; }
          acc += s.durationSec;
        }
        document.getElementById("step-badge").textContent = cur.label;
        document.getElementById("step-title").textContent = cur.title;
        document.getElementById("step-desc").textContent = cur.desc;
        const img = document.getElementById("step-img");
        if (img.src !== cur.img) img.src = cur.img;

        const ring = document.getElementById("touch-ring");
        const rip = document.getElementById("touch-ripple");
        const tapWindow = 0.75;
        const rem = cur.durationSec - localT;
        if (cur.tap && rem <= tapWindow) {
          const p = 1 - Math.max(0, rem) / tapWindow; // 0 -> 1 during tap
          const px = (cur.tap.rx * 100).toFixed(2) + "%";
          const py = (cur.tap.ry * 100).toFixed(2) + "%";
          ring.style.left = px; ring.style.top = py;
          rip.style.left = px; rip.style.top = py;

          const pressScale = p < 0.35 ? 1 - p * 0.6 : 0.8 + (p - 0.35) * 0.4;
          ring.style.opacity = p < 0.85 ? 1 : (1 - (p - 0.85) / 0.15);
          ring.style.transform = "translate(-50%, -50%) scale(" + pressScale.toFixed(2) + ")";

          rip.style.opacity = Math.max(0, 1 - p);
          rip.style.transform = "translate(-50%, -50%) scale(" + (1 + p * 1.4).toFixed(2) + ")";
        } else {
          ring.style.opacity = 0;
          rip.style.opacity = 0;
        }
      };
    </script>
  </body></html>`;

  await stagePage.setContent(stageHtml, { waitUntil: "domcontentloaded", timeout: 30000 });
  await sleep(1000);

  const ff = spawn(FFMPEG, [
    "-y", "-f", "image2pipe", "-vcodec", "png", "-r", String(FPS), "-i", "-",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "fast", "-crf", "19", "-movflags", "+faststart",
    LIVE_VIDEO,
  ]);
  ff.stderr.on("data", () => {});

  for (let f = 0; f < totalFrames; f++) {
    await stagePage.evaluate((t) => window.setFrame(t), f / FPS);
    const buf = await stagePage.screenshot({ type: "png" });
    if (f === 80) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, "Tadka_Live_Touch_Preview.png"), buf);
    }
    const ok = ff.stdin.write(buf);
    if (!ok) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))));
  await browser.close();

  fs.copyFileSync(LIVE_VIDEO, ARTIFACT_LIVE);
  console.log("LIVE_WORKING_VIDEO_READY:" + LIVE_VIDEO);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
