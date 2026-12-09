"use client";

import React, { useMemo, useState } from "react";
import { Clock, Link2, Search, ShoppingCart, Star, Zap } from "lucide-react";
import { CATEGORIES } from "@/data/recipes";
import { scaleIngredients } from "@/lib/scaler";
import type { KitchenProfile, Recipe } from "@/types/recipe";

interface HomeScreenProps {
  recipes: Recipe[];
  profile: KitchenProfile;
  swiggyConnected: boolean;
  onOpenRecipe: (r: Recipe) => void;
  onOrderMissing: (r: Recipe) => void;
  onOpenImport: () => void;
  onConnectSwiggy: () => void;
}

const TINT_BG: Record<Recipe["cardTint"], string> = {
  peach: "bg-[#FAD2BB]",
  mint: "bg-[#DDF6E8]",
  sky: "bg-[#E0F2FE]",
  saffron: "bg-[#FEF3C7]",
};

export default function HomeScreen({
  recipes,
  profile,
  swiggyConnected,
  onOpenRecipe,
  onOrderMissing,
  onOpenImport,
  onConnectSwiggy,
}: HomeScreenProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (profile.diet === "jain" && r.diet !== "jain") return false;
      if (profile.diet === "veg" && r.diet === "non-veg") return false;
      if (activeCategory !== "All" && !r.tags.includes(activeCategory) && r.cuisine !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [recipes, profile.diet, activeCategory, query]);

  const heroRecipe = filtered.find((r) => r.isHero) || filtered[0] || recipes[0];
  const gridRecipes = filtered.filter((r) => r.id !== heroRecipe?.id);

  const heroMissing = useMemo(() => {
    if (!heroRecipe) return { count: 0, total: 0 };
    const scaled = scaleIngredients(heroRecipe, profile.householdSize, "homeStyle", profile.pantryStaples, profile.inventory);
    const miss = scaled.filter((i) => !i.inPantry);
    return {
      count: miss.length,
      total: miss.reduce((a, b) => a + b.estimatedPrice, 0),
    };
  }, [heroRecipe, profile.householdSize, profile.pantryStaples, profile.inventory]);

  return (
    <div className="space-y-4 pb-28">
      {/* Top Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <div className="flex items-center gap-1">
            <span className="font-serif-editorial text-2xl font-extrabold tracking-tight text-[#18181B]">
              Tadka
            </span>
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#FF5200] text-white text-[9px] font-bold -mt-3">
              •
            </span>
          </div>
          <p className="text-sm text-[#18181B]/75 font-medium -mt-0.5">{greeting}</p>
        </div>

        <button
          onClick={onConnectSwiggy}
          className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer ${
            swiggyConnected
              ? "bg-[#0050FF] text-white shadow-[#0050FF]/25"
              : "bg-[#0050FF] text-white shadow-[#0050FF]/25"
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-[#A4FFFD] fill-[#A4FFFD]" />
          <span>{swiggyConnected ? "Instamart • 10 mins" : "Link Instamart OTP"}</span>
        </button>
      </header>

      {/* Search + Paste Reel Link */}
      <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 border border-black/[0.05] shadow-sm">
        <Search className="w-4 h-4 text-[#64748B] shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search recipes or paste Reel link..."
          className="w-full bg-transparent text-sm text-[#18181B] placeholder:text-[#64748B] outline-none"
        />
        <button
          onClick={onOpenImport}
          title="Import recipe from Instagram Reel, YouTube, or text"
          className="w-8 h-8 rounded-full bg-[#FF5200] text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer hover:brightness-105"
        >
          <Link2 className="w-4 h-4" />
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? "bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25"
                  : "bg-[#F5E6D8] text-[#18181B] hover:bg-[#FAD2BB]/70"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Hero Dish Card */}
      {heroRecipe && (
        <div
          onClick={() => onOpenRecipe(heroRecipe)}
          className="relative rounded-[28px] overflow-hidden shadow-lg border border-black/[0.04] cursor-pointer group"
        >
          <div className="aspect-[16/10] w-full bg-[#18181B]">
            <img
              src={heroRecipe.imageUrl}
              alt={heroRecipe.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

          <div className="absolute bottom-0 inset-x-0 p-4 space-y-2.5 text-white">
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold leading-tight">
              {heroRecipe.title}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF5200] text-white">
                <Clock className="w-3 h-3" /> {heroRecipe.prepMinutes + heroRecipe.cookMinutes} min
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981] text-white">
                <Star className="w-3 h-3 fill-white" /> {heroRecipe.rating} ({heroRecipe.ratingCount})
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOrderMissing(heroRecipe);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0050FF] text-white hover:brightness-110 cursor-pointer ml-auto"
              >
                <ShoppingCart className="w-3 h-3" />
                <span>
                  {heroMissing.count > 0
                    ? `Order ${heroMissing.count} Missing • ₹${heroMissing.total}`
                    : "Ready in Pantry ✓"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tonight's Cravings — 2-Column Pastel Bento Grid */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-serif-editorial text-lg font-bold">Tonight&apos;s Cravings</h3>
          <span className="text-[11px] font-semibold text-[#64748B]">{gridRecipes.length} dishes</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {gridRecipes.map((r) => (
            <div
              key={r.id}
              onClick={() => onOpenRecipe(r)}
              className={`${TINT_BG[r.cardTint]} rounded-[24px] p-3.5 relative overflow-hidden min-h-[148px] flex flex-col justify-between border border-black/[0.04] shadow-sm cursor-pointer active:scale-[0.98] transition`}
            >
              <div className="pr-14">
                <h4 className="font-serif-editorial text-base font-bold leading-snug text-[#18181B]">
                  {r.title}
                </h4>
                <p className="text-[10.5px] font-semibold text-[#18181B]/60 mt-1">
                  {r.macrosPerServing.proteinG}g Protein
                </p>
              </div>

              <img
                src={r.imageUrl}
                alt={r.title}
                className="w-20 h-20 rounded-full object-cover absolute -right-2.5 top-1/2 -translate-y-1/2 shadow-md border-2 border-white/80"
              />

              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 text-[11px] font-bold text-[#18181B] tabular-nums">
                  <Clock className="w-3 h-3 text-[#FF5200]" />
                  {r.prepMinutes + r.cookMinutes}m
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOrderMissing(r);
                  }}
                  title="Quick Instamart Cart"
                  className="w-7 h-7 rounded-full bg-[#0050FF] text-white flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
