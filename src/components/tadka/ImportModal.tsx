"use client";

import React, { useState } from "react";
import { Link2, Loader2, Sparkles, X } from "lucide-react";
import type { Recipe } from "@/types/recipe";

interface ImportModalProps {
  onClose: () => void;
  onImported: (recipe: Recipe) => void;
}

export default function ImportModal({ onClose, onImported }: ImportModalProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/swiggy/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_recipe", text }),
      });
      const data = await res.json();
      if (data.ok && data.recipe) {
        onImported(data.recipe);
      } else {
        setError(data.error || "Could not parse recipe.");
      }
    } catch {
      setError("Import failed. Try pasting recipe ingredients.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FDF5EE] rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#FF5200] text-white flex items-center justify-center">
              <Link2 className="w-4 h-4" />
            </span>
            <h3 className="font-serif-editorial text-xl font-bold">Import Reel or Recipe</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleImport} className="space-y-3">
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste an Instagram Reel URL, YouTube link, or recipe notes (e.g., Paneer Bhurji with 200g paneer, 2 tomatoes, coriander)..."
            className="w-full rounded-2xl bg-white p-3.5 text-xs text-[#18181B] border border-black/[0.06] outline-none resize-none"
          />
          {error && <p className="text-xs text-[#EF4444] font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="w-full py-3.5 rounded-full bg-[#FF5200] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Parse &amp; Scale with Tadka</span>
          </button>
        </form>
      </div>
    </div>
  );
}
