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

const CAP_DIR = "c:/Users/Nik/Desktop/SwiggyrecipeMCP/scripts/video/captures";
const OUT_DIR = "c:/Users/Nik/Desktop/SwiggyrecipeMCP/video_output";
const ARTIFACT_DIR = "C:/Users/Nik/.gemini/antigravity/brain/f559d9a9-2678-4d46-8b54-2b7ffcfc321a";
fs.mkdirSync(OUT_DIR, { recursive: true });

const OUTPUT_VIDEO = path.join(OUT_DIR, "Tadka_Swiggy_MCP_Demo_2026.mp4");
const ARTIFACT_VIDEO = path.join(ARTIFACT_DIR, "Tadka_Swiggy_MCP_Demo_2026.mp4");

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const DURATION_SEC = 36;
const TOTAL_FRAMES = FPS * DURATION_SEC; // 1,080 frames (~4-6s per screen)

function loadB64(name) {
  return `data:image/png;base64,${fs.readFileSync(path.join(CAP_DIR, name), "base64")}`;
}

const imgs = {
  home: loadB64("01_home.png"),
  recipe: loadB64("02_recipe.png"),
  cook: loadB64("03_cook_mode.png"),
  cart: loadB64("04_smart_cart.png"),
  planner: loadB64("05_planner.png"),
};

const htmlContent = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden;
    background: #FDF5EE; color: #18181B;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  #stage {
    position: relative; width: ${WIDTH}px; height: ${HEIGHT}px;
    background: radial-gradient(circle at 75% 20%, #FFFDF9 0%, #FDF5EE 65%, #F6EADF 100%);
  }
  .serif { font-family: 'Fraunces', Georgia, serif; }
  .mono { font-family: 'JetBrains Mono', monospace; }

  .scene {
    position: absolute; inset: 0; padding: 44px 72px;
    display: flex; flex-direction: column; justify-content: space-between;
    opacity: 0; pointer-events: none;
  }

  .topbar { display: flex; justify-content: space-between; align-items: center; z-index: 50; }
  .pill {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 10px 20px; border-radius: 999px;
    background: rgba(255,255,255,0.9); border: 1px solid rgba(24,24,27,0.08);
    font-size: 15px; font-weight: 700; color: #18181B;
    box-shadow: 0 8px 24px rgba(24,24,27,0.05);
  }
  .dot-orange { width: 10px; height: 10px; border-radius: 50%; background: #FF5200; }
  .dot-blue { width: 10px; height: 10px; border-radius: 50%; background: #0050FF; }

  .center-copy {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; max-width: 1280px; margin: 0 auto; gap: 22px;
  }
  .kicker {
    display: inline-block; padding: 12px 26px; border-radius: 999px;
    background: #FF5200; color: #FFFFFF; font-size: 18px; font-weight: 800;
    letter-spacing: 0.1em; text-transform: uppercase;
  }
  .hero-title {
    font-size: 86px; line-height: 1.05; font-weight: 800; letter-spacing: -0.025em; color: #18181B;
  }
  .hero-sub { font-size: 32px; line-height: 1.4; font-weight: 500; color: #52525B; max-width: 1040px; }

  .split {
    flex: 1; width: 100%; max-width: 1680px; margin: 0 auto;
    display: flex; align-items: center; justify-content: space-between; gap: 72px;
  }
  .copy-col { flex: 1; max-width: 820px; }
  .step-tag {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 18px; border-radius: 999px;
    background: rgba(255,82,0,0.1); color: #FF5200;
    font-size: 14px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase;
    margin-bottom: 18px;
  }
  .step-tag.blue { background: rgba(0,80,255,0.1); color: #0050FF; }
  .scene-h2 {
    font-size: 62px; line-height: 1.08; font-weight: 800; letter-spacing: -0.02em;
    color: #18181B; margin-bottom: 18px;
  }
  .scene-p { font-size: 25px; line-height: 1.45; font-weight: 500; color: #52525B; margin-bottom: 26px; }

  .bullet-list { display: flex; flex-direction: column; gap: 12px; }
  .bullet {
    display: flex; align-items: center; gap: 14px;
    font-size: 20px; font-weight: 600; color: #27272A;
    background: rgba(255,255,255,0.88); padding: 14px 20px;
    border-radius: 16px; border: 1px solid rgba(24,24,27,0.06);
  }
  .check {
    width: 26px; height: 26px; border-radius: 50%;
    background: #10B981; color: #fff; font-size: 14px; font-weight: 800;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }

  .phone-wrap {
    width: 390px; height: 790px; flex-shrink: 0;
    background: #18181B; border-radius: 52px; padding: 14px;
    box-shadow: 0 36px 80px rgba(24,24,27,0.22);
    position: relative;
  }
  .phone-screen {
    width: 100%; height: 100%; border-radius: 40px; overflow: hidden; background: #FDF5EE; position: relative;
  }
  .phone-screen img {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top;
  }

  .mcp-card {
    margin-top: 20px; background: #111827; color: #F9FAFB;
    border-radius: 20px; padding: 20px 24px;
    box-shadow: 0 20px 44px rgba(17,24,39,0.18);
  }
  .mcp-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 9px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 16px;
  }
  .mcp-row:last-child { border-bottom: none; }
  .mcp-fn { color: #93C5FD; font-weight: 700; }
  .mcp-ok { color: #34D399; font-weight: 700; font-size: 14px; }
</style>
</head>
<body>
<div id="stage">
  <div class="topbar" style="position:absolute;top:40px;left:72px;right:72px;">
    <div class="pill" style="padding:8px 18px 8px 10px;">
      <span style="width:28px;height:28px;border-radius:9px;background:#FF5200;display:inline-flex;align-items:center;justify-content:center;color:#fff;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
      </span>
      <span>Tadka</span>
    </div>
    <div class="pill"><span class="dot-blue"></span>Swiggy Instamart MCP</div>
  </div>

  <!-- Act 1: Title (0s - 4s) -->
  <div id="act1" class="scene">
    <div class="center-copy">
      <div class="kicker">Tadka × Swiggy Instamart</div>
      <h1 class="hero-title serif">Pick a dish.<br/>Order ingredients in one tap.<br/>Cook like a chef.</h1>
    </div>
  </div>

  <!-- Act 2: Core 1 - Rich Recipes & Scaling (4s - 10s) -->
  <div id="act2" class="scene">
    <div class="split">
      <div class="copy-col">
        <div class="step-tag">01 • Rich Indian &amp; Gourmet Recipes</div>
        <h2 class="scene-h2 serif">Recipes built for<br/>real taste.</h2>
        <p class="scene-p">Cook gourmet or everyday Indian dishes. Scale servings (1–12) and switch richness (Home-Style, Restaurant-Rich, Low-Oil) — every ingredient adjusts automatically.</p>
        <div class="bullet-list">
          <div class="bullet"><span class="check">✓</span><span>Authentic spice &amp; gravy ratios at any serving count</span></div>
          <div class="bullet"><span class="check">✓</span><span>Veg, Non-Veg, Eggetarian &amp; Jain filtering</span></div>
        </div>
      </div>
      <div class="phone-wrap">
        <div class="phone-screen">
          <img id="img-home" src="${imgs.home}" style="opacity:1" />
          <img id="img-recipe" src="${imgs.recipe}" style="opacity:0" />
        </div>
      </div>
    </div>
  </div>

  <!-- Act 3: Core 2 - Stove Mode (10s - 16s) -->
  <div id="act3" class="scene">
    <div class="split">
      <div class="copy-col">
        <div class="step-tag">02 • Step-by-Step Stove Mode</div>
        <h2 class="scene-h2 serif">Hands-free cooking<br/>instructions.</h2>
        <p class="scene-p">Clear step-by-step guidance built for real Indian kitchens — with built-in step timers, pressure-cooker whistle counters, and instant SOS fixes.</p>
        <div class="bullet-list">
          <div class="bullet"><span class="check">✓</span><span>Live step timers &amp; pressure-cooker whistle tracking</span></div>
          <div class="bullet"><span class="check">✓</span><span>Instant SOS fixes if gravy splits or burns</span></div>
        </div>
      </div>
      <div class="phone-wrap">
        <div class="phone-screen"><img src="${imgs.cook}" /></div>
      </div>
    </div>
  </div>

  <!-- Act 4: Core 3A - No More Hunting Ingredients (16s - 22s) -->
  <div id="act4" class="scene">
    <div class="split">
      <div class="copy-col">
        <div class="step-tag blue">03 • Tied Straight to Instamart</div>
        <h2 class="scene-h2 serif">No more hunting<br/>12 ingredients.</h2>
        <p class="scene-p">Want to cook a gourmet dish? Every ingredient is neatly tied to the recipe — and items already in your Home Pantry are automatically skipped.</p>
        <div class="bullet-list">
          <div class="bullet"><span class="check">✓</span><span>Skip manual searching across brands &amp; categories</span></div>
          <div class="bullet"><span class="check">✓</span><span>Auto-subtracts spices, oil &amp; staples in Home Pantry</span></div>
        </div>
      </div>
      <div class="phone-wrap">
        <div class="phone-screen"><img src="${imgs.cart}" /></div>
      </div>
    </div>
  </div>

  <!-- Act 5: Core 3B - Live Stock & 1-Tap Swiggy Cart (22s - 28s) -->
  <div id="act5" class="scene">
    <div class="split">
      <div class="copy-col">
        <div class="step-tag blue">04 • Live Dark-Store Sync</div>
        <h2 class="scene-h2 serif">One-stop delivery<br/>on Swiggy Instamart.</h2>
        <p class="scene-p">Matches live dark-store stock, pack sizes, and brands — swap any item just like on Instamart and push a clean cart straight to your Swiggy app.</p>
        <div class="mcp-card mono">
          <div class="mcp-row"><span class="mcp-fn">1. get_addresses</span><span class="mcp-ok">Nearest Dark Store ✓</span></div>
          <div class="mcp-row"><span class="mcp-fn">2. search_products</span><span class="mcp-ok">Live Stock &amp; Pack Sizes ✓</span></div>
          <div class="mcp-row"><span class="mcp-fn">3. update_cart</span><span class="mcp-ok">Clean Swiggy Cart Ready ✓</span></div>
        </div>
      </div>
      <div class="phone-wrap">
        <div class="phone-screen"><img src="${imgs.cart}" /></div>
      </div>
    </div>
  </div>

  <!-- Act 6: Secondary - Weekly Planner & Home Pantry (28s - 33s) -->
  <div id="act6" class="scene">
    <div class="split">
      <div class="copy-col">
        <div class="step-tag">Plus • Home Pantry &amp; Planner</div>
        <h2 class="scene-h2 serif">Plan the week.<br/>Keep Pantry synced.</h2>
        <p class="scene-p">Plan daily family meals, share today's menu with your cook, and update your Home Pantry in one quick daily check-in.</p>
        <div class="bullet-list">
          <div class="bullet"><span class="check">✓</span><span>Day-wise family planner &amp; cook menu sharing</span></div>
          <div class="bullet"><span class="check">✓</span><span>One-tap nightly check-in deducts cooked items</span></div>
        </div>
      </div>
      <div class="phone-wrap">
        <div class="phone-screen"><img src="${imgs.planner}" /></div>
      </div>
    </div>
  </div>

  <!-- Act 7: Finale (33s - 36s) -->
  <div id="act7" class="scene">
    <div class="center-copy">
      <div class="kicker" style="background:#0050FF;">Powered by mcp.swiggy.com/im</div>
      <h1 class="hero-title serif">Tadka × Swiggy Instamart</h1>
      <p class="hero-sub">Pick a dish. Order ingredients in one tap. Cook like a chef.</p>
    </div>
  </div>
</div>

<script>
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function sceneOpacity(t, start, end) {
    const fade = 0.35;
    if (t < start || t > end) return 0;
    if (t < start + fade) return ease((t - start) / fade);
    if (t > end - fade) return ease((end - t) / fade);
    return 1;
  }

  window.renderFrame = function(frame) {
    const t = frame / ${FPS};
    const acts = [
      { id: "act1", s: 0, e: 4.2 },
      { id: "act2", s: 3.9, e: 10.2 },
      { id: "act3", s: 9.9, e: 16.2 },
      { id: "act4", s: 15.9, e: 22.2 },
      { id: "act5", s: 21.9, e: 28.2 },
      { id: "act6", s: 27.9, e: 33.2 },
      { id: "act7", s: 32.9, e: 36.5 },
    ];
    for (const a of acts) {
      const el = document.getElementById(a.id);
      el.style.opacity = sceneOpacity(t, a.s, a.e);
      const enterT = clamp((t - a.s) / 0.45, 0, 1);
      el.style.transform = "translateY(" + ((1 - ease(enterT)) * 14).toFixed(2) + "px)";
    }

    // Sequential Home -> Recipe switch at t = 6.8s inside Act 2
    const swapT = ease((t - 6.6) / 0.45);
    document.getElementById("img-home").style.opacity = 1 - swapT;
    document.getElementById("img-recipe").style.opacity = swapT;
  };
</script>
</body>
</html>`;

const KEYFRAMES = {
  60: "Tadka_V2_Act1_Title.png",
  240: "Tadka_V2_Act2_Recipe.png",
  390: "Tadka_V2_Act3_CookMode.png",
  570: "Tadka_V2_Act4_SmartCart.png",
  750: "Tadka_V2_Act5_InstamartMCP.png",
  900: "Tadka_V2_Act6_Planner.png",
  1035: "Tadka_V2_Act7_Finale.png",
};

async function main() {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", `--window-size=${WIDTH},${HEIGHT}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  await page.setContent(htmlContent, { waitUntil: "domcontentloaded", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1500));

  const ff = spawn(FFMPEG, [
    "-y",
    "-f", "image2pipe",
    "-vcodec", "png",
    "-r", String(FPS),
    "-i", "-",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-preset", "fast",
    "-crf", "19",
    "-movflags", "+faststart",
    OUTPUT_VIDEO,
  ]);
  ff.stderr.on("data", () => {});

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    await page.evaluate((frame) => window.renderFrame(frame), f);
    const buf = await page.screenshot({ type: "png" });
    if (KEYFRAMES[f]) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, KEYFRAMES[f]), buf);
    }
    const ok = ff.stdin.write(buf);
    if (!ok) await new Promise((res) => ff.stdin.once("drain", res));
  }

  ff.stdin.end();
  await new Promise((res, rej) => {
    ff.on("close", (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`))));
  });
  await browser.close();
  fs.copyFileSync(OUTPUT_VIDEO, ARTIFACT_VIDEO);
  console.log("TADKA_V2_VIDEO_COMPLETE:" + OUTPUT_VIDEO);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
