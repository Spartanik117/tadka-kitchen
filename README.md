# Tadka Kitchen OS — Swiggy Instamart MCP Companion

**Live Production App:** https://tadka-kitchen.vercel.app  
**OAuth Callback:** `https://tadka-kitchen.vercel.app/callback`  
**Privacy Policy:** https://tadka-kitchen.vercel.app/privacy  

Tadka is an **Indian Kitchen Operating System** (mobile-first PWA) built with Next.js 15, React 19, Neon PostgreSQL, and the official `@modelcontextprotocol/sdk` to turn any Indian recipe into a **one-tap, zero-waste Swiggy Instamart cart** and a **hands-free cooking experience**.

## Core Features
- **12 Authentic Indian Recipes & Dynamic Scaling:** Adjust servings (`1–12`) and richness profiles (`Home-Style`, `Restaurant-Rich`, `Low-Oil`) with category-aware scaling.
- **Home Cupboard Reconciliation (`Ghar Ka Cupboard`):** Tracks groceries at home and auto-removes sufficient items or orders only the exact shortfall.
- **Swiggy Instamart MCP Smart Cart:** Connects via OAuth 2.0 + PKCE (`S256`), scores live dark-store SKUs by pack size, waste minimization, stock, and brand preference, supports customer brand/pack swapping, performs **Clean-Replace** cart sync, and hands off to the Swiggy App (`Pay in Swiggy App`).
- **Hands-Free Stove Mode:** Step-by-step cooking cards with built-in countdown timers and Kitchen SOS fixes.
- **Weekly Meal Planner & Nightly Check-In:** Plan daily meals with custom sides/quantities and deduct cooked ingredients in one tap.

## Architecture & Tech Stack
See [TADKA_TECH_STACK_AND_ARCHITECTURE.md](./TADKA_TECH_STACK_AND_ARCHITECTURE.md) for the complete architecture, SKU scoring formula, brand/pack swapping logic, and API endpoint reference.

## Local Setup
1. Copy `.env.local.example` to `.env.local` and fill in `DATABASE_URL` and `TADKA_SESSION_SECRET`.
2. Install dependencies and start:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:4000`.
