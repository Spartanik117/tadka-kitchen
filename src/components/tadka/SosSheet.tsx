"use client";

import React, { useState } from "react";
import { Bike, Sparkles } from "lucide-react";
import { DEFAULT_SOS_FIXES } from "@/data/recipesPart1";
import type { Recipe, SosIssue } from "@/types/recipe";

interface SosSheetProps {
  recipe: Recipe;
  onClose: () => void;
  onEmergencyOrder: (query: string) => void;
}

export default function SosSheet({ recipe, onClose, onEmergencyOrder }: SosSheetProps) {
  const fixes = recipe.sosFixes.length > 0 ? recipe.sosFixes : DEFAULT_SOS_FIXES;
  const [selectedIssue, setSelectedIssue] = useState<SosIssue>(fixes[0].issue);
  const activeFix = fixes.find((f) => f.issue === selectedIssue) || fixes[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end justify-center">
      <div className="w-full max-w-lg bg-[#FDF5EE] text-[#18181B] rounded-t-[32px] p-5 pb-6 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-[#18181B]/20 mx-auto" />

        <div className="flex items-center justify-between">
          <h2 className="font-serif-editorial text-2xl font-bold">Save My Dish • Instant Fix</h2>
          <span className="w-8 h-8 rounded-full bg-[#FF5200] text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
        </div>

        {/* 6 Problem Pills */}
        <div className="grid grid-cols-3 gap-2">
          {fixes.map((fix) => {
            const active = fix.issue === selectedIssue;
            return (
              <button
                key={fix.issue}
                onClick={() => setSelectedIssue(fix.issue)}
                className={`py-2.5 px-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  active ? "bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25" : "bg-[#EFE6DC] text-[#18181B]"
                }`}
              >
                {fix.label}
              </button>
            );
          })}
        </div>

        {/* 30-Second Fix Card */}
        <div className="bg-white rounded-[24px] p-4 border border-black/[0.04] shadow-sm space-y-3">
          <h3 className="text-base font-extrabold text-[#18181B] text-center">{activeFix.headline}</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {activeFix.steps.slice(0, 3).map((stepText, idx) => (
              <div key={idx} className="flex flex-col items-center text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-[#FEF3C7] border border-[#FF5200]/20 flex items-center justify-center font-serif-editorial text-lg font-bold text-[#FF5200]">
                  {idx + 1}
                </div>
                <p className="text-[11px] font-medium text-[#18181B]/85 leading-snug">{stepText}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 10-Min Emergency Instamart Order */}
        <div className="bg-[#0050FF] rounded-[22px] p-3.5 text-white flex items-center justify-between gap-3 shadow-lg shadow-[#0050FF]/25">
          <div className="text-xs font-bold leading-snug">
            Out of Key Rescue Item?
          </div>
          <button
            onClick={() => onEmergencyOrder(activeFix.emergencyQuery)}
            className="px-3.5 py-2 rounded-full bg-white text-[#0050FF] text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Bike className="w-3.5 h-3.5" />
            <span>{activeFix.emergencyLabel}</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3.5 rounded-full bg-[#18181B] text-white font-bold text-sm cursor-pointer"
        >
          Back to Cooking
        </button>
      </div>
    </div>
  );
}
