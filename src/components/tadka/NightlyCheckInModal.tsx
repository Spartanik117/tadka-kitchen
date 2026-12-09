"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Minus, Moon, Plus, X } from "lucide-react";
import { formatCupboardQty } from "@/data/virtualStoreCatalog";
import { collectDayDeductions, type NightlyDeductionItem } from "@/lib/scaler";
import type { KitchenInventoryItem, MealPlanDay } from "@/types/recipe";

interface NightlyCheckInModalProps {
  day: MealPlanDay;
  inventory: KitchenInventoryItem[];
  onClose: () => void;
  onSubmit: (
    dayKey: string,
    madeSlotIds: string[],
    deductions: Array<{ inventoryId: string; deductQty: number }>
  ) => void;
}

export default function NightlyCheckInModal({
  day,
  inventory,
  onClose,
  onSubmit,
}: NightlyCheckInModalProps) {
  const [madeSlots, setMadeSlots] = useState<string[]>(() => day.slots.map((s) => s.id));

  const computedDeductions = useMemo(
    () => collectDayDeductions(day, inventory, new Set(madeSlots)),
    [day, inventory, madeSlots]
  );

  const [deductions, setDeductions] = useState<NightlyDeductionItem[]>(computedDeductions);

  useEffect(() => {
    setDeductions(computedDeductions);
  }, [computedDeductions]);

  const toggleSlot = (slotId: string) => {
    setMadeSlots((prev) => (prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FDF5EE] text-[#18181B] rounded-t-[32px] sm:rounded-[32px] p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#18181B] text-[#A4FFFD] flex items-center justify-center">
              <Moon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-serif-editorial text-xl font-bold leading-tight">
                Nightly Kitchen Check-In
              </h2>
              <p className="text-[11px] text-[#64748B]">
                {day.dayName} {day.dateNum} · Confirm what was cooked today
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Meal Checklist */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            1. Which meals were made today?
          </div>
          {day.slots.map((s) => {
            const made = madeSlots.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => toggleSlot(s.id)}
                className={`w-full rounded-2xl p-3 border text-left flex items-center gap-3 cursor-pointer transition ${
                  made ? "bg-white border-[#FF5200]/40 shadow-xs" : "bg-white/50 border-black/[0.05] opacity-60"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                    made ? "bg-[#FF5200] border-[#FF5200] text-white" : "bg-white border-black/20"
                  }`}
                >
                  {made && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold">{s.slot}: {s.title}</div>
                  {s.sides.length > 0 && (
                    <div className="text-[10.5px] text-[#64748B] truncate">+ {s.sides.join(", ")}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 2. Total Cupboard Items to Deduct */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            2. Deduct from Ghar Ka Cupboard ({deductions.filter((d) => d.checked).length} items)
          </div>
          {deductions.length === 0 ? (
            <div className="bg-white rounded-2xl p-3 text-xs text-[#64748B]">
              No matching cupboard stock to deduct for the selected meals.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {deductions.map((d) => {
                const step = d.unit === "pcs" ? 1 : d.deductQty >= 200 ? 50 : 10;
                return (
                  <div key={d.inventoryId} className="bg-white rounded-2xl px-3 py-2 border border-black/[0.04] flex items-center justify-between gap-2">
                    <button
                      onClick={() =>
                        setDeductions((prev) =>
                          prev.map((x) => (x.inventoryId === d.inventoryId ? { ...x, checked: !x.checked } : x))
                        )
                      }
                      className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          d.checked ? "bg-[#10B981] border-[#10B981] text-white" : "bg-white border-black/20"
                        }`}
                      >
                        {d.checked && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{d.name}</div>
                        <div className="text-[10px] text-[#64748B]">Stock: {formatCupboardQty(d.available, d.unit)}</div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() =>
                          setDeductions((prev) =>
                            prev.map((x) =>
                              x.inventoryId === d.inventoryId ? { ...x, deductQty: Math.max(0, x.deductQty - step) } : x
                            )
                          )
                        }
                        className="w-6 h-6 rounded-full bg-[#FDF5EE] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-extrabold tabular-nums w-14 text-center">
                        −{formatCupboardQty(d.deductQty, d.unit)}
                      </span>
                      <button
                        onClick={() =>
                          setDeductions((prev) =>
                            prev.map((x) =>
                              x.inventoryId === d.inventoryId
                                ? { ...x, deductQty: Math.min(x.available, x.deductQty + step) }
                                : x
                            )
                          )
                        }
                        className="w-6 h-6 rounded-full bg-[#FDF5EE] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={() =>
            onSubmit(
              day.dayKey,
              madeSlots,
              deductions
                .filter((d) => d.checked && d.deductQty > 0)
                .map((d) => ({ inventoryId: d.inventoryId, deductQty: d.deductQty }))
            )
          }
          className="w-full py-3.5 rounded-full bg-[#10B981] text-white font-bold text-sm shadow-lg shadow-[#10B981]/25 cursor-pointer"
        >
          Submit Day &amp; Update Cupboard ✓
        </button>
      </div>
    </div>
  );
}
