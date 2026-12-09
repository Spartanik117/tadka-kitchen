"use client";

import React, { useState } from "react";
import { Bookmark, Check, Crown, Flame, Plus, Sparkles, Users, Zap } from "lucide-react";
import type { KitchenProfile, Recipe } from "@/types/recipe";

interface ProfileScreenProps {
  recipes: Recipe[];
  profile: KitchenProfile;
  swiggyConnected: boolean;
  locality: string;
  onConnectSwiggy: () => void;
  onTogglePro: () => void;
  onOpenRecipe: (r: Recipe) => void;
  onAddMember: (name: string) => void;
  onResetOnboarding: () => void;
}

export default function ProfileScreen({
  recipes,
  profile,
  swiggyConnected,
  locality,
  onConnectSwiggy,
  onTogglePro,
  onOpenRecipe,
  onAddMember,
  onResetOnboarding,
}: ProfileScreenProps) {
  const [inviteName, setInviteName] = useState("");
  const savedRecipes = recipes.filter((r) => profile.savedIds.includes(r.id));

  const collections = [
    { title: "Weeknight 15-Min", count: recipes.filter((r) => r.tags.includes("15-Min Meals")).length, bg: "bg-[#FEF3C7]" },
    { title: "High-Protein Veg", count: recipes.filter((r) => r.diet === "veg" && r.tags.includes("High-Protein")).length, bg: "bg-[#DDF6E8]" },
    { title: "Sunday Feasts", count: recipes.filter((r) => r.tags.includes("Biryani") || r.tags.includes("Dinner")).length, bg: "bg-[#FAD2BB]" },
    { title: "Saved Favorites", count: savedRecipes.length, bg: "bg-[#E0F2FE]" },
  ];

  return (
    <div className="space-y-4 pb-28">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="font-serif-editorial text-2xl font-bold">Cookbook &amp; Kitchen</h1>
          <p className="text-xs text-[#64748B]">{locality || "Bengaluru • HMT Layout"}</p>
        </div>
        <button
          onClick={onResetOnboarding}
          className="px-3 py-1.5 rounded-full bg-white border border-black/[0.06] text-xs font-bold cursor-pointer"
        >
          Preferences
        </button>
      </div>

      {/* Swiggy Instamart OTP Connection Card */}
      <div className="bg-[#0050FF] text-white rounded-[24px] p-4 flex items-center justify-between gap-3 shadow-lg shadow-[#0050FF]/20">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#A4FFFD]">
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>{swiggyConnected ? "Swiggy Instamart Linked ✓" : "Swiggy Instamart Not Linked"}</span>
          </div>
          <p className="text-[11px] text-white/80">
            {swiggyConnected
              ? "Live dark-store SKUs, pantry sync & 1-tap cart active."
              : "Sign in via Swiggy OTP on localhost:3000 to share live session across desktop & mobile."}
          </p>
        </div>
        <button
          onClick={onConnectSwiggy}
          className="px-3.5 py-2 rounded-full bg-white text-[#0050FF] text-xs font-extrabold shrink-0 cursor-pointer"
        >
          {swiggyConnected ? "Re-sync" : "Connect OTP"}
        </button>
      </div>

      {/* Cooking Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-[20px] p-3 border border-black/[0.04] text-center shadow-xs">
          <div className="text-xl font-extrabold text-[#FF5200] tabular-nums">{profile.dishesCooked}</div>
          <div className="text-[10.5px] font-semibold text-[#64748B]">Dishes Cooked</div>
        </div>
        <div className="bg-white rounded-[20px] p-3 border border-black/[0.04] text-center shadow-xs">
          <div className="text-xl font-extrabold text-[#10B981] tabular-nums">₹{profile.savedRupees.toLocaleString()}</div>
          <div className="text-[10.5px] font-semibold text-[#64748B]">Saved vs Delivery</div>
        </div>
        <div className="bg-white rounded-[20px] p-3 border border-black/[0.04] text-center shadow-xs">
          <div className="text-xl font-extrabold text-[#18181B] tabular-nums flex items-center justify-center gap-1">
            <Flame className="w-4 h-4 text-[#FF5200]" />
            {profile.streakDays}d
          </div>
          <div className="text-[10.5px] font-semibold text-[#64748B]">Cook Streak</div>
        </div>
      </div>

      {/* 2x2 Cookbook Collections */}
      <div>
        <h2 className="font-serif-editorial text-lg font-bold mb-2">Cookbook Collections</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {collections.map((c) => (
            <div key={c.title} className={`${c.bg} rounded-[22px] p-3.5 border border-black/[0.04]`}>
              <Bookmark className="w-4 h-4 text-[#18181B]/70 mb-2" />
              <div className="font-serif-editorial text-sm font-bold text-[#18181B]">{c.title}</div>
              <div className="text-[11px] font-semibold text-[#18181B]/65">{c.count} recipes</div>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Recipes List */}
      {savedRecipes.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#64748B]">Bookmarked</h3>
          {savedRecipes.map((r) => (
            <button
              key={r.id}
              onClick={() => onOpenRecipe(r)}
              className="w-full bg-white rounded-2xl p-2.5 border border-black/[0.04] flex items-center gap-3 text-left cursor-pointer"
            >
              <img src={r.imageUrl} alt={r.title} className="w-12 h-12 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-serif-editorial text-sm font-bold truncate">{r.title}</div>
                <div className="text-[11px] text-[#64748B]">{r.prepMinutes + r.cookMinutes}m • {r.macrosPerServing.proteinG}g Protein</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Shared Household Kitchen */}
      <div className="bg-white rounded-[24px] p-4 border border-black/[0.04] shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#FF5200]" />
            <h3 className="text-sm font-bold">Shared Household Kitchen</h3>
          </div>
          <span className="text-[11px] font-semibold text-[#64748B]">{profile.householdMembers.length} members</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {profile.householdMembers.map((m) => (
            <span key={m} className="px-3 py-1 rounded-full bg-[#FDF5EE] border border-black/[0.05] text-xs font-bold">
              {m}
            </span>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inviteName.trim()) {
              onAddMember(inviteName.trim());
              setInviteName("");
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Invite partner or flatmate..."
            className="flex-1 px-3 py-2 rounded-full bg-[#FDF5EE] text-xs outline-none border border-black/[0.06]"
          />
          <button type="submit" className="px-3 py-2 rounded-full bg-[#18181B] text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Invite
          </button>
        </form>
      </div>

      {/* Tadka Pro ₹49/mo Paywall Card */}
      <div className="bg-[#18181B] text-white rounded-[26px] p-5 space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5200] text-white text-xs font-extrabold">
            <Crown className="w-3.5 h-3.5" /> Tadka Pro
          </span>
          <span className="text-xs font-bold text-[#A4FFFD]">₹49/mo or ₹399/yr</span>
        </div>
        <h3 className="font-serif-editorial text-xl font-bold">
          {profile.isPro ? "Tadka Pro Active ✓" : "Unlock 7-Day Merged Carts & Cook Cards"}
        </h3>
        <ul className="text-xs text-white/80 space-y-1">
          <li>• 7-Day Weekly Meal Planner with auto-merged Instamart carts</li>
          <li>• Share with Cook WhatsApp Cards (Hindi, Kannada, Tamil, English)</li>
          <li>• High-Protein &amp; Low-Oil macro swap engine + Fridge Clear-Out</li>
        </ul>
        <button
          onClick={onTogglePro}
          className="w-full py-3 rounded-full bg-[#FF5200] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {profile.isPro ? (
            <>
              <Check className="w-4 h-4" /> Pro Active (Tap to Toggle Preview)
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Start Pro via UPI AutoPay (₹49/mo) →
            </>
          )}
        </button>
      </div>
    </div>
  );
}
