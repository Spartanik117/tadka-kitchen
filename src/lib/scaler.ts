import { formatCupboardQty } from "@/data/virtualStoreCatalog";
import type {
  BaseUnit,
  CookingStyle,
  KitchenInventoryItem,
  MealPlanDay,
  Recipe,
  RecipeIngredient,
  ReconciliationStatus,
  StoreCategory,
} from "@/types/recipe";

export interface ScaledIngredient extends RecipeIngredient {
  scaledQty: number;
  qtyLabel: string;
  neededBaseQty: number;
  baseUnit: BaseUnit;
  inPantry: boolean;
  status: ReconciliationStatus;
  cupboardItem?: KitchenInventoryItem;
  shortfallQty: number;
  statusLabel: string;
}

export interface ScaledMacros {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function roundNice(val: number, unit: RecipeIngredient["unit"]): number {
  if (unit === "g" || unit === "ml") {
    if (val >= 100) return Math.round(val / 10) * 10;
    if (val >= 20) return Math.round(val / 5) * 5;
    return Math.max(5, Math.round(val));
  }
  if (unit === "pcs" || unit === "bunch") {
    return Math.max(0.5, Math.round(val * 2) / 2);
  }
  return Math.max(0.25, Math.round(val * 4) / 4);
}

export function formatQty(val: number, unit: RecipeIngredient["unit"]): string {
  const clean = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
  if (unit === "g" || unit === "ml") return `${clean}${unit}`;
  return `${clean} ${unit}`;
}

export function toBaseQuantity(
  qty: number,
  unit: RecipeIngredient["unit"],
  preferredTargetUnit?: BaseUnit
): { amount: number; unit: BaseUnit } {
  if (unit === "g") return { amount: Math.round(qty), unit: "g" };
  if (unit === "ml") return { amount: Math.round(qty), unit: "ml" };
  if (unit === "tbsp") return { amount: Math.round(qty * 15), unit: preferredTargetUnit === "g" ? "g" : "ml" };
  if (unit === "tsp") return { amount: Math.round(qty * 5), unit: preferredTargetUnit === "ml" ? "ml" : "g" };
  if (unit === "bunch") return { amount: Math.round(qty * 50), unit: "g" };
  // pcs
  if (preferredTargetUnit === "g") return { amount: Math.round(qty * 100), unit: "g" };
  return { amount: qty, unit: "pcs" };
}

const STOP_WORDS = new Set(["fresh", "aged", "salted", "thick", "hybrid", "green", "yellow", "red", "boneless", "amul", "tata", "milky", "mist", "pack", "powder", "seeds"]);

function tokenize(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function findMatchingCupboardItem(
  ingredientName: string,
  inventory?: KitchenInventoryItem[]
): KitchenInventoryItem | undefined {
  if (!inventory || inventory.length === 0) return undefined;
  const low = ingredientName.toLowerCase();
  const exact = inventory.find((it) => it.name.toLowerCase() === low);
  if (exact) return exact;

  const ingTokens = tokenize(ingredientName);
  let best: KitchenInventoryItem | undefined;
  let bestScore = 0;

  for (const item of inventory) {
    const itLow = item.name.toLowerCase();
    if (low.includes(itLow) || itLow.includes(low)) return item;
    const itTokens = tokenize(item.name);
    const hits = ingTokens.filter((t) => itTokens.some((it) => it.includes(t) || t.includes(it))).length;
    if (hits > bestScore) {
      bestScore = hits;
      best = item;
    }
  }
  return bestScore > 0 ? best : undefined;
}

export function scaleIngredients(
  recipe: Recipe,
  servings: number,
  style: CookingStyle,
  pantryStaples: string[],
  inventory?: KitchenInventoryItem[]
): ScaledIngredient[] {
  const ratio = Math.max(0.25, servings / recipe.baseServings);
  const pantryLower = pantryStaples.map((s) => s.toLowerCase());

  return recipe.ingredients.map((ing) => {
    const curveMult = ing.scalingCurve === "sublinear" ? Math.pow(ratio, 0.78) : ratio;
    let styleMult = 1.0;

    if (style === "restaurantRich") {
      if (ing.richnessRole === "fat") styleMult = 1.4;
    } else if (style === "lowOil") {
      if (ing.richnessRole === "fat") styleMult = 0.5;
    }

    const scaledQty = roundNice(ing.baseQty * curveMult * styleMult, ing.unit);
    const cupboardItem = findMatchingCupboardItem(ing.name, inventory);
    const base = toBaseQuantity(scaledQty, ing.unit, cupboardItem?.unit);

    let status: ReconciliationStatus = "missing";
    let shortfallQty = base.amount;
    let statusLabel = "Not in cupboard";

    if (cupboardItem) {
      if (cupboardItem.qtyRemaining >= base.amount) {
        status = "sufficient";
        shortfallQty = 0;
        statusLabel = `In Cupboard: ${formatCupboardQty(cupboardItem.qtyRemaining, cupboardItem.unit)} ✓`;
      } else if (cupboardItem.qtyRemaining > 0) {
        status = "insufficient";
        shortfallQty = Math.max(1, Math.round(base.amount - cupboardItem.qtyRemaining));
        statusLabel = `Low (${formatCupboardQty(cupboardItem.qtyRemaining, cupboardItem.unit)} left · Short ${formatCupboardQty(shortfallQty, cupboardItem.unit)})`;
      } else {
        status = "missing";
        shortfallQty = base.amount;
        statusLabel = "Out of stock at home";
      }
    } else if (!inventory && (ing.isPantryStaple || pantryLower.some((p) => ing.name.toLowerCase().includes(p)))) {
      status = "sufficient";
      shortfallQty = 0;
      statusLabel = "In Pantry ✓";
    }

    return {
      ...ing,
      scaledQty,
      qtyLabel: formatQty(scaledQty, ing.unit),
      neededBaseQty: base.amount,
      baseUnit: base.unit,
      inPantry: status === "sufficient",
      status,
      cupboardItem,
      shortfallQty,
      statusLabel,
    };
  });
}

export function scaleMacros(recipe: Recipe, style: CookingStyle): ScaledMacros {
  const m = recipe.macrosPerServing;
  if (style === "restaurantRich") {
    return {
      kcal: Math.round(m.kcal * 1.22),
      proteinG: m.proteinG,
      carbsG: m.carbsG,
      fatG: Math.round(m.fatG * 1.42),
    };
  }
  if (style === "lowOil") {
    return {
      kcal: Math.round(m.kcal * 0.85),
      proteinG: m.proteinG,
      carbsG: m.carbsG,
      fatG: Math.round(m.fatG * 0.55),
    };
  }
  return m;
}

export function deductCookedFromStore(
  inventory: KitchenInventoryItem[],
  deductions: Array<{ inventoryId: string; deductQty: number }>
): { nextInventory: KitchenInventoryItem[]; newlyLow: KitchenInventoryItem[] } {
  const dedMap = new Map(deductions.map((d) => [d.inventoryId, d.deductQty]));
  const newlyLow: KitchenInventoryItem[] = [];

  const nextInventory = inventory.map((item) => {
    const sub = dedMap.get(item.id);
    if (!sub || sub <= 0) return item;
    const nextQty = Math.max(0, Math.round((item.qtyRemaining - sub) * 10) / 10);
    const updated: KitchenInventoryItem = { ...item, qtyRemaining: nextQty, lastUpdatedAt: Date.now() };
    if (item.qtyRemaining > item.lowThreshold && nextQty <= item.lowThreshold) {
      newlyLow.push(updated);
    }
    return updated;
  });

  return { nextInventory, newlyLow };
}

export function creditOrderToStore(
  inventory: KitchenInventoryItem[],
  credits: Array<{
    name: string;
    addQty: number;
    unit: BaseUnit;
    category?: StoreCategory;
    instamartQuery?: string;
    estimatedPrice?: number;
  }>
): KitchenInventoryItem[] {
  const next = [...inventory];
  for (const cr of credits) {
    if (cr.addQty <= 0) continue;
    const match = findMatchingCupboardItem(cr.name, next);
    if (match) {
      const idx = next.findIndex((x) => x.id === match.id);
      next[idx] = {
        ...match,
        qtyRemaining: Math.round(match.qtyRemaining + cr.addQty),
        lastUpdatedAt: Date.now(),
      };
    } else {
      next.unshift({
        id: `cup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cr.name,
        category: cr.category || "custom",
        qtyRemaining: Math.round(cr.addQty),
        unit: cr.unit,
        lowThreshold: Math.max(1, Math.round(cr.addQty * 0.2)),
        defaultPackQty: Math.round(cr.addQty),
        instamartQuery: cr.instamartQuery || cr.name,
        estimatedPrice: cr.estimatedPrice || 60,
        lastUpdatedAt: Date.now(),
      });
    }
  }
  return next;
}

export interface MergedWeeklyItem {
  key: string;
  name: string;
  instamartQuery: string;
  packLabel: string;
  totalQtyLabel: string;
  estimatedPrice: number;
  count: number;
}

export function mergeFamilyPlanWithCupboard(
  days: MealPlanDay[],
  inventory: KitchenInventoryItem[]
): { items: MergedWeeklyItem[]; totalEstimated: number; skippedInCupboard: number } {
  const totals = new Map<string, { name: string; sumQty: number; unit: BaseUnit; count: number }>();

  for (const day of days) {
    for (const slot of day.slots) {
      for (const ing of slot.ingredients) {
        const key = ing.name.toLowerCase().trim();
        const prev = totals.get(key);
        if (prev) {
          prev.sumQty += ing.qty;
          prev.count += 1;
        } else {
          totals.set(key, { name: ing.name, sumQty: ing.qty, unit: ing.unit, count: 1 });
        }
      }
    }
  }

  let skippedInCupboard = 0;
  const items: MergedWeeklyItem[] = [];

  for (const [key, entry] of Array.from(totals.entries())) {
    const cup = findMatchingCupboardItem(entry.name, inventory);
    if (cup && cup.qtyRemaining >= entry.sumQty) {
      skippedInCupboard++;
      continue;
    }
    const shortfall = cup && cup.qtyRemaining > 0 ? Math.max(1, entry.sumQty - cup.qtyRemaining) : entry.sumQty;
    items.push({
      key,
      name: entry.name,
      instamartQuery: cup?.instamartQuery || entry.name,
      packLabel: formatCupboardQty(shortfall, entry.unit),
      totalQtyLabel: formatCupboardQty(shortfall, entry.unit),
      estimatedPrice: cup?.estimatedPrice || 65,
      count: entry.count,
    });
  }

  const totalEstimated = items.reduce((acc, it) => acc + it.estimatedPrice, 0);
  return { items, totalEstimated, skippedInCupboard };
}

export interface NightlyDeductionItem {
  inventoryId: string;
  name: string;
  unit: BaseUnit;
  available: number;
  deductQty: number;
  checked: boolean;
}

export function collectDayDeductions(
  day: MealPlanDay,
  inventory: KitchenInventoryItem[],
  enabledSlotIds: Set<string>
): NightlyDeductionItem[] {
  const byInvId = new Map<string, NightlyDeductionItem>();

  for (const slot of day.slots) {
    if (!enabledSlotIds.has(slot.id)) continue;
    for (const ing of slot.ingredients) {
      const cup = findMatchingCupboardItem(ing.name, inventory);
      if (!cup || cup.qtyRemaining <= 0) continue;
      const existing = byInvId.get(cup.id);
      if (existing) {
        existing.deductQty = Math.min(cup.qtyRemaining, existing.deductQty + ing.qty);
      } else {
        byInvId.set(cup.id, {
          inventoryId: cup.id,
          name: cup.name,
          unit: cup.unit,
          available: cup.qtyRemaining,
          deductQty: Math.min(cup.qtyRemaining, ing.qty),
          checked: true,
        });
      }
    }
  }

  return Array.from(byInvId.values());
}

export interface FridgeMatchResult {
  recipe: Recipe;
  matchedCount: number;
  missingIngredients: RecipeIngredient[];
}

export function rankRecipesByFridge(
  recipes: Recipe[],
  fridgeItems: string[],
  pantryStaples: string[],
  inventory?: KitchenInventoryItem[]
): { readyNow: FridgeMatchResult[]; oneItemAway: FridgeMatchResult[] } {
  const haveLower = [...fridgeItems, ...pantryStaples].map((s) => s.toLowerCase());

  const results: FridgeMatchResult[] = recipes.map((recipe) => {
    const missing: RecipeIngredient[] = [];
    let matchedCount = 0;

    for (const ing of recipe.ingredients) {
      const ingLow = ing.name.toLowerCase();
      const cup = findMatchingCupboardItem(ing.name, inventory);
      const inCup = cup ? cup.qtyRemaining > 0 : false;
      const isHave =
        inCup ||
        (!inventory && ing.isPantryStaple) ||
        haveLower.some((h) => ingLow.includes(h) || h.includes(ingLow));
      if (isHave) matchedCount++;
      else missing.push(ing);
    }

    return { recipe, matchedCount, missingIngredients: missing };
  });

  const readyNow = results
    .filter((r) => r.missingIngredients.length === 0)
    .sort((a, b) => b.matchedCount - a.matchedCount);

  const oneItemAway = results
    .filter((r) => r.missingIngredients.length === 1 || r.missingIngredients.length === 2)
    .sort((a, b) => a.missingIngredients.length - b.missingIngredients.length || b.matchedCount - a.matchedCount);

  return { readyNow, oneItemAway };
}
