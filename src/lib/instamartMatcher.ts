import type { BaseUnit, CartSkuVariant } from "@/types/recipe";

export interface RawVariation {
  spinId?: string;
  displayName?: string;
  brandName?: string;
  quantityDescription?: string;
  price?: { offerPrice?: number; mrp?: number };
  isInStockAndAvailable?: boolean;
  inStock?: boolean;
  imageUrl?: string;
  images?: string[];
  imageId?: string;
}

export interface RawProduct {
  displayName?: string;
  brand?: string;
  inStock?: boolean;
  isPromoted?: boolean;
  imageUrl?: string;
  images?: string[];
  variations?: RawVariation[];
}

const PARTNER_BRANDS = [
  "amul",
  "milky mist",
  "tata sampann",
  "daawat",
  "fortune",
  "aashirvaad",
  "id fresh",
  "mtr",
  "everest",
];

export function normalizeInstamartImageUrl(raw?: string): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_252,h_272/${trimmed.replace(/^\/+/, "")}`;
}

function isPartnerProduct(p: RawProduct, v: RawVariation): boolean {
  if (p.isPromoted) return true;
  const hay = `${v.brandName || ""} ${p.brand || ""} ${v.displayName || ""} ${p.displayName || ""}`.toLowerCase();
  return PARTNER_BRANDS.some((b) => hay.includes(b));
}

export function parsePackSize(desc?: string): { amount: number; unit: BaseUnit } | null {
  if (!desc) return null;
  const s = desc.toLowerCase().trim();
  // Handle multipack like "2 x 200 g"
  const multi = s.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|l|ltr|ml|pcs|pc|pack|units?)/i);
  if (multi) {
    const count = parseFloat(multi[1]);
    const each = parseFloat(multi[2]);
    const u = multi[3];
    return normalizeParsed(count * each, u);
  }
  const single = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|l|ltr|litre|litres|ml|pcs|pc|pieces|pack|bunch)/i);
  if (!single) return null;
  return normalizeParsed(parseFloat(single[1]), single[2]);
}

function normalizeParsed(val: number, rawUnit: string): { amount: number; unit: BaseUnit } {
  const u = rawUnit.toLowerCase();
  if (u === "kg") return { amount: Math.round(val * 1000), unit: "g" };
  if (u === "g" || u === "gm" || u === "gms") return { amount: Math.round(val), unit: "g" };
  if (u === "l" || u === "ltr" || u.startsWith("litre")) return { amount: Math.round(val * 1000), unit: "ml" };
  if (u === "ml") return { amount: Math.round(val), unit: "ml" };
  return { amount: Math.max(1, Math.round(val)), unit: "pcs" };
}

function relevanceScore(productTitle: string, query: string): number {
  const titleLow = productTitle.toLowerCase();
  const qTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (qTokens.length === 0) return 1;
  let hits = 0;
  for (const t of qTokens) {
    if (titleLow.includes(t)) hits++;
  }
  // Penalize instant mixes / chips / biscuits when searching raw staples
  let penalty = 0;
  if (/mix|masala chips|biscuit|noodles|soup|candy|chocolate/i.test(titleLow) && !/mix|chips|noodles|chocolate/i.test(query)) {
    penalty = 2;
  }
  return hits / qTokens.length - penalty * 0.3;
}

export function toVariant(p: RawProduct, v: RawVariation): CartSkuVariant {
  const rawImg = v.imageUrl || v.images?.[0] || v.imageId || p.imageUrl || p.images?.[0] || "";
  return {
    spinId: v.spinId || `sku_${Math.random().toString(36).slice(2, 8)}`,
    displayName: v.displayName || p.displayName || "Instamart Item",
    brandName: v.brandName || p.brand || "",
    quantityDescription: v.quantityDescription || "1 pack",
    offerPrice: Number(v.price?.offerPrice ?? v.price?.mrp ?? 60),
    mrp: Number(v.price?.mrp ?? v.price?.offerPrice ?? 60),
    imageUrl: normalizeInstamartImageUrl(rawImg),
    inStock: Boolean(v.isInStockAndAvailable ?? v.inStock ?? p.inStock ?? true),
    isPartnerBrand: isPartnerProduct(p, v),
  };
}

export function pickBestInstamartSku(
  products: RawProduct[],
  similarProducts: RawProduct[],
  query: string,
  neededQty: number,
  neededUnit: BaseUnit
): { selected: CartSkuVariant | null; quantity: number; alternatives: CartSkuVariant[] } {
  const candidates: Array<{
    variant: CartSkuVariant;
    quantity: number;
    score: number;
  }> = [];

  const pool = [...products, ...similarProducts];
  for (const prod of pool) {
    const rel = relevanceScore(prod.displayName || "", query);
    for (const v of prod.variations || []) {
      const inStock = v.isInStockAndAvailable !== false && v.inStock !== false && prod.inStock !== false;
      if (!inStock || !v.spinId) continue;

      const variant = toVariant(prod, v);
      const parsed = parsePackSize(variant.quantityDescription);
      let packsNeeded = 1;
      let wasteRatio = 0.2;

      if (parsed && parsed.unit === neededUnit && parsed.amount > 0 && neededQty > 0) {
        packsNeeded = Math.min(6, Math.max(1, Math.ceil(neededQty / parsed.amount)));
        const totalSupplied = packsNeeded * parsed.amount;
        wasteRatio = Math.max(0, (totalSupplied - neededQty) / Math.max(1, neededQty));
      }

      const totalCost = packsNeeded * variant.offerPrice;
      // Partner / promoted brands get a default-selection boost when relevant
      const partnerBoost = variant.isPartnerBrand && rel >= 0.4 ? 14 : 0;
      const score = rel * 100 + partnerBoost - wasteRatio * 18 - totalCost * 0.08;
      candidates.push({ variant, quantity: packsNeeded, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  if (candidates.length === 0) {
    return { selected: null, quantity: 0, alternatives: [] };
  }

  const best = candidates[0];
  const seen = new Set([best.variant.spinId]);
  const alts: CartSkuVariant[] = [];
  for (const c of candidates.slice(1)) {
    if (!seen.has(c.variant.spinId)) {
      seen.add(c.variant.spinId);
      alts.push(c.variant);
      if (alts.length >= 12) break;
    }
  }

  return { selected: best.variant, quantity: best.quantity, alternatives: alts };
}

export function searchInstamartInventory(
  products: RawProduct[],
  similarProducts: RawProduct[],
  query: string
): CartSkuVariant[] {
  const seen = new Set<string>();
  const results: Array<{ variant: CartSkuVariant; score: number }> = [];
  const pool = [...products, ...similarProducts];

  for (const prod of pool) {
    const rel = relevanceScore(prod.displayName || "", query);
    for (const v of prod.variations || []) {
      if (!v.spinId || seen.has(v.spinId)) continue;
      seen.add(v.spinId);
      const variant = toVariant(prod, v);
      const stockBoost = variant.inStock ? 200 : 0;
      const partnerBoost = variant.isPartnerBrand && variant.inStock ? 14 : 0;
      results.push({
        variant,
        score: stockBoost + rel * 100 + partnerBoost - variant.offerPrice * 0.02,
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.map((r) => r.variant).slice(0, 30);
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
