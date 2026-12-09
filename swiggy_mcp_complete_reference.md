# Swiggy MCP — Complete Build & Research Document

Everything we've built, tested, and proven on the Swiggy MCP server. This doc is the full knowledge base for further research and development.

---

## 1. MCP Server Overview

Swiggy exposes **3 MCP endpoints** — one per service vertical:

| Service | Endpoint URL | Description |
|---|---|---|
| **Instamart** (Groceries) | `https://mcp.swiggy.com/im` | Dark store / quick commerce |
| **Food** (Restaurants) | `https://mcp.swiggy.com/food` | Restaurant food delivery |
| **Dineout** (Reservations) | `https://mcp.swiggy.com/dineout` | Table reservations |

### Auth: OAuth Token-based
- Tokens stored in `tokens.json` (access_token + refresh_token)
- Uses `@modelcontextprotocol/sdk` client with `StreamableHTTPClientTransport`
- Auth handled automatically via `OAuthClientProvider` — tokens are read from file

---

## 2. All Available MCP Tools

### Instamart Tools (Grocery / Quick Commerce)

| Tool | Type | Description |
|---|---|---|
| `get_addresses` | Read | Get all saved delivery addresses (shared across Food/IM) |
| `search_products` | Read | Search Instamart products by query string |
| `your_go_to_items` | Read | Get user's frequently ordered Instamart items |
| `get_cart` | Read | Get current Instamart cart contents |
| `update_cart` | Write | Add/update items in Instamart cart (by spinId + quantity) |
| `clear_cart` | Write | Empty the Instamart cart |
| `checkout` | Write | Place an Instamart order (supports COD payment) |
| `get_orders` | Read | Get past Instamart order history |
| `track_order` | Read | Track a live Instamart order |
| `report_error` | Write | Report errors to Swiggy |

### Food Tools (Restaurant Delivery)

| Tool | Type | Description |
|---|---|---|
| `get_addresses` | Read | Same as above (shared) |
| `search_restaurants` | Read | Search restaurants by cuisine/name |
| `search_menu` | Read | Search dishes within/across restaurants |
| `get_restaurant_menu` | Read | Get full menu categories for a restaurant |
| `get_food_cart` | Read | Get current food delivery cart |
| `update_food_cart` | Write | Add items to food cart (with variants/addons) |
| `flush_food_cart` | Write | Empty the food cart |
| `place_food_order` | Write | Place a food delivery order |
| `fetch_food_coupons` | Read | Get available discount coupons |
| `apply_food_coupon` | Write | Apply a coupon to the food cart |
| `get_food_orders` | Read | Get past food order history |
| `get_food_order_details` | Read | Get details for a specific food order |
| `track_food_order` | Read | Track a live food order |
| `report_error` | Write | Report errors |

### Dineout Tools (Table Reservations)

| Tool | Type | Description |
|---|---|---|
| `get_saved_locations` | Read | Get saved locations for dineout |
| `search_restaurants_dineout` | Read | Search restaurants for dine-in |
| `get_restaurant_details` | Read | Get restaurant details (menu, reviews, etc.) |
| `get_available_slots` | Read | Get available booking time slots |
| `book_table` | Write | Book a table reservation |
| `create_cart` | Write | Create a pre-order cart for dineout |
| `get_booking_status` | Read | Check booking status |
| `report_error` | Write | Report errors |

---

## 3. Key Tool Schemas (Tested & Verified)

### `search_products` (Instamart)
```json
{
  "arguments": {
    "addressId": "string (from get_addresses)",
    "query": "string (e.g., 'chips', 'paneer', 'coca cola')"
  }
}
```

**Response structure** (verified by inspection):
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "displayName": "Product Name",
        "brand": "Brand Name",
        "inStock": true,
        "isAvail": true,
        "productId": "...",
        "parentProductId": "...",
        "isPromoted": false,
        "variations": [
          {
            "spinId": "unique-sku-id",
            "quantityDescription": "250 ml",
            "displayName": "Variant Display Name",
            "brandName": "Brand",
            "price": {
              "offerPrice": 125.00,
              "mrp": 150.00
            },
            "isInStockAndAvailable": true,
            "imageUrl": "https://media-assets.swiggy.com/swiggy/image/upload/..."
          }
        ]
      }
    ]
  }
}
```

**Key finding**: Product-level keys are `displayName, brand, inStock, isAvail, variations, productId, parentProductId, isPromoted`. Variation-level keys are `spinId, quantityDescription, displayName, brandName, price, isInStockAndAvailable, imageUrl`. **Images are on variations**, not on the product.

### `update_cart` (Instamart)
```json
{
  "arguments": {
    "selectedAddressId": "address-id-string",
    "items": [
      { "spinId": "sku-id", "quantity": 2 }
    ]
  }
}
```
This **replaces** the entire cart — it's not additive. Send ALL desired items each time.

### `checkout` (Instamart)
```json
{
  "arguments": {
    "addressId": "address-id-string",
    "paymentMethod": "COD"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "orders": [{ "orderId": "..." }]
  }
}
```

### `get_addresses` (Shared)
No arguments needed. Returns:
```json
{
  "success": true,
  "data": {
    "addresses": [
      { "id": "address-id-string", "...": "..." }
    ]
  }
}
```

### `your_go_to_items` (Instamart)
```json
{
  "arguments": {
    "addressId": "address-id-string"
  }
}
```
Returns frequently ordered items — useful for subscription/quick-reorder features.

---

## 4. What We Built — Architecture

### System: "Swiggy Milkrun Chat Co-Pilot"

```
┌─────────────────────────────────────────────────────┐
│                   User's Phone                       │
│  WhatsApp Self-Chat  ─── "hey/hi/hello swiggy ..."  │
└───────────────┬─────────────────────────────────────┘
                │ whatsapp-web.js (puppeteer)
                ▼
┌─────────────────────────────────────────────────────┐
│              Node.js Server (port 4000)              │
│                                                      │
│  ┌──────────────┐   ┌────────────────────────────┐  │
│  │ WhatsApp      │──▶│  handleChat() Router       │  │
│  │ Message       │   │                            │  │
│  │ Listener      │   │  • search → MCP search     │  │
│  │               │   │  • pick N → add to cart     │  │
│  │ Wake word:    │   │  • add X → auto-resolve     │  │
│  │ hey/hi/hello  │   │  • cart → show cart          │  │
│  │ swiggy        │   │  • checkout → COD order      │  │
│  └──────────────┘   │  • clear → empty cart         │  │
│                      │  • remove → remove item      │  │
│  ┌──────────────┐   │  • wallet → show balance     │  │
│  │ Express API   │   │  • subscription → show box   │  │
│  │ /api/state    │   └──────────┬─────────────────┘  │
│  │ /api/cart     │              │                     │
│  │ /api/chat     │              ▼                     │
│  │ /api/simulate │   ┌────────────────────────────┐  │
│  │ /api/wallet/* │   │  Swiggy MCP Client          │  │
│  └──────────────┘   │  (search, update_cart,       │  │
│                      │   checkout, get_addresses)   │  │
│  ┌──────────────┐   └────────────────────────────┘  │
│  │ Web Dashboard │                                   │
│  │ (index.html)  │  Local JSON files:                │
│  │ • Wallet      │  • wallet.json                    │
│  │ • Subscription│  • subscriptions.json             │
│  │ • Live Cart   │  • addons.json                    │
│  │ • Simulation  │  • tokens.json (OAuth)            │
│  └──────────────┘                                    │
└─────────────────────────────────────────────────────┘
```

### Tech Stack
- **Runtime**: Node.js with TypeScript (tsx)
- **Web Framework**: Express.js (port 4000)
- **WhatsApp**: whatsapp-web.js + puppeteer (headless Chrome)
- **MCP Client**: @modelcontextprotocol/sdk
- **Frontend**: Vanilla HTML/CSS/JS dashboard

---

## 5. WhatsApp Bot — Command Reference

All commands require wake word prefix: `hey swiggy`, `hi swiggy`, or `hello swiggy`

| Command Pattern | What It Does | MCP Tools Used |
|---|---|---|
| `add bread, eggs and butter` | NLP parser extracts items → searches each → auto-picks best variation → adds to real Swiggy cart | `search_products`, `update_cart` |
| `search chips` | Returns top 5 in-stock products with prices + product images | `search_products` |
| `pick 3` | Adds item #3 from last search results to cart | `update_cart` |
| `cart` | Shows all cart items with subtotal | (local state) |
| `checkout` | Shows order summary, asks for confirmation | — |
| `yes` (after checkout) | Places real Swiggy Instamart order via COD | `checkout` |
| `no` (after checkout) | Cancels the checkout | — |
| `remove paneer` | Removes matching item from cart | `update_cart` |
| `clear cart` | Empties entire cart | — |
| `wallet` | Shows virtual wallet balance | (local state) |
| `subscription` | Shows morning subscription box items | (local state) |

### Privacy: Wake Word Gate
- Only processes messages sent by the user (`fromMe: true`)
- Ignores group chats entirely
- Only responds to messages starting with the wake word
- All other self-chat messages (personal notes, sensitive data) are completely ignored

### NLP Item Parsing (the `add` command)
The parser handles complex natural language:
- `add bread, butter and eggs` → 3 separate items
- `add 2 packs of milk and a coke 2 litres` → quantity + volume preserved
- `add lays blue the 50 rupee mrp pack` → free-form descriptions passed to search

### ChatResponse Type (for images)
```typescript
interface ChatResponse {
  text: string;
  images?: { url: string; caption: string }[];
}
```
When `images` is present (search results), WhatsApp sends:
1. Text summary first
2. Each product as a separate image message via `MessageMedia.fromUrl(imageUrl)`

---

## 6. MCP Response Data — Proven Field Mappings

### Product Data (from `search_products`)
```
Product-level keys: displayName, brand, inStock, isAvail, variations, 
                    productId, parentProductId, isPromoted

Variation-level keys: spinId, quantityDescription, displayName, brandName, 
                      price, isInStockAndAvailable, imageUrl
```

### Image URLs
- Format: `https://media-assets.swiggy.com/swiggy/image/upload/NI_CATALOG/IMAGES/CIW/...`
- Full Swiggy CDN URLs — publicly accessible
- Available on every variation via `variation.imageUrl`
- Can be used directly in `<img>` tags, `MessageMedia.fromUrl()`, or any HTTP client

### Price Structure
```typescript
price: {
  offerPrice: number,  // Discounted price (use this first)
  mrp: number          // Maximum retail price (fallback)
}
```

### Stock Status
- `variation.isInStockAndAvailable: boolean` — true if purchasable right now

---

## 7. Dashboard Features

### Web UI (localhost:4000)
- **Virtual Wallet**: Balance tracking, transaction ledger, mock refill
- **Recurring Subscription Basket**: Configurable morning delivery items
- **Live Swiggy Cart**: Real-time display of cart contents (polls every 3s)
- **Fulfillment Simulator**: Dry-run and live checkout modes with invoice generation
- **WhatsApp Status**: QR code scanner, connection status, paired phone number

### API Endpoints
| Endpoint | Method | Purpose |
|---|---|---|
| `/api/state` | GET | Returns wallet + subscription + addons state |
| `/api/cart` | GET | Returns live cart items + subtotal |
| `/api/chat` | POST | Send a command to handleChat (same as WhatsApp) |
| `/api/wallet/refill` | POST | Add mock money to virtual wallet |
| `/api/simulate` | POST | Run checkout simulation (dry-run or live) |
| `/api/whatsapp/status` | GET | WhatsApp connection state + QR code |

---

## 8. Tested Real-World Scenarios (Verified Working)

All of these were tested live against the real Swiggy MCP and confirmed working:

| Test | Result |
|---|---|
| Search "chips" → returns 5 products with images | ✅ |
| Search "coca cola" → pick 1 → adds to real Swiggy cart | ✅ |
| "add a blue lays 50 rupee pack and a coke 2 litres" → resolves both, adds to cart | ✅ |
| "add coke 2 ltr" → finds Coca-Cola Pet 2L, adds at ₹144 | ✅ |
| "search for whiskas wet food" → returns cat food options with prices | ✅ |
| "search for energy drinks" → returns Power Horse, Monster, Red Bull etc. | ✅ |
| "show me icecreams on discount" → returns Amul ice cream options | ✅ |
| "search for whiskey wet food for adult cats" → returns Sheba cat food | ✅ |
| Product images from Swiggy CDN load correctly via MessageMedia | ✅ |
| update_cart syncs local cart to real Swiggy Instamart | ✅ |
| Privacy gate: non-"hey swiggy" messages completely ignored | ✅ |
| Group chat messages completely ignored | ✅ |

---

## 9. Known Limitations & Edge Cases

1. **update_cart is a full replace** — must send ALL items every time, not just the new one
2. **No interactive WhatsApp buttons** — Business API only; we use text + images instead
3. **Session state is in-memory** — server restart clears cart and search results
4. **One address assumed** — auto-picks first address from `get_addresses`
5. **No coupon support yet** — `fetch_food_coupons` and `apply_food_coupon` exist but aren't wired
6. **Food ordering not integrated** — only Instamart (groceries) is wired to WhatsApp; Food (restaurants) tools exist but aren't connected
7. **MCP client creates new connection per request** — could be optimized with connection pooling

---

## 10. Food Delivery Tools — NOT Yet Integrated

The Food MCP has a rich toolset we haven't connected yet:

### Food Ordering Flow (from tool schemas)
1. `get_addresses` → get addressId
2. `search_restaurants` → find restaurants (has `availabilityStatus`, `distanceKm`)
3. `search_menu` → find dishes (has variants, addons, customizations)
4. `get_restaurant_menu` → browse categories
5. `update_food_cart` → add items (supports `variations` OR `variantsV2` format)
6. `get_food_cart` → view cart (includes `valid_addons`)
7. `fetch_food_coupons` + `apply_food_coupon` → discounts
8. `place_food_order` → place order

### Key Complexity: Food Cart Variants
Food items have complex customization:
- **Variations**: Size (small/medium/large), base (thin/thick crust)
- **Addons**: Extra cheese, toppings, sides
- **Two formats**: `variations` (legacy) vs `variantsV2` (new) — must use matching format
- **Valid addons depend on variant selection** — must check `valid_addons` after adding item

### Dineout Flow
1. `get_saved_locations` → location context
2. `search_restaurants_dineout` → find restaurants
3. `get_restaurant_details` → reviews, menu, photos
4. `get_available_slots` → time slots
5. `book_table` → make reservation
6. `create_cart` → pre-order food for dineout

---

## 11. File Structure

```
SwiggyMcp/
├── server.ts          # Main server: Express + MCP client + handleChat router
├── whatsapp.ts        # WhatsApp Web client: wake word, message handling
├── tokens.json        # Swiggy OAuth tokens (access + refresh)
├── wallet.json        # Virtual wallet state
├── subscriptions.json # Morning subscription basket config  
├── addons.json        # Legacy addon staging (being replaced by live cart)
├── all_mcp_tools.json # Full dump of all 34 MCP tools across all 3 services
├── public/
│   ├── index.html     # Dashboard UI
│   ├── app.js         # Dashboard logic + polling
│   └── style.css      # Dashboard styling
├── package.json       # Dependencies
└── tsconfig.json      # TypeScript config
```

### Dependencies
```json
{
  "@anthropic-ai/sdk": "^0.39.0",
  "@modelcontextprotocol/sdk": "^1.12.1",
  "express": "^5.1.0",
  "puppeteer": "^24.8.1",
  "qrcode": "^1.5.4",
  "whatsapp-web.js": "^1.26.1-alpha.4"
}
```

---

## 12. Unfinished / Ideas for Next Phase

### Interactive Shopping (Researched, Not Built)
- **Link-Based Mini Storefront**: When user searches, reply with a tappable link to a mobile-optimized product grid page (`/shop?q=chips`) served from our server. Full visual shopping in browser, triggered from WhatsApp.
- **Image Collage**: Composite image of all search results in a single grid — less spammy than 5 separate images.
- **Swiggy Deep Links**: Direct links to products in the Swiggy app (if URL scheme exists).

### Food Delivery via WhatsApp
- Same "hey swiggy" pattern but for restaurant food
- Much more complex due to customizations (size, crust, toppings)
- Would need multi-step conversational flow

### Smart Features (Possible with existing MCP)
- **Reorder**: `your_go_to_items` → one-tap reorder of frequent items
- **Order tracking**: `track_order` / `track_food_order` → "hey swiggy where's my order?"
- **Coupons**: Auto-apply best coupon at checkout
- **Multi-address**: Let user pick delivery address instead of auto-first
