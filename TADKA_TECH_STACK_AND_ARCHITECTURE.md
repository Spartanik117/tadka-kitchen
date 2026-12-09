# Tadka Kitchen OS — Product, Architecture & Swiggy Instamart MCP Tech Stack

**Live App:** https://tadka-kitchen.vercel.app  
**OAuth Callback:** https://tadka-kitchen.vercel.app/callback  
**Privacy Policy:** https://tadka-kitchen.vercel.app/privacy  

---

## 1. What Tadka Does (Core Features)

Tadka is an **Indian Kitchen Operating System** built as a mobile-first web app (PWA) that turns any dish into a **one-tap, zero-waste Swiggy Instamart cart** and a **hands-free cooking experience**:

1. **Curated Indian Recipes & Dynamic Scaling (`HomeScreen` + `RecipeDetailScreen`)**
   - 12 authentic Indian recipes with macro nutrition, prep/cook times, and cuisine/diet tags.
   - Dynamic **Servings Slider** (`1–12` servings) plus **Richness Profiles** (`Home-Style`, `Restaurant-Rich`, `Low-Oil`) that selectively scale ingredient categories (e.g., `Low-Oil` / `Restaurant-Rich` adjust fats without distorting protein or dairy).
2. **Smart Home Cupboard Reconciliation (`PantryScreen`)**
   - Tracks groceries and staples already at home (`Ghar Ka Cupboard`) across Indian units (`g`, `kg`, `ml`, `L`, `pcs`).
   - Automatically deducts what you already have from any recipe and orders **only missing items or exact shortfalls** — saving users money and preventing duplicate spice/staple purchases.
   - Includes a **Virtual Store** quick-add catalog (40+ Indian staples) and **Leftover Rescue** recipe matching.
3. **One-Tap Swiggy Instamart Smart Cart (`SmartCartScreen`)**
   - Connects directly to the user's Swiggy account via OAuth + OTP and selects the user's saved delivery address (or nearest saved address via GPS).
   - **Clean-Replace Cart Sync:** Clears stale leftover items from the user's Instamart cart before pushing the exact recipe cart, then hands off directly to the installed **Swiggy App** (`Pay in Swiggy App`) for checkout.
4. **Hands-Free Stove Mode (`StoveModeScreen`)**
   - Step-by-step cooking cards with built-in countdown timers, highlighted ingredients per step, and **Kitchen SOS** instant fixes (e.g., too salty, curds split, gravy too thin).
5. **Weekly Meal Planner & Nightly Check-In (`PlannerScreen` + `NightlyCheckInModal`)**
   - Day-wise Breakfast / Lunch / Dinner planner with custom side dishes and ingredient overrides, plus a one-tap **Nightly Check-In** to deduct cooked ingredients from the Home Cupboard.
6. **Recipe Import (`ImportModal`)**
   - Paste an Instagram Reel link, YouTube URL, or raw recipe text to structure ingredients and steps for instant Instamart ordering.

---

## 2. How Tadka Talks to Swiggy Instamart (MCP + OAuth)

Tadka integrates with **Swiggy Instamart MCP** (`https://mcp.swiggy.com/im`, configurable via `SWIGGY_MCP_BASE_URL`) using the official `@modelcontextprotocol/sdk` (`Client` + `StreamableHTTPClientTransport`):

1. **OAuth 2.0 + PKCE (`S256`) Authentication Flow**
   - User taps **Connect Swiggy OTP** → `/api/swiggy/auth` initializes `TadkaOAuthProvider` (`src/lib/swiggy.ts`), generates a PKCE `code_verifier`, stores it per session, and redirects the user to Swiggy's OAuth/OTP authorization URL.
   - Swiggy redirects back to `/callback` with the authorization `code`, which `StreamableHTTPClientTransport.finishAuth(code)` exchanges for access & refresh tokens.
   - **Security:** Each user gets an HMAC-SHA256 signed `HttpOnly` cookie (`tadka_sid` in `src/lib/sessionSecurity.ts`), and Swiggy OAuth tokens are encrypted at rest with **AES-256-GCM** (`encryptJson` / `decryptJson`) inside Neon PostgreSQL (`swiggy_tokens` table).
2. **Dark-Store Location Context (`get_addresses`)**
   - Upon connecting, Tadka calls `get_addresses` over MCP to retrieve the user's saved Swiggy addresses (`addressId`, label, address line, and coordinates) so every inventory search and cart update is scoped to the user's active dark store.
3. **Rate-Limit Protection (`callMcpToolSafe`)**
   - All MCP tool calls (`search_products`, `your_go_to_items`, `get_orders`, cart updates) run through `callMcpToolSafe()`, which catches HTTP `429` responses, respects `Retry-After` headers with bounded jittered backoff, and retries safely without flooding Swiggy's gateway.
4. **Native Swiggy App Checkout Handoff**
   - After syncing the clean cart via MCP, tapping **Pay in Swiggy App** launches the installed Swiggy app directly via Android Intent (`intent://instamart/cart#Intent;scheme=swiggy;package=in.swiggy.android;...`) or iOS deep link (`swiggy://instamart`), falling back cleanly to `https://www.swiggy.com/instamart`.

---

## 3. How Tadka Chooses Ingredients & Matches Instamart SKUs

### A. Recipe Scaling & Cupboard Filtering (`src/lib/scaler.ts`)
1. Every ingredient in a recipe has a `baseQty`, `unit`, `scalingCurve` (`linear` or `sublinear`), and `richnessRole` (`protein`, `fat`, `spice`, `carb`, `base`).
2. `Home-Style`, `Restaurant-Rich`, and `Low-Oil` adjust `fat` quantities without altering core proteins/grains.
3. Each scaled ingredient is checked against `Ghar Ka Cupboard`:
   - **Sufficient at home** → auto-removed from the cart (shown in the green *"items sufficient in cupboard auto-removed"* summary).
   - **Partially in stock** → only the **shortfall quantity** is passed to Smart Cart.
   - **Not in cupboard** → full scaled quantity is passed to Smart Cart.

### B. Live Dark-Store SKU Scoring (`pickBestInstamartSku` in `src/lib/instamartMatcher.ts`)
For each missing ingredient, `/api/swiggy/mcp` (`action: "match_cart"`) calls Swiggy's `search_products` tool with `{ addressId, query }` and scores every in-stock variation across `products` and `similarProducts`:

1. **Stock Filter:** Variations where `isInStockAndAvailable === false` or `inStock === false` are excluded from default selection.
2. **Pack-Size Parsing & Waste Calculation (`parsePackSize`):** Parses descriptions like `2 x 200 g`, `500g`, `1 L`, `1 bunch` into normalized base units (`g`, `ml`, `pcs`), then calculates:
   - `packsNeeded = clamp(ceil(neededQty / packAmount), 1, 6)`
   - `wasteRatio = max(0, (packsNeeded * packAmount - neededQty) / neededQty)`
3. **Relevance & Partner Scoring Formula:**
   - Tokenizes the product title against the ingredient query and penalizes false positives (e.g., instant mixes/chips/biscuits when searching raw staples).
   - Applies a **Brand Partner boost** (`+14`) for relevant curated brands (e.g., Amul, Milky Mist, Tata Sampann, Daawat, Fortune, Aashirvaad, iD Fresh, MTR, Everest) or promoted SKUs.
   - Final rank: `score = rel * 100 + partnerBoost - wasteRatio * 18 - totalCost * 0.08`.
4. **Automatic Out-of-Stock Substitution:**
   - If the primary query has zero in-stock SKUs at the user's dark store, the matcher automatically queries `substitutes[0]` (e.g., Tofu for Paneer) and tags the item `"Primary OOS · Substitute: ..."`.

---

## 4. Customer Item Choice & Brand/Pack Swapping Logic

Customers always have full control over brand, pack size, and product type inside **Smart Cart**:

1. **Pre-Ranked Alternatives:** `pickBestInstamartSku` retains up to **12 alternative SKUs** (`alternatives`) from the dark store alongside the top pick (`selected`).
2. **Choose / Pick Alt Modal (`openInventoryPicker` in `SmartCartScreen.tsx`):**
   - Tapping **Choose** (or **Pick Alt** if unavailable) opens a live Instamart dark-store picker seeded with those alternatives and simultaneously runs a live `search_inventory` (`search_products`) call for that ingredient.
   - Customers can **type any custom search query** (e.g., switch brand, organic variant, or larger pack size), view live prices, MRP strikethroughs, stock badges, and **Brand Partner** tags, and tap any option to swap (`swapVariant`) immediately — recalculating the cart total in real time.

---

## 5. Full Tech Stack & API Endpoint Reference

### Tech Stack
| Layer | Technology |
| :--- | :--- |
| **Framework & UI** | Next.js `15.1.0` (App Router), React `19.0.0`, TypeScript `5.7.2`, Tailwind CSS `v4`, Lucide React |
| **MCP Integration** | `@modelcontextprotocol/sdk` (`^1.29.0`) — `Client` + `StreamableHTTPClientTransport` (`https://mcp.swiggy.com/im`) |
| **AI / Recipe Parsing** | `@google/genai` (`^2.6.0`) |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) — encrypted OAuth tokens (`swiggy_tokens`) |
| **Security** | HMAC-SHA256 signed `HttpOnly` session cookies + AES-256-GCM token encryption (`src/lib/sessionSecurity.ts`) |
| **Deployment** | Vercel Production (`https://tadka-kitchen.vercel.app`) |

### Application & API Endpoints
| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/` | `GET` | Main Tadka Kitchen OS PWA (Home, Recipe Detail, Smart Cart, Stove Mode, Planner, Cupboard, Profile) |
| `/privacy` | `GET` | Data handling, encryption, and Swiggy MCP privacy disclosure page |
| `/api/swiggy/auth` | `GET` | Starts Swiggy OAuth 2.0 + PKCE login flow and returns/redirects to Swiggy OTP screen |
| `/callback` | `GET` | OAuth callback handler; exchanges auth `code` for tokens and stores encrypted session |
| `/api/swiggy/status` | `GET` | Returns connection status (`connected: true/false`) and user's saved Swiggy addresses |
| `/api/swiggy/disconnect` | `POST` | Revokes and deletes encrypted Swiggy tokens for the active session |
| `/api/swiggy/mcp` (`action: "match_cart"`) | `POST` | Matches missing ingredients against live dark-store `search_products` SKUs with pack/waste scoring & OOS fallback |
| `/api/swiggy/mcp` (`action: "search_inventory"`) | `POST` | Live dark-store search for customer brand/pack swapping in the **Choose** modal |
| `/api/swiggy/mcp` (`action: "push_cart"`) | `POST` | Performs clean-replace cart sync to the user's Swiggy Instamart cart via MCP |
| `/api/swiggy/mcp` (`action: "sync_pantry"`) | `POST` | Syncs frequent staples from `your_go_to_items` into Home Cupboard |
| `/api/swiggy/mcp` (`action: "sync_orders"`) | `POST` | Syncs recent groceries from `your_go_to_items` and `get_orders` |
| `/api/swiggy/mcp` (`action: "import_recipe"`) | `POST` | Parses pasted Reel/YouTube links or recipe text into structured Tadka recipes |
