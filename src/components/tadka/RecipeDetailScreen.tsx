"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Minus,
  Play,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { scaleIngredients, scaleMacros } from "@/lib/scaler";
import type { CookingStyle, KitchenInventoryItem, Recipe } from "@/types/recipe";

interface RecipeDetailScreenProps {
  recipe: Recipe;
  servings: number;
  style: CookingStyle;
  pantryStaples: string[];
  inventory: KitchenInventoryItem[];
  isSaved: boolean;
  onChangeServings: (s: number) => void;
  onChangeStyle: (st: CookingStyle) => void;
  onToggleSave: () => void;
  onBack: () => void;
  onStartStoveMode: () => void;
  onOpenCart: (selectedMissingIds: string[]) => void;
}

const STYLE_OPTIONS: { id: CookingStyle; label: string }[] = [
  { id: "homeStyle", label: "Home-Style" },
  { id: "restaurantRich", label: "Restaurant-Rich" },
  { id: "lowOil", label: "Low-Oil" },
];

export default function RecipeDetailScreen({
  recipe,
  servings,
  style,
  pantryStaples,
  inventory,
  isSaved,
  onChangeServings,
  onChangeStyle,
  onToggleSave,
  onBack,
  onStartStoveMode,
  onOpenCart,
}: RecipeDetailScreenProps) {
  const scaled = useMemo(
    () => scaleIngredients(recipe, servings, style, pantryStaples, inventory),
    [recipe, servings, style, pantryStaples, inventory]
  );
  const macros = useMemo(() => scaleMacros(recipe, style), [recipe, style]);

  const missingOrLow = scaled.filter((i) => !i.inPantry);
  const sufficientItems = scaled.filter((i) => i.inPantry);

  const [uncheckedIds, setUncheckedIds] = useState<string[]>([]);
  const [showCupboard, setShowCupboard] = useState(false);

  const checkedMissing = missingOrLow.filter((i) => !uncheckedIds.includes(i.id));
  const cartTotal = checkedMissing.reduce((acc, i) => acc + i.estimatedPrice, 0);

  const toggleItem = (id: string) => {
    setUncheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="min-h-screen bg-[#FDF5EE] pb-28">
      <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-b-[36px] shadow-md bg-[#18181B]">
        <img src={recipe.imageUrl} alt={recipe.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/35" />

        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer hover:bg-black/65"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-serif-editorial text-sm tracking-[0.22em] text-white/95 font-semibold uppercase">
            TADKA
          </span>
          <button
            onClick={onToggleSave}
            className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer transition ${
              isSaved ? "bg-[#FF5200] text-white" : "bg-black/45 text-white hover:bg-black/65"
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isSaved ? "fill-white" : ""}`} />
          </button>
        </div>
      </div>

      <div className="px-4 pt-5 space-y-4 max-w-lg mx-auto">
        <div>
          <h1 className="font-serif-editorial text-3xl font-bold text-[#18181B] leading-tight">
            {recipe.title}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">{recipe.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] shadow-xs">
            <Clock className="w-3.5 h-3.5 text-[#18181B]" /> {recipe.prepMinutes + recipe.cookMinutes} mins
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] shadow-xs">
            <Dumbbell className="w-3.5 h-3.5 text-[#18181B]" /> {macros.proteinG}g Protein
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] shadow-xs">
            <Flame className="w-3.5 h-3.5 text-[#18181B]" /> {macros.kcal} kcal
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#10B981] text-white">
            {recipe.rating} <Star className="w-3 h-3 fill-white" />
          </span>
        </div>

        {/* Non-Linear Scaler */}
        <div className="bg-white rounded-[24px] p-4 border border-black/[0.05] shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-[#18181B]">Servings</span>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-bold text-[#18181B] tabular-nums">{servings} Servings</span>
              <button
                onClick={() => onChangeServings(Math.max(1, servings - 1))}
                className="w-7 h-7 rounded-full bg-[#F5E6D8] text-[#18181B] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onChangeServings(Math.min(10, servings + 1))}
                className="w-7 h-7 rounded-full bg-[#F5E6D8] text-[#18181B] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={1}
            max={10}
            value={servings}
            onChange={(e) => onChangeServings(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #FF5200 0%, #FF5200 ${((servings - 1) / 9) * 100}%, #F3E5D8 ${
                ((servings - 1) / 9) * 100
              }%, #F3E5D8 100%)`,
            }}
            className="w-full tadka-slider"
          />

          <div className="grid grid-cols-3 gap-1 bg-[#F5ECE3] p-1 rounded-full">
            {STYLE_OPTIONS.map((opt) => {
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChangeStyle(opt.id)}
                  className={`py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                    active ? "bg-[#FF5200] text-white shadow-sm" : "text-[#18181B]/75 hover:text-[#18181B]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[10.5px] text-[#64748B]">
            Checked against your Ghar Ka Cupboard — items with enough stock at home are auto-removed from Instamart.
          </p>
        </div>

        {/* Ingredients Needed (Missing or Insufficient) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#18181B]">To Order ({checkedMissing.length})</h2>
            <span className="text-[11px] font-semibold text-[#64748B]">Tap to uncheck if at home</span>
          </div>

          {missingOrLow.length === 0 ? (
            <div className="bg-[#DDF6E8] rounded-2xl p-3.5 text-xs font-bold text-[#065F46]">
              Everything needed for {servings} servings is already in your Cupboard ✓
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {missingOrLow.map((ing) => {
                const checked = !uncheckedIds.includes(ing.id);
                const isLow = ing.status === "insufficient";
                return (
                  <button
                    key={ing.id}
                    onClick={() => toggleItem(ing.id)}
                    className={`flex items-start gap-2.5 rounded-2xl px-3 py-2.5 border text-left cursor-pointer shadow-xs ${
                      isLow ? "bg-[#FEF3C7]/70 border-[#F59E0B]/30" : "bg-white border-black/[0.04]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition ${
                        checked ? "bg-[#FF5200] border-[#FF5200] text-white" : "bg-white border-black/20"
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#18181B] leading-snug">
                        {ing.name} — <span className="text-[#64748B] tabular-nums">{ing.qtyLabel}</span>
                      </div>
                      <div className={`text-[10px] font-semibold mt-0.5 ${isLow ? "text-[#B45309]" : "text-[#64748B]"}`}>
                        {ing.statusLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Auto-Removed Sufficient Cupboard Items */}
          {sufficientItems.length > 0 && (
            <div className="bg-[#DDF6E8] rounded-2xl px-4 py-2.5 border border-[#10B981]/20">
              <button
                onClick={() => setShowCupboard(!showCupboard)}
                className="w-full flex items-center justify-between text-xs font-bold text-[#065F46] cursor-pointer"
              >
                <span>
                  {sufficientItems.length} Auto-Removed (Sufficient at Home ✓)
                </span>
                {showCupboard ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showCupboard && (
                <div className="mt-2 pt-2 border-t border-[#10B981]/20 flex flex-wrap gap-1.5">
                  {sufficientItems.map((p) => (
                    <span key={p.id} className="px-2.5 py-1 rounded-full bg-white/85 text-[11px] font-semibold text-[#065F46]">
                      {p.name}: {p.statusLabel}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Dual Bottom Bar */}
      <div className="fixed bottom-4 inset-x-0 z-30 px-4">
        <div className="max-w-lg mx-auto grid grid-cols-2 gap-2.5 bg-[#FDF5EE]/90 backdrop-blur-md p-2 rounded-full border border-black/[0.06] shadow-xl">
          <button
            onClick={onStartStoveMode}
            className="py-3.5 px-4 rounded-full bg-[#FF5200] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-[#FF5200]/25 cursor-pointer hover:brightness-105"
          >
            <span>Start Stove Mode</span>
            <Play className="w-3.5 h-3.5 fill-white" />
          </button>

          <button
            onClick={() => onOpenCart(checkedMissing.map((i) => i.id))}
            className="py-3.5 px-4 rounded-full bg-[#0050FF] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-[#0050FF]/25 cursor-pointer hover:brightness-110 tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{checkedMissing.length > 0 ? `Instamart • ₹${cartTotal}` : "All In Cupboard ✓"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
