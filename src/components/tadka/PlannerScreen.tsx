"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Crown,
  Edit3,
  Moon,
  Plus,
  ShoppingCart,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { formatCupboardQty } from "@/data/virtualStoreCatalog";
import { recipeToPlannedIngredients } from "@/data/recipes";
import { mergeFamilyPlanWithCupboard } from "@/lib/scaler";
import type {
  BaseUnit,
  KitchenProfile,
  MealPlanDay,
  PlannedDishIngredient,
  PlannedSlot,
  Recipe,
} from "@/types/recipe";

interface PlannerScreenProps {
  recipes: Recipe[];
  plan: MealPlanDay[];
  profile: KitchenProfile;
  onBack: () => void;
  onUpdateSlot: (dayKey: string, updatedSlot: PlannedSlot) => void;
  onOpenCheckIn: (dayKey: string) => void;
  onOrderWeekly: () => void;
  onUpgradePro: () => void;
}

type CookLang = "Hindi" | "Kannada" | "Tamil" | "English";

function buildCookMessage(lang: CookLang, servings: number, day: MealPlanDay): string {
  const lines = day.slots.map((s) => {
    const sidesTxt = s.sides.length > 0 ? ` + ${s.sides.join(", ")}` : "";
    const qtyNote =
      s.ingredients.length > 0
        ? ` (${s.ingredients
            .slice(0, 3)
            .map((i) => `${i.name} ${formatCupboardQty(i.qty, i.unit)}`)
            .join(", ")})`
        : "";
    return `• ${s.slot}: ${s.title}${sidesTxt}${qtyNote}`;
  });

  if (lang === "Hindi") {
    return `आज का मेन्यू (${day.dayName} • ${servings} लोग):\n${lines.join("\n")}\nकृपया कम तेल और मध्यम मिर्च रखें।`;
  }
  if (lang === "Kannada") {
    return `ಇಂದಿನ ಮೆನು (${day.dayName} • ${servings} ಜನರಿಗೆ):\n${lines.join("\n")}\nದಯವಿಟ್ಟು ಕಡಿಮೆ ಎಣ್ಣೆ ಮತ್ತು ಮಧ್ಯಮ ಖಾರ ಬಳಸಿ.`;
  }
  if (lang === "Tamil") {
    return `இன்றைய உணவு (${day.dayName} • ${servings} நபர்கள்):\n${lines.join("\n")}\nகுறைந்த எண்ணெய் மற்றும் மிதமான காரம் பயன்படுத்தவும்.`;
  }
  return `Today's Menu (${day.dayName} • ${servings} People):\n${lines.join("\n")}\nPlease keep oil light and spice medium.`;
}

export default function PlannerScreen({
  recipes,
  plan,
  profile,
  onBack,
  onUpdateSlot,
  onOpenCheckIn,
  onOrderWeekly,
  onUpgradePro,
}: PlannerScreenProps) {
  const [selectedDayKey, setSelectedDayKey] = useState(plan[1]?.dayKey || plan[0]?.dayKey || "mon");
  const [cookLang, setCookLang] = useState<CookLang>("Hindi");
  const [editingSlot, setEditingSlot] = useState<PlannedSlot | null>(null);

  // Editor state
  const [newSide, setNewSide] = useState("");
  const [newIngName, setNewIngName] = useState("");
  const [newIngQty, setNewIngQty] = useState("200");
  const [newIngUnit, setNewIngUnit] = useState<BaseUnit>("g");

  const activeDay = plan.find((d) => d.dayKey === selectedDayKey) || plan[0];

  const weeklyMerged = useMemo(
    () => mergeFamilyPlanWithCupboard(plan, profile.inventory),
    [plan, profile.inventory]
  );

  const cookText = useMemo(
    () => buildCookMessage(cookLang, profile.householdSize, activeDay),
    [cookLang, profile.householdSize, activeDay]
  );

  const handleSpeakCook = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(cookText);
      utt.lang = cookLang === "Hindi" ? "hi-IN" : cookLang === "Kannada" ? "kn-IN" : cookLang === "Tamil" ? "ta-IN" : "en-IN";
      window.speechSynthesis.speak(utt);
    }
  };

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(cookText)}`, "_blank", "noopener,noreferrer");
  };

  const addSideToEditor = () => {
    if (!editingSlot || !newSide.trim()) return;
    setEditingSlot({ ...editingSlot, sides: [...editingSlot.sides, newSide.trim()] });
    setNewSide("");
  };

  const addIngredientToEditor = () => {
    if (!editingSlot || !newIngName.trim()) return;
    const qtyNum = parseFloat(newIngQty);
    if (Number.isNaN(qtyNum) || qtyNum <= 0) return;
    const nextIng: PlannedDishIngredient = {
      id: `pi_${Date.now()}`,
      name: newIngName.trim(),
      qty: Math.round(qtyNum),
      unit: newIngUnit,
    };
    setEditingSlot({ ...editingSlot, ingredients: [...editingSlot.ingredients, nextIng] });
    setNewIngName("");
    setNewIngQty("100");
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-bold tracking-wider text-sm">TADKA</span>
        </div>
        <button
          onClick={() => onOpenCheckIn(activeDay.dayKey)}
          title="Nightly Kitchen Check-In"
          className="px-3 py-1.5 rounded-full bg-[#18181B] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5 text-[#A4FFFD]" />
          <span>{activeDay.checkedInAt ? "Checked In ✓" : "Night Check-In"}</span>
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold">Family Meal Plan</h1>
          <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/30 text-[10px] font-extrabold text-[#B45309] inline-flex items-center gap-1">
            <Crown className="w-3 h-3" /> PRO
          </span>
        </div>
      </div>

      {/* 7-Day Horizontal Strip */}
      <div className="grid grid-cols-7 gap-1.5">
        {plan.map((d) => {
          const active = d.dayKey === activeDay.dayKey;
          return (
            <button
              key={d.dayKey}
              onClick={() => setSelectedDayKey(d.dayKey)}
              className={`py-2 rounded-2xl flex flex-col items-center text-xs font-bold transition cursor-pointer relative ${
                active ? "bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25" : "bg-white/80 text-[#18181B] border border-black/[0.04]"
              }`}
            >
              <span className="text-[10px] opacity-80">{d.dayName}</span>
              <span className="text-sm tabular-nums">{d.dateNum}</span>
              {d.checkedInAt && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Nightly Check-In Banner */}
      <div
        onClick={() => onOpenCheckIn(activeDay.dayKey)}
        className={`rounded-[22px] p-3.5 border flex items-center justify-between gap-3 cursor-pointer ${
          activeDay.checkedInAt
            ? "bg-[#DDF6E8] border-[#10B981]/25 text-[#065F46]"
            : "bg-[#18181B] text-white border-white/10"
        }`}
      >
        <div className="flex items-center gap-2.5">
          {activeDay.checkedInAt ? (
            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
          ) : (
            <Moon className="w-5 h-5 text-[#A4FFFD] shrink-0" />
          )}
          <div>
            <div className="text-xs font-extrabold">
              {activeDay.checkedInAt
                ? `${activeDay.dayName} Cooking Checked In & Cupboard Updated`
                : `Done Cooking for ${activeDay.dayName}?`}
            </div>
            <div className={`text-[10.5px] ${activeDay.checkedInAt ? "text-[#065F46]/75" : "text-white/70"}`}>
              Tap to confirm dishes made &amp; deduct family quantities from Cupboard
            </div>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#FF5200] text-white text-[11px] font-bold shrink-0">
          {activeDay.checkedInAt ? "Review" : "Check In"}
        </span>
      </div>

      {/* Free-Form Meal Slots (Custom Dishes, Side Dishes & Family Quantities) */}
      <div className="space-y-2.5">
        {activeDay.slots.map((slot) => (
          <div key={slot.id} className="bg-white rounded-[24px] p-3.5 border border-black/[0.04] shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {slot.imageUrl && (
                  <img src={slot.imageUrl} alt={slot.title} className="w-12 h-12 rounded-full object-cover border border-black/[0.05] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#FF5200]">{slot.slot}</div>
                  <div className="text-sm font-extrabold text-[#18181B] truncate">{slot.title}</div>
                  {slot.sides.length > 0 && (
                    <div className="text-xs text-[#64748B] truncate">+ Sides: {slot.sides.join(", ")}</div>
                  )}
                </div>
              </div>

              <button
                onClick={() => setEditingSlot({ ...slot, sides: [...slot.sides], ingredients: slot.ingredients.map((i) => ({ ...i })) })}
                className="px-3 py-1.5 rounded-full bg-[#FDF5EE] border border-black/[0.06] text-xs font-bold text-[#18181B] flex items-center gap-1 shrink-0 cursor-pointer hover:bg-[#FAD2BB]/50"
              >
                <Edit3 className="w-3 h-3" /> Edit
              </button>
            </div>

            {slot.ingredients.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {slot.ingredients.map((ing) => (
                  <span key={ing.id} className="px-2.5 py-1 rounded-full bg-[#FDF5EE] text-[10.5px] font-semibold text-[#18181B] tabular-nums">
                    {ing.name} · {formatCupboardQty(ing.qty, ing.unit)}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Consolidated Weekly Checkout Banner (Reconciled with Ghar Ka Cupboard) */}
      <div className="bg-[#0050FF] text-white rounded-[24px] p-4 flex items-center justify-between gap-3 shadow-lg shadow-[#0050FF]/25">
        <div className="text-xs sm:text-sm font-bold leading-snug">
          {weeklyMerged.items.length} Short/Missing Weekly Items
          <div className="text-[10px] font-medium text-white/75">
            {weeklyMerged.skippedInCupboard} items already in Ghar Ka Cupboard skipped
          </div>
        </div>
        <button
          onClick={profile.isPro ? onOrderWeekly : onUpgradePro}
          className="px-3.5 py-2.5 rounded-full bg-white text-[#0050FF] text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer tabular-nums"
        >
          <span>Order All (₹{weeklyMerged.totalEstimated.toLocaleString()})</span>
          <ShoppingCart className="w-3.5 h-3.5 text-[#FF5200]" />
        </button>
      </div>

      {/* Share Today's Menu With Cook */}
      <div className="bg-[#FAD2BB] rounded-[24px] p-4 border border-black/[0.04] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#18181B]">Share Today&apos;s Menu with Cook</h3>
          <button onClick={handleSpeakCook} title="Play audio note preview" className="w-8 h-8 rounded-full bg-white/75 flex items-center justify-center cursor-pointer">
            <Volume2 className="w-4 h-4 text-[#18181B]" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(["Hindi", "Kannada", "Tamil", "English"] as CookLang[]).map((lang) => (
            <button
              key={lang}
              onClick={() => setCookLang(lang)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                cookLang === lang ? "bg-[#FF5200] text-white" : "bg-white/60 text-[#18181B] border border-black/10"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="bg-white/75 rounded-2xl p-3 text-xs font-medium text-[#18181B] whitespace-pre-line leading-relaxed">
          {cookText}
        </div>

        <button onClick={handleWhatsApp} className="w-full py-3 rounded-full bg-[#10B981] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer">
          <span>Send WhatsApp Card &amp; Audio</span>
        </button>
      </div>

      {/* Free-Form Slot Editor Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#FDF5EE] rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-xl font-bold">
                Edit {activeDay.dayName} {editingSlot.slot}
              </h3>
              <button onClick={() => setEditingSlot(null)} className="p-1.5 rounded-full bg-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Optional Quick-Fill From Recipe */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Quick-Fill from Recipe (Optional)</label>
              <select
                value={editingSlot.recipeId || ""}
                onChange={(e) => {
                  const rec = recipes.find((r) => r.id === e.target.value);
                  if (rec) {
                    setEditingSlot({
                      ...editingSlot,
                      recipeId: rec.id,
                      title: rec.title,
                      imageUrl: rec.imageUrl,
                      ingredients: recipeToPlannedIngredients(rec),
                    });
                  }
                }}
                className="mt-1 w-full px-3 py-2 rounded-2xl bg-white border border-black/[0.06] text-xs font-bold outline-none"
              >
                <option value="">-- Custom / Keep Current --</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Dish Name */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Main Dish Name</label>
              <input
                type="text"
                value={editingSlot.title}
                onChange={(e) => setEditingSlot({ ...editingSlot, title: e.target.value })}
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-white border border-black/[0.06] text-sm font-bold outline-none"
              />
            </div>

            {/* Side Dishes */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Side Dishes (Chutney, Sabzi, Roti...)</label>
              <div className="flex flex-wrap gap-1.5">
                {editingSlot.sides.map((sd, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAD2BB] text-xs font-bold">
                    {sd}
                    <button
                      onClick={() =>
                        setEditingSlot({ ...editingSlot, sides: editingSlot.sides.filter((_, i) => i !== idx) })
                      }
                      className="cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSide}
                  onChange={(e) => setNewSide(e.target.value)}
                  placeholder="Add side (e.g. Coconut Chutney, Aloo Sabzi)..."
                  className="flex-1 px-3 py-2 rounded-full bg-white text-xs border border-black/[0.06] outline-none"
                />
                <button onClick={addSideToEditor} type="button" className="px-3 py-2 rounded-full bg-[#18181B] text-white text-xs font-bold cursor-pointer">
                  + Side
                </button>
              </div>
            </div>

            {/* Family Ingredient Quantities */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Family Ingredients &amp; Quantities Used
              </label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {editingSlot.ingredients.map((ing) => (
                  <div key={ing.id} className="bg-white rounded-xl px-3 py-2 border border-black/[0.04] flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold truncate">{ing.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-extrabold text-[#FF5200] tabular-nums">{formatCupboardQty(ing.qty, ing.unit)}</span>
                      <button
                        onClick={() =>
                          setEditingSlot({
                            ...editingSlot,
                            ingredients: editingSlot.ingredients.filter((x) => x.id !== ing.id),
                          })
                        }
                        className="text-[#64748B] hover:text-[#EF4444] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="text"
                  value={newIngName}
                  onChange={(e) => setNewIngName(e.target.value)}
                  placeholder="Batter, Rice, Salt..."
                  className="col-span-6 px-3 py-2 rounded-xl bg-white text-xs border border-black/[0.06] outline-none"
                />
                <input
                  type="number"
                  value={newIngQty}
                  onChange={(e) => setNewIngQty(e.target.value)}
                  className="col-span-3 px-2 py-2 rounded-xl bg-white text-xs font-bold border border-black/[0.06] outline-none"
                />
                <select
                  value={newIngUnit}
                  onChange={(e) => setNewIngUnit(e.target.value as BaseUnit)}
                  className="col-span-3 px-1.5 py-2 rounded-xl bg-white text-xs font-bold border border-black/[0.06] outline-none"
                >
                  <option value="g">g</option>
                  <option value="ml">ml</option>
                  <option value="pcs">pcs</option>
                </select>
              </div>
              <button
                type="button"
                onClick={addIngredientToEditor}
                className="w-full py-2 rounded-full bg-white border border-black/10 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ingredient to Dish
              </button>
            </div>

            <button
              onClick={() => {
                onUpdateSlot(activeDay.dayKey, editingSlot);
                setEditingSlot(null);
              }}
              className="w-full py-3.5 rounded-full bg-[#FF5200] text-white font-bold text-sm shadow-lg shadow-[#FF5200]/25 cursor-pointer"
            >
              Save Meal Plan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
