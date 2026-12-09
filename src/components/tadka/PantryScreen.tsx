"use client";

import React, { useMemo, useState } from "react";
import { Plus, RefreshCw, Search, Sparkles, Trash2 } from "lucide-react";
import { COMMON_FRIDGE_LEFTOVERS } from "@/data/recipes";
import {
  STORE_CATEGORIES,
  VIRTUAL_STORE_CATALOG,
  formatCupboardQty,
  type StoreCatalogItem,
} from "@/data/virtualStoreCatalog";
import { rankRecipesByFridge } from "@/lib/scaler";
import type {
  BaseUnit,
  KitchenInventoryItem,
  KitchenProfile,
  Recipe,
  StoreCategory,
} from "@/types/recipe";

interface PantryScreenProps {
  recipes: Recipe[];
  profile: KitchenProfile;
  swiggyConnected: boolean;
  onUpdateInventoryItem: (id: string, nextQty: number) => void;
  onRemoveInventoryItem: (id: string) => void;
  onAddInventoryItem: (item: KitchenInventoryItem) => void;
  onToggleFridgeItem: (name: string) => void;
  onAddCustomFridge: (name: string) => void;
  onSyncOrdersMcp: () => Promise<void>;
  onOpenRecipe: (r: Recipe) => void;
}

export default function PantryScreen({
  recipes,
  profile,
  swiggyConnected,
  onUpdateInventoryItem,
  onRemoveInventoryItem,
  onAddInventoryItem,
  onToggleFridgeItem,
  onAddCustomFridge,
  onSyncOrdersMcp,
  onOpenRecipe,
}: PantryScreenProps) {
  const [tab, setTab] = useState<"cupboard" | "catalog" | "fridge">("cupboard");
  const [catFilter, setCatFilter] = useState<StoreCategory | "all" | "low">("all");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);

  // Custom Bulk Cupboard Entry (supports kg, L, g, ml, pcs — regardless of where bought)
  const [customName, setCustomName] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [customUnit, setCustomUnit] = useState<"kg" | "g" | "L" | "ml" | "pcs">("kg");
  const [customCat, setCustomCat] = useState<StoreCategory>("grains");
  const [customFridge, setCustomFridge] = useState("");

  const lowCount = useMemo(
    () => profile.inventory.filter((i) => i.qtyRemaining <= i.lowThreshold).length,
    [profile.inventory]
  );

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profile.inventory.filter((item) => {
      if (catFilter === "low" && item.qtyRemaining > item.lowThreshold) return false;
      if (catFilter !== "all" && catFilter !== "low" && item.category !== catFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [profile.inventory, catFilter, search]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VIRTUAL_STORE_CATALOG.filter((c) => {
      if (catFilter !== "all" && catFilter !== "low" && c.category !== catFilter) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catFilter, search]);

  const { readyNow, oneItemAway } = useMemo(
    () => rankRecipesByFridge(recipes, profile.fridgeItems, profile.pantryStaples, profile.inventory),
    [recipes, profile.fridgeItems, profile.pantryStaples, profile.inventory]
  );

  const allFridgeChips = Array.from(new Set([...COMMON_FRIDGE_LEFTOVERS, ...profile.fridgeItems]));

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(customQty);
    if (!customName.trim() || Number.isNaN(num) || num <= 0) return;
    let baseUnit: BaseUnit = "g";
    let baseQty = num;
    if (customUnit === "kg") {
      baseUnit = "g";
      baseQty = Math.round(num * 1000);
    } else if (customUnit === "L") {
      baseUnit = "ml";
      baseQty = Math.round(num * 1000);
    } else {
      baseUnit = customUnit;
      baseQty = Math.round(num);
    }
    onAddInventoryItem({
      id: `cup_${Date.now()}`,
      name: customName.trim(),
      category: customCat,
      qtyRemaining: baseQty,
      unit: baseUnit,
      lowThreshold: Math.max(1, Math.round(baseQty * 0.15)),
      defaultPackQty: baseQty,
      instamartQuery: customName.trim(),
      estimatedPrice: 60,
      lastUpdatedAt: Date.now(),
    });
    setCustomName("");
    setCustomQty("1");
    setTab("cupboard");
  };

  const handleQuickAddFromCatalog = (c: StoreCatalogItem) => {
    onAddInventoryItem({
      id: c.id,
      name: c.name,
      category: c.category,
      qtyRemaining: c.defaultPackQty,
      unit: c.unit,
      lowThreshold: c.lowThreshold,
      defaultPackQty: c.defaultPackQty,
      instamartQuery: c.instamartQuery,
      estimatedPrice: c.estimatedPrice,
      lastUpdatedAt: Date.now(),
    });
  };

  return (
    <div className="space-y-4 pb-28">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="font-serif-editorial text-2xl font-bold">Ghar Ka Cupboard</h1>
          <p className="text-xs text-[#64748B]">Track what&apos;s at home; recipes auto-skip it from Instamart</p>
        </div>
        {swiggyConnected && (
          <button
            onClick={async () => {
              setSyncing(true);
              await onSyncOrdersMcp();
              setSyncing(false);
            }}
            className="px-3 py-1.5 rounded-full bg-[#0050FF] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>Import Orders</span>
          </button>
        )}
      </div>

      {/* 3 Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 bg-[#EFE6DC] p-1 rounded-full">
        <button
          onClick={() => setTab("cupboard")}
          className={`py-2 rounded-full text-[11px] font-bold transition cursor-pointer ${
            tab === "cupboard" ? "bg-[#FF5200] text-white shadow-sm" : "text-[#18181B]/75"
          }`}
        >
          My Cupboard ({profile.inventory.length})
        </button>
        <button
          onClick={() => setTab("catalog")}
          className={`py-2 rounded-full text-[11px] font-bold transition cursor-pointer ${
            tab === "catalog" ? "bg-[#FF5200] text-white shadow-sm" : "text-[#18181B]/75"
          }`}
        >
          + Add Stock
        </button>
        <button
          onClick={() => setTab("fridge")}
          className={`py-2 rounded-full text-[11px] font-bold transition cursor-pointer ${
            tab === "fridge" ? "bg-[#FF5200] text-white shadow-sm" : "text-[#18181B]/75"
          }`}
        >
          Fridge Match
        </button>
      </div>

      {tab !== "fridge" && (
        <>
          <div className="flex items-center gap-2 bg-white rounded-full px-3.5 py-2 border border-black/[0.05] shadow-xs">
            <Search className="w-4 h-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === "cupboard" ? "Search sugar, rice, haldi, oil..." : "Browse 40+ Indian groceries & masalas..."}
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {STORE_CATEGORIES.map((c) => {
              if (tab === "catalog" && c.id === "low") return null;
              const active = catFilter === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCatFilter(c.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                    active ? "bg-[#18181B] text-white" : "bg-white border border-black/[0.06] text-[#64748B]"
                  }`}
                >
                  {c.label}
                  {c.id === "low" && lowCount > 0 ? ` (${lowCount})` : ""}
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "cupboard" && (
        <div className="space-y-2.5">
          {filteredInventory.length === 0 ? (
            <div className="bg-white rounded-[24px] p-6 text-center space-y-2 border border-black/[0.04]">
              <p className="text-sm font-bold">No items in this filter</p>
              <button
                onClick={() => setTab("catalog")}
                className="px-4 py-2 rounded-full bg-[#FF5200] text-white text-xs font-bold cursor-pointer"
              >
                + Add Home Groceries
              </button>
            </div>
          ) : (
            filteredInventory.map((item) => {
              const pct = Math.min(100, Math.round((item.qtyRemaining / Math.max(1, item.defaultPackQty)) * 100));
              const isEmpty = item.qtyRemaining <= 0;
              const isLow = item.qtyRemaining > 0 && item.qtyRemaining <= item.lowThreshold;
              const step = item.unit === "pcs" ? 1 : item.defaultPackQty >= 1000 ? 250 : 50;

              return (
                <div key={item.id} className="bg-white rounded-[22px] p-3.5 border border-black/[0.05] shadow-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#18181B]">{item.name}</div>
                      <div className="text-[11px] font-semibold text-[#64748B] capitalize">
                        {item.category} ·{" "}
                        <span className={isEmpty ? "text-[#EF4444]" : isLow ? "text-[#F59E0B]" : "text-[#10B981]"}>
                          {isEmpty ? "Empty" : isLow ? "Running Low" : "In Stock"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold text-[#18181B] tabular-nums">
                        {formatCupboardQty(item.qtyRemaining, item.unit)}
                      </span>
                      <button
                        onClick={() => onRemoveInventoryItem(item.id)}
                        className="p-1 text-[#64748B] hover:text-[#EF4444] cursor-pointer"
                        title="Remove from cupboard"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Fill Bar */}
                  <div className="h-1.5 w-full rounded-full bg-[#FDF5EE] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isEmpty ? "bg-[#EF4444]" : isLow ? "bg-[#F59E0B]" : "bg-[#10B981]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Quick Usage & Restock Controls */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onUpdateInventoryItem(item.id, Math.max(0, item.qtyRemaining - step))}
                        className="px-2.5 py-1 rounded-full bg-[#FDF5EE] border border-black/[0.06] text-[11px] font-bold cursor-pointer"
                      >
                        −{step}{item.unit}
                      </button>
                      <button
                        onClick={() => onUpdateInventoryItem(item.id, item.qtyRemaining + step)}
                        className="px-2.5 py-1 rounded-full bg-[#FDF5EE] border border-black/[0.06] text-[11px] font-bold cursor-pointer"
                      >
                        +{step}{item.unit}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onUpdateInventoryItem(item.id, 0)}
                        className="px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#991B1B] text-[10.5px] font-bold cursor-pointer"
                      >
                        Empty
                      </button>
                      <button
                        onClick={() => onUpdateInventoryItem(item.id, item.defaultPackQty)}
                        className="px-2.5 py-1 rounded-full bg-[#DDF6E8] text-[#065F46] text-[10.5px] font-bold cursor-pointer"
                      >
                        Refill ({formatCupboardQty(item.defaultPackQty, item.unit)})
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "catalog" && (
        <div className="space-y-4">
          {/* Custom Bulk Item Form (5kg Sugar, 10kg Rice, etc.) */}
          <form onSubmit={handleAddCustomSubmit} className="bg-white rounded-[24px] p-4 border border-black/[0.05] shadow-sm space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Add Custom Home Stock (From Any Store)
            </div>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Item name (e.g. Organic Jaggery, Basmati Rice)..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FDF5EE] text-xs outline-none border border-black/[0.05]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="any"
                min="0.1"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FDF5EE] text-xs font-bold outline-none border border-black/[0.05]"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as "kg" | "g" | "L" | "ml" | "pcs")}
                className="px-2.5 py-2 rounded-xl bg-[#FDF5EE] text-xs font-bold outline-none border border-black/[0.05]"
              >
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="ml">ml</option>
                <option value="pcs">pcs</option>
              </select>
              <select
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value as StoreCategory)}
                className="px-2.5 py-2 rounded-xl bg-[#FDF5EE] text-xs font-bold outline-none border border-black/[0.05]"
              >
                <option value="grains">Dals &amp; Rice</option>
                <option value="masalas">Masalas</option>
                <option value="dairy">Dairy</option>
                <option value="veggies">Veggies</option>
                <option value="oils">Oils &amp; Salt</option>
                <option value="frozen">Frozen</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#FF5200] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Save to My Cupboard
            </button>
          </form>

          {/* Virtual Store Catalog */}
          <div className="grid grid-cols-2 gap-2">
            {filteredCatalog.map((c) => {
              const inCup = profile.inventory.find((i) => i.id === c.id);
              return (
                <div key={c.id} className="bg-white rounded-2xl p-3 border border-black/[0.04] flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#18181B] leading-snug">{c.name}</div>
                    <div className="text-[10.5px] text-[#64748B] mt-0.5">
                      Pack: {formatCupboardQty(c.defaultPackQty, c.unit)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleQuickAddFromCatalog(c)}
                    className={`w-full py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                      inCup ? "bg-[#DDF6E8] text-[#065F46]" : "bg-[#FDF5EE] text-[#18181B] border border-black/10"
                    }`}
                  >
                    {inCup ? `In Cupboard (${formatCupboardQty(inCup.qtyRemaining, inCup.unit)})` : "+ Add to Cupboard"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "fridge" && (
        <div className="space-y-4">
          <div className="bg-white rounded-[24px] p-4 border border-black/[0.04] shadow-sm space-y-3">
            <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
              Tap fresh leftovers in your fridge
            </div>
            <div className="flex flex-wrap gap-2">
              {allFridgeChips.map((chip) => {
                const active = profile.fridgeItems.includes(chip);
                return (
                  <button
                    key={chip}
                    onClick={() => onToggleFridgeItem(chip)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      active ? "bg-[#FF5200] border-[#FF5200] text-white" : "bg-[#FDF5EE] border-black/[0.06] text-[#18181B]"
                    }`}
                  >
                    {active ? "✓ " : ""}{chip}
                  </button>
                );
              })}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customFridge.trim()) {
                  onAddCustomFridge(customFridge.trim());
                  setCustomFridge("");
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={customFridge}
                onChange={(e) => setCustomFridge(e.target.value)}
                placeholder="Add leftover (e.g. Curd, Egg)..."
                className="flex-1 px-3.5 py-2 rounded-full bg-[#FDF5EE] text-xs outline-none border border-black/[0.06]"
              />
              <button type="submit" className="px-3.5 py-2 rounded-full bg-[#18181B] text-white text-xs font-bold cursor-pointer">
                Add
              </button>
            </form>
          </div>

          {readyNow.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-serif-editorial text-lg font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#10B981]" /> Cook Right Now (100% Match)
              </h2>
              {readyNow.map(({ recipe }) => (
                <div
                  key={recipe.id}
                  onClick={() => onOpenRecipe(recipe)}
                  className="bg-[#DDF6E8] rounded-[22px] p-3.5 flex items-center gap-3 border border-[#10B981]/20 cursor-pointer"
                >
                  <img src={recipe.imageUrl} alt={recipe.title} className="w-14 h-14 rounded-full object-cover border-2 border-white shrink-0" />
                  <div>
                    <h3 className="font-serif-editorial text-base font-bold">{recipe.title}</h3>
                    <p className="text-xs font-semibold text-[#065F46]">Everything is already in your kitchen ✓</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-serif-editorial text-lg font-bold">Just 1–2 Items Short</h2>
            {oneItemAway.slice(0, 6).map(({ recipe, missingIngredients }) => (
              <div
                key={recipe.id}
                onClick={() => onOpenRecipe(recipe)}
                className="bg-[#E0F2FE] rounded-[22px] p-3.5 flex items-center gap-3 border border-[#0050FF]/15 cursor-pointer"
              >
                <img src={recipe.imageUrl} alt={recipe.title} className="w-14 h-14 rounded-full object-cover border-2 border-white shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-serif-editorial text-base font-bold truncate">{recipe.title}</h3>
                  <p className="text-xs text-[#0F172A]/75 truncate">
                    Tap recipe to order: {missingIngredients.map((m) => m.name).join(", ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
