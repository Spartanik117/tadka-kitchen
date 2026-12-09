"use client";

import React, { useState } from "react";
import { Check, Flame, Sparkles, Utensils, Zap } from "lucide-react";
import type { DietPref, KitchenProfile } from "@/types/recipe";

interface OnboardingSheetProps {
  profile: KitchenProfile;
  swiggyConnected: boolean;
  onComplete: (next: Partial<KitchenProfile>) => void;
  onConnectSwiggy: () => void;
}

const DIETS: { id: DietPref; label: string; desc: string }[] = [
  { id: "veg", label: "Vegetarian", desc: "Paneer, dals, sabzis" },
  { id: "eggetarian", label: "Eggetarian", desc: "Veg + egg dishes" },
  { id: "non-veg", label: "Non-Veg", desc: "All meats & seafood" },
  { id: "jain", label: "Jain", desc: "No onion, no garlic" },
];

const APPLIANCES = ["Pressure Cooker", "Air Fryer", "OTG Oven", "Induction"];
const PRESETS: KitchenProfile["householdPreset"][] = ["Bachelor", "Couple", "Family", "Hostel"];

export default function OnboardingSheet({
  profile,
  swiggyConnected,
  onComplete,
  onConnectSwiggy,
}: OnboardingSheetProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [diet, setDiet] = useState<DietPref>(profile.diet);
  const [size, setSize] = useState(profile.householdSize);
  const [preset, setPreset] = useState<KitchenProfile["householdPreset"]>(profile.householdPreset);
  const [appliances, setAppliances] = useState<string[]>(profile.appliances);

  const toggleApp = (a: string) => {
    setAppliances((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#18181B]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FDF5EE] rounded-t-[32px] sm:rounded-[32px] p-6 shadow-2xl border border-black/[0.06] space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#FF5200] text-white flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-serif-editorial text-xl font-bold leading-tight">Welcome to Tadka</h2>
              <p className="text-[11px] text-[#64748B]">Step {step} of 2 · Kitchen Setup</p>
            </div>
          </div>
          <button
            onClick={() => onComplete({ onboarded: true, diet, householdSize: size, householdPreset: preset, appliances })}
            className="text-xs font-semibold text-[#64748B] hover:text-[#18181B] cursor-pointer"
          >
            Skip
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Diet Preference</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {DIETS.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDiet(d.id)}
                    className={`p-3 rounded-2xl text-left border transition cursor-pointer ${
                      diet === d.id
                        ? "bg-[#FF5200]/10 border-[#FF5200] text-[#18181B]"
                        : "bg-white border-black/[0.05] text-[#18181B]"
                    }`}
                  >
                    <div className="text-sm font-bold flex items-center justify-between">
                      {d.label}
                      {diet === d.id && <Check className="w-4 h-4 text-[#FF5200]" />}
                    </div>
                    <div className="text-[11px] text-[#64748B]">{d.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Household Size</label>
                <span className="text-sm font-bold text-[#FF5200] tabular-nums">{size} People</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                {PRESETS.map((p, idx) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPreset(p);
                      setSize(idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 4 : 3);
                    }}
                    className={`flex-1 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      preset === p ? "bg-[#FF5200] text-white border-[#FF5200]" : "bg-white border-black/[0.06] text-[#18181B]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Appliances</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {APPLIANCES.map((a) => {
                  const active = appliances.includes(a);
                  return (
                    <button
                      key={a}
                      onClick={() => toggleApp(a)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        active ? "bg-[#DDF6E8] border-[#10B981]/40 text-[#065F46]" : "bg-white border-black/[0.06] text-[#64748B]"
                      }`}
                    >
                      {active ? "✓ " : ""}{a}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3.5 rounded-full bg-[#FF5200] text-white font-bold text-sm shadow-lg shadow-[#FF5200]/25 hover:brightness-105 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Utensils className="w-4 h-4" /> Continue to Instamart Sync
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[24px] bg-[#0050FF] text-white p-5 space-y-3 shadow-xl shadow-[#0050FF]/25">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A4FFFD] text-[#0033AA] text-xs font-bold">
                <Zap className="w-3.5 h-3.5 fill-current" /> Swiggy Instamart MCP
              </div>
              <h3 className="font-serif-editorial text-2xl font-bold leading-snug">
                Never double-buy salt, haldi, or oil again.
              </h3>
              <p className="text-xs text-white/85 leading-relaxed">
                Sign in once with your Swiggy phone OTP via OAuth 2.1. Tadka auto-detects your kitchen staples and pushes missing ingredients to your live Instamart cart in 1 tap.
              </p>

              {swiggyConnected ? (
                <div className="py-2.5 px-4 rounded-full bg-[#DDF6E8] text-[#065F46] text-xs font-bold text-center">
                  ✓ Swiggy Instamart Connected
                </div>
              ) : (
                <button
                  onClick={onConnectSwiggy}
                  className="w-full py-3 rounded-full bg-white text-[#0050FF] font-bold text-sm hover:bg-[#FDF5EE] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Connect Swiggy with OTP →
                </button>
              )}
            </div>

            <button
              onClick={() => onComplete({ onboarded: true, diet, householdSize: size, householdPreset: preset, appliances })}
              className="w-full py-3.5 rounded-full bg-[#18181B] text-white font-bold text-sm cursor-pointer"
            >
              {swiggyConnected ? "Enter Tadka Kitchen" : "Skip for now & Explore"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
