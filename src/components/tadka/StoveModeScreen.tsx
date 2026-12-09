"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  Timer,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { formatCupboardQty } from "@/data/virtualStoreCatalog";
import { scaleIngredients } from "@/lib/scaler";
import type { ActiveTimer, CookingStyle, KitchenInventoryItem, Recipe } from "@/types/recipe";
import SosSheet from "./SosSheet";

interface StoveModeScreenProps {
  recipe: Recipe;
  servings: number;
  style: CookingStyle;
  pantryStaples: string[];
  inventory: KitchenInventoryItem[];
  onExit: () => void;
  onConfirmDeductions: (deductions: Array<{ inventoryId: string; deductQty: number }>) => void;
  onEmergencyOrder: (query: string) => void;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [880, 1108].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.42);
    });
  } catch {
    // ignore audio block
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function StoveModeScreen({
  recipe,
  servings,
  style,
  pantryStaples,
  inventory,
  onExit,
  onConfirmDeductions,
  onEmergencyOrder,
}: StoveModeScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [voiceOn, setVoiceOn] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [whistleCount, setWhistleCount] = useState(0);
  const [showSos, setShowSos] = useState(false);
  const [showDeductModal, setShowDeductModal] = useState(false);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const step = recipe.steps[stepIndex];

  // Prepare editable Post-Cook Deduction Checklist for matched cupboard items
  const initialDeductions = useMemo(() => {
    const scaled = scaleIngredients(recipe, servings, style, pantryStaples, inventory);
    return scaled
      .filter((s) => s.cupboardItem && s.cupboardItem.qtyRemaining > 0)
      .map((s) => ({
        inventoryId: s.cupboardItem!.id,
        name: s.cupboardItem!.name,
        unit: s.cupboardItem!.unit,
        available: s.cupboardItem!.qtyRemaining,
        deductQty: Math.min(s.cupboardItem!.qtyRemaining, s.neededBaseQty),
        checked: true,
      }));
  }, [recipe, servings, style, pantryStaples, inventory]);

  const [deductions, setDeductions] = useState(initialDeductions);

  useEffect(() => {
    setWhistleCount(0);
    if (autoSpeak && "speechSynthesis" in window && step) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(`${step.title}. ${step.instruction}`);
      utt.lang = "en-IN";
      window.speechSynthesis.speak(utt);
    }
  }, [stepIndex, autoSpeak, step]);

  useEffect(() => {
    let active = true;
    async function acquire() {
      try {
        if ("wakeLock" in navigator) {
          const lock = await (
            navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }
          ).wakeLock.request("screen");
          if (active) wakeLockRef.current = lock;
        }
      } catch {
        // unsupported
      }
    }
    acquire();
    return () => {
      active = false;
      wakeLockRef.current?.release().catch(() => {});
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.remainingSeconds <= 0) return t;
          const next = t.remainingSeconds - 1;
          if (next === 0) playChime();
          return { ...t, remainingSeconds: next, running: next > 0 };
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Bilingual Hinglish + English Voice Commands
  useEffect(() => {
    if (!voiceOn) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new (SpeechRec as new () => {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
      stop: () => void;
    })();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-IN";
    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1]?.[0]?.transcript?.toLowerCase() || "";
      if (last.includes("next") || last.includes("agla")) setStepIndex((i) => Math.min(recipe.steps.length - 1, i + 1));
      else if (last.includes("back") || last.includes("pichla") || last.includes("previous"))
        setStepIndex((i) => Math.max(0, i - 1));
      else if (last.includes("sos") || last.includes("bachao")) setShowSos(true);
      else if ((last.includes("repeat") || last.includes("dobara")) && "speechSynthesis" in window) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(recipe.steps[stepIndex]?.instruction || ""));
      }
    };
    try {
      rec.start();
    } catch {
      // ignore
    }
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  }, [voiceOn, recipe.steps, stepIndex]);

  const startStepTimer = () => {
    if (!step.timerSeconds) return;
    const label = step.timerLabel || `Step ${step.stepNumber}`;
    setTimers((prev) => {
      if (prev.some((t) => t.label === label && t.remainingSeconds > 0)) return prev;
      return [
        ...prev,
        {
          id: `tm_${Date.now()}`,
          label,
          totalSeconds: step.timerSeconds!,
          remainingSeconds: step.timerSeconds!,
          running: true,
          accent: prev.length % 2 === 0 ? "orange" : "cyan",
        },
      ];
    });
  };

  const highlightedParts = useMemo(() => {
    const text = step.instruction;
    const kws = step.highlightedIngredients;
    if (!kws.length) return [text];
    const escaped = kws.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")}|\\d+\\s*(?:mins?|whistles?|tsp|tbsp|g|ml))`, "gi");
    return text.split(regex);
  }, [step]);

  return (
    <div className="fixed inset-0 z-40 bg-[#121214] text-white flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
      <div className="max-w-lg mx-auto w-full space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            disabled={stepIndex === 0}
            className="w-9 h-9 rounded-full bg-[#1E1E22] flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold tracking-[0.18em] text-white/75 uppercase">TADKA • STOVE MODE</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAutoSpeak(!autoSpeak)}
              title="Auto read steps aloud"
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                autoSpeak ? "bg-[#FF5200] text-white" : "bg-[#1E1E22] text-white/75"
              }`}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={onExit}
              className="w-9 h-9 rounded-full bg-[#1E1E22] flex items-center justify-center cursor-pointer hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 space-y-1.5">
            <div className="flex gap-1">
              {recipe.steps.map((s, idx) => (
                <div key={s.stepNumber} className={`h-1.5 flex-1 rounded-full transition ${idx <= stepIndex ? "bg-[#FF5200]" : "bg-white/15"}`} />
              ))}
            </div>
            <div className="text-xs font-semibold text-white/75">
              Step {stepIndex + 1} of {recipe.steps.length}
            </div>
          </div>

          <button
            onClick={() => setVoiceOn(!voiceOn)}
            className={`px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
              voiceOn ? "border-[#10B981] bg-[#10B981]/15 text-[#A4FFFD]" : "border-[#FF5200]/50 bg-[#1E1E22] text-white/85"
            }`}
          >
            {voiceOn ? <Mic className="w-3.5 h-3.5 text-[#A4FFFD]" /> : <MicOff className="w-3.5 h-3.5 text-[#FF5200]" />}
            <span>{voiceOn ? 'Say "Next / Agla"' : "Voice Control"}</span>
          </button>
        </div>

        <div className="bg-[#1E1E22] rounded-[28px] p-5 sm:p-6 border border-white/[0.08] shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold leading-tight text-white">{step.title}</h1>
            <img src={recipe.imageUrl} alt={recipe.title} className="w-16 h-16 rounded-full object-cover border-2 border-white/20 shrink-0" />
          </div>

          <p className="text-xl sm:text-2xl font-medium leading-relaxed text-white/95">
            {highlightedParts.map((part, idx) =>
              idx % 2 === 1 ? (
                <span key={idx} className="text-[#FFA64D] font-bold">
                  {part}
                </span>
              ) : (
                <span key={idx}>{part}</span>
              )
            )}
          </p>

          <div className="flex flex-wrap gap-2">
            {step.timerSeconds && (
              <button
                onClick={startStepTimer}
                className="px-4 py-2.5 rounded-full bg-[#FF5200]/15 border border-[#FF5200]/50 text-[#FFA64D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-[#FF5200]/25"
              >
                <Timer className="w-4 h-4" />
                <span>Start {step.timerLabel || "Step"} ({formatClock(step.timerSeconds)})</span>
              </button>
            )}

            {step.whistles && (
              <button
                onClick={() => setWhistleCount((w) => Math.min(step.whistles!, w + 1))}
                className="px-4 py-2.5 rounded-full bg-[#A4FFFD]/15 border border-[#A4FFFD]/40 text-[#A4FFFD] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Whistles: {whistleCount} / {step.whistles} (Tap)</span>
              </button>
            )}
          </div>
        </div>

        {timers.length > 0 && (
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
            {timers.map((tm) => {
              const pct = Math.max(0, tm.remainingSeconds / tm.totalSeconds);
              const strokeCol = tm.accent === "orange" ? "#FF5200" : "#A4FFFD";
              return (
                <div
                  key={tm.id}
                  onClick={() =>
                    setTimers((prev) => prev.map((x) => (x.id === tm.id ? { ...x, running: !x.running } : x)))
                  }
                  className="bg-[#1E1E22] rounded-full px-3.5 py-2 border border-white/10 flex items-center gap-2.5 shrink-0 cursor-pointer"
                >
                  <svg className="w-7 h-7 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      stroke={strokeCol}
                      strokeWidth="3.5"
                      strokeDasharray={94.2}
                      strokeDashoffset={94.2 * (1 - pct)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-xs font-bold tabular-nums">
                    <span className="text-white/85">{tm.label}</span>
                    <span className="mx-1 text-white/40">•</span>
                    <span style={{ color: strokeCol }}>{formatClock(tm.remainingSeconds)}</span>
                  </div>
                  {tm.running ? <Pause className="w-3 h-3 text-white/50" /> : <Play className="w-3 h-3 text-white/50" />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="max-w-lg mx-auto w-full grid grid-cols-2 gap-3 pt-4">
        <button
          onClick={() => setShowSos(true)}
          className="py-4 px-4 rounded-full bg-[#1E1E22] border border-[#EF4444]/35 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-[#2A1B1E]"
        >
          <span className="px-1.5 py-0.5 rounded bg-[#EF4444] text-[10px] font-black">SOS</span>
          <span>Save My Dish</span>
        </button>

        {stepIndex < recipe.steps.length - 1 ? (
          <button
            onClick={() => setStepIndex((i) => i + 1)}
            className="py-4 px-4 rounded-full bg-[#FF5200] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF5200]/30 cursor-pointer hover:brightness-105"
          >
            <span>Next Step</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => {
              if (deductions.length > 0) setShowDeductModal(true);
              else onConfirmDeductions([]);
            }}
            className="py-4 px-4 rounded-full bg-[#10B981] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#10B981]/30 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Dish Ready!</span>
          </button>
        )}
      </div>

      {showSos && (
        <SosSheet
          recipe={recipe}
          onClose={() => setShowSos(false)}
          onEmergencyOrder={(q) => {
            setShowSos(false);
            onEmergencyOrder(q);
          }}
        />
      )}

      {/* Post-Cook Cupboard Deduction Confirmation Checklist */}
      {showDeductModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#FDF5EE] text-[#18181B] rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div>
              <h3 className="font-serif-editorial text-xl font-bold">Confirm Cupboard Usage</h3>
              <p className="text-xs text-[#64748B]">
                Adjust or uncheck what you used for {recipe.title} before deducting from Ghar Ka Cupboard:
              </p>
            </div>

            <div className="space-y-2">
              {deductions.map((d) => {
                const stepAmt = d.unit === "pcs" ? 1 : 10;
                return (
                  <div key={d.inventoryId} className="bg-white rounded-2xl p-3 border border-black/[0.05] flex items-center justify-between gap-2">
                    <button
                      onClick={() =>
                        setDeductions((prev) =>
                          prev.map((x) => (x.inventoryId === d.inventoryId ? { ...x, checked: !x.checked } : x))
                        )
                      }
                      className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                          d.checked ? "bg-[#FF5200] border-[#FF5200] text-white" : "bg-white border-black/20"
                        }`}
                      >
                        {d.checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{d.name}</div>
                        <div className="text-[10.5px] text-[#64748B]">Have {formatCupboardQty(d.available, d.unit)}</div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() =>
                          setDeductions((prev) =>
                            prev.map((x) =>
                              x.inventoryId === d.inventoryId
                                ? { ...x, deductQty: Math.max(0, x.deductQty - stepAmt) }
                                : x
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
                                ? { ...x, deductQty: Math.min(x.available, x.deductQty + stepAmt) }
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

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onConfirmDeductions([])}
                className="py-3 rounded-full bg-white border border-black/10 text-xs font-bold cursor-pointer"
              >
                Skip Deduction
              </button>
              <button
                onClick={() =>
                  onConfirmDeductions(
                    deductions.filter((d) => d.checked && d.deductQty > 0).map((d) => ({ inventoryId: d.inventoryId, deductQty: d.deductQty }))
                  )
                }
                className="py-3 rounded-full bg-[#10B981] text-white text-xs font-bold cursor-pointer"
              >
                Confirm &amp; Update Cupboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
