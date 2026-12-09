"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Award,
  Check,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { ScaledIngredient } from "@/lib/scaler";
import type { CartMatchItem, CartSkuVariant } from "@/types/recipe";

function getIngredientVisual(name: string): { emoji: string; bg: string } {
  const s = name.toLowerCase();
  if (/paneer|cheese|malai/.test(s)) return { emoji: "🧀", bg: "bg-amber-50" };
  if (/milk|cream|dahi|curd|yogurt/.test(s)) return { emoji: "🥛", bg: "bg-sky-50" };
  if (/butter|ghee/.test(s)) return { emoji: "🧈", bg: "bg-yellow-50" };
  if (/tomato/.test(s)) return { emoji: "🍅", bg: "bg-red-50" };
  if (/onion|pyaz/.test(s)) return { emoji: "🧅", bg: "bg-purple-50" };
  if (/potato|aloo/.test(s)) return { emoji: "🥔", bg: "bg-amber-50" };
  if (/garlic|ginger|lehsun|adrak/.test(s)) return { emoji: "🧄", bg: "bg-orange-50" };
  if (/chilli|mirch|pepper|capsicum/.test(s)) return { emoji: "🌶️", bg: "bg-rose-50" };
  if (/spinach|palak|coriander|mint|pudina|curry leaf|dhaniya|methi|kasuri/.test(s)) return { emoji: "🌿", bg: "bg-emerald-50" };
  if (/chicken|mutton|prawn|fish/.test(s)) return { emoji: "🍗", bg: "bg-orange-50" };
  if (/egg/.test(s)) return { emoji: "🥚", bg: "bg-amber-50" };
  if (/rice|basmati|poha|atta|flour|noodle|bread|pav|batter/.test(s)) return { emoji: "🍚", bg: "bg-stone-100" };
  if (/dal|lentil|chana|rajma|moong|toor|peanut|cashew|kaju/.test(s)) return { emoji: "🥜", bg: "bg-yellow-50" };
  if (/oil|vinegar|sauce|soy/.test(s)) return { emoji: "🫗", bg: "bg-amber-50" };
  if (/chocolate|cocoa|sugar|jaggery|honey/.test(s)) return { emoji: "🍫", bg: "bg-stone-100" };
  if (/lemon|lime/.test(s)) return { emoji: "🍋", bg: "bg-lime-50" };
  if (/turmeric|haldi|cumin|jeera|garam|masala|spice|cardamom|elaichi|clove|cinnamon|saffron|kesar|salt|mustard|rai/.test(s)) return { emoji: "🧂", bg: "bg-orange-50" };
  return { emoji: "🛒", bg: "bg-[#FDF5EE]" };
}

interface SmartCartScreenProps {
  dishTitle: string;
  servingsLabel: string;
  missingIngredients: ScaledIngredient[];
  skippedStaples: ScaledIngredient[];
  swiggyConnected: boolean;
  addresses: Array<{ id: string; label: string; addressLine: string }>;
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  onUseGpsLocation?: () => void;
  onBack: () => void;
  onConnectSwiggy: () => void;
  onOrderRestock: (items: CartMatchItem[]) => void;
}

export default function SmartCartScreen({
  dishTitle,
  servingsLabel,
  missingIngredients,
  skippedStaples,
  swiggyConnected,
  addresses,
  selectedAddressId,
  onSelectAddress,
  onUseGpsLocation,
  onBack,
  onConnectSwiggy,
  onOrderRestock,
}: SmartCartScreenProps) {
  const [items, setItems] = useState<CartMatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLiveMcp, setIsLiveMcp] = useState(false);
  const [swapForId, setSwapForId] = useState<string | null>(null);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [inventoryResults, setInventoryResults] = useState<CartSkuVariant[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [pushing, setPushing] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadMatches() {
      setLoading(true);
      setMatchError(null);

      if (!swiggyConnected || missingIngredients.length === 0) {
        if (!cancelled) {
          setItems([]);
          setIsLiveMcp(false);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch("/api/swiggy/mcp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "match_cart",
            addressId: selectedAddressId || undefined,
            items: missingIngredients.map((i) => ({
              ingredientId: i.id,
              ingredientName: i.name,
              neededQtyLabel: i.qtyLabel,
              neededBaseQty: i.shortfallQty || i.neededBaseQty,
              baseUnit: i.baseUnit,
              substitutes: i.substitutes,
              reasonTag: i.status === "insufficient" ? i.statusLabel : undefined,
              instamartQuery: i.instamartQuery,
              estimatedPrice: i.estimatedPrice,
              packLabel: i.packLabel,
            })),
          }),
        });
        const data = await res.json();
        if (!cancelled && data.ok && Array.isArray(data.matches)) {
          setItems(data.matches);
          setIsLiveMcp(true);
        } else if (!cancelled) {
          setItems([]);
          setMatchError(data?.error || "Could not match live Instamart SKUs. Please retry.");
        }
      } catch {
        if (!cancelled) {
          setItems([]);
          setMatchError("Network error while reaching Swiggy Instamart MCP.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMatches();
    return () => {
      cancelled = true;
    };
  }, [missingIngredients, swiggyConnected, selectedAddressId]);

  const updateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((it) => (it.ingredientId === id ? { ...it, quantity: Math.max(0, it.quantity + delta) } : it))
    );
  };

  const swapVariant = (id: string, variant: CartSkuVariant) => {
    if (!variant.inStock) return;
    setItems((prev) =>
      prev.map((it) => {
        if (it.ingredientId !== id) return it;
        const nextAlts = [it.selected, ...it.alternatives.filter((a) => a.spinId !== variant.spinId)];
        return {
          ...it,
          selected: variant,
          outOfStock: false,
          quantity: it.quantity > 0 ? it.quantity : 1,
          alternatives: nextAlts,
        };
      })
    );
    setSwapForId(null);
  };

  const runInventorySearch = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || !swiggyConnected) return;
    setInventoryLoading(true);
    try {
      const res = await fetch("/api/swiggy/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search_inventory",
          addressId: selectedAddressId || undefined,
          query: q,
        }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.variants)) {
        setInventoryResults(data.variants);
      }
    } catch {
      // keep existing results
    } finally {
      setInventoryLoading(false);
    }
  };

  const openInventoryPicker = (item: CartMatchItem) => {
    setSwapForId(item.ingredientId);
    setInventoryQuery(item.ingredientName);
    const seed = item.outOfStock ? item.alternatives : [item.selected, ...item.alternatives];
    setInventoryResults(seed);
    if (swiggyConnected) {
      void runInventorySearch(item.ingredientName);
    }
  };

  const activeItems = items.filter((i) => i.quantity > 0);
  const totalAmount = activeItems.reduce((acc, i) => acc + i.selected.offerPrice * i.quantity, 0);
  const savedStaplesRupees = skippedStaples.reduce((acc, s) => acc + s.estimatedPrice, 0);

  const handleSyncToInstamart = async () => {
    if (!swiggyConnected) {
      onConnectSwiggy();
      return;
    }
    setPushing(true);
    setOrderStatus(null);
    try {
      // Clean Replace Mode: replaces any old leftover items in Instamart cart with just this recipe
      const pushRes = await fetch("/api/swiggy/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "push_cart",
          addressId: selectedAddressId || undefined,
          items: activeItems.map((i) => ({ spinId: i.selected.spinId, quantity: i.quantity })),
        }),
      });
      const pushData = await pushRes.json();
      if (!pushData.ok) {
        setOrderStatus(pushData.error || "Could not sync cart to Swiggy Instamart.");
        return;
      }

      setOrderStatus("Clean recipe cart synced to Swiggy Instamart (old cart items replaced).");
      setShowCheckoutConfirm(true);
    } catch {
      setOrderStatus("Network error syncing with Swiggy MCP.");
    } finally {
      setPushing(false);
    }
  };

  const openSwiggyApp = () => {
    setShowCheckoutConfirm(false);
    if (typeof window === "undefined") return;
    const isAndroid = /Android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.location.href =
        "intent://instamart/cart#Intent;scheme=swiggy;package=in.swiggy.android;S.browser_fallback_url=https%3A%2F%2Fwww.swiggy.com%2Finstamart;end";
      return;
    }
    window.location.href = "swiggy://instamart";
    window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        window.open("https://www.swiggy.com/instamart", "_blank", "noopener,noreferrer");
      }
    }, 1200);
  };

  const swapTarget = items.find((i) => i.ingredientId === swapForId);

  return (
    <div className="min-h-screen bg-[#FDF5EE] pb-32">
      {/* Instamart Royal Blue Header */}
      <div className="bg-[#0050FF] text-white px-4 pt-5 pb-6 rounded-b-[28px] shadow-lg">
        <div className="max-w-lg mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">Smart Cart</h1>
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#A4FFFD] text-[#0033AA] text-xs font-extrabold">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Swiggy Instamart • Delivery in 11 mins</span>
            </div>
            <p className="text-xs text-white/85">
              Clean recipe cart for <span className="font-bold text-white">{dishTitle}</span> ({servingsLabel})
            </p>

            {addresses.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-full">
                <div className="flex items-center gap-1.5 bg-white/15 rounded-full px-3 py-1 text-[11px] max-w-full">
                  <MapPin className="w-3.5 h-3.5 text-[#A4FFFD] shrink-0" />
                  <select
                    value={selectedAddressId}
                    onChange={(e) => onSelectAddress(e.target.value)}
                    className="bg-transparent text-white font-semibold outline-none truncate max-w-[220px]"
                  >
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id} className="text-[#18181B]">
                        {a.label}: {a.addressLine}
                      </option>
                    ))}
                  </select>
                </div>
                {onUseGpsLocation && (
                  <button
                    type="button"
                    onClick={onUseGpsLocation}
                    className="inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer shrink-0"
                    title="Auto-select nearest saved Swiggy address using GPS"
                  >
                    <LocateFixed className="w-3 h-3 text-[#A4FFFD]" />
                    <span>Use GPS</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-4 space-y-3">
        {skippedStaples.length > 0 && (
          <div className="bg-[#DDF6E8] rounded-full px-4 py-2 text-xs font-bold text-[#065F46] flex items-center justify-center gap-1.5 border border-[#10B981]/20 text-center">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {skippedStaples.length} items sufficient in cupboard auto-removed (Saved ₹{savedStaplesRupees})
            </span>
          </div>
        )}

        {!swiggyConnected ? (
          <div className="bg-white rounded-[28px] p-6 border border-black/[0.06] shadow-sm text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF6FF] text-[#0050FF] flex items-center justify-center">
              <ShoppingCart className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif-editorial text-xl font-bold text-[#18181B]">
                Connect Swiggy via OTP
              </h2>
              <p className="text-xs text-[#64748B] leading-relaxed max-w-xs mx-auto">
                Smart Cart connects directly to your Swiggy Instamart dark store to match live prices, brands, and product photos for{" "}
                <strong className="text-[#18181B]">{missingIngredients.length} missing ingredients</strong>.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={onConnectSwiggy}
                className="w-full py-3.5 rounded-full bg-[#0050FF] text-white text-sm font-bold shadow-md hover:brightness-110 cursor-pointer"
              >
                Connect Swiggy OTP
              </button>
              <button
                onClick={onBack}
                className="w-full py-2.5 rounded-full bg-[#FDF5EE] text-[#18181B] text-xs font-bold cursor-pointer"
              >
                Back to Recipe
              </button>
            </div>
          </div>
        ) : (
          <>
            {orderStatus && (
              <div className="bg-[#DDF6E8] border border-[#10B981]/30 text-[#065F46] rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{orderStatus}</span>
              </div>
            )}

            {matchError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3.5 text-xs font-semibold">
                {matchError}
              </div>
            )}

            {loading ? (
              <div className="py-16 flex flex-col items-center gap-2 text-[#64748B] text-xs font-semibold">
                <Loader2 className="w-6 h-6 animate-spin text-[#0050FF]" />
                <span>Matching live Swiggy Instamart dark-store SKUs...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="bg-[#DDF6E8] rounded-[24px] p-6 text-center space-y-2 border border-[#10B981]/20">
                <p className="font-serif-editorial text-lg font-bold text-[#065F46]">Nothing to Order!</p>
                <p className="text-xs text-[#065F46]/80">Every ingredient needed for this recipe is already in your Home Cupboard.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
              <div
                key={item.ingredientId}
                className="bg-white rounded-[22px] p-3.5 border border-black/[0.05] shadow-sm flex items-center gap-3"
              >
                <div className={`w-16 h-16 rounded-2xl ${item.selected.imageUrl && !brokenImages[item.selected.spinId] ? "bg-[#FDF5EE]" : getIngredientVisual(item.ingredientName || item.selected.displayName).bg} border border-black/[0.04] flex items-center justify-center overflow-hidden shrink-0`}>
                  {item.selected.imageUrl && !brokenImages[item.selected.spinId] ? (
                    <img
                      src={item.selected.imageUrl}
                      alt={item.selected.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [item.selected.spinId]: true }))}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-2xl leading-none select-none" aria-hidden="true">
                      {getIngredientVisual(item.ingredientName || item.selected.displayName).emoji}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="text-sm font-bold text-[#18181B] truncate">{item.selected.displayName}</h3>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {item.selected.brandName ? `${item.selected.brandName} · ` : ""}
                    {item.selected.quantityDescription} • Need {item.neededQtyLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    {item.selected.isPartnerBrand && !item.outOfStock && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#0050FF] text-[10px] font-bold border border-[#0050FF]/15">
                        <Award className="w-2.5 h-2.5" /> Brand Partner
                      </span>
                    )}
                    {item.outOfStock ? (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                        Out of stock at nearby dark store
                      </span>
                    ) : (
                      item.reasonTag && (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                          {item.reasonTag}
                        </span>
                      )
                    )}
                  </div>
                  <div className="text-base font-extrabold text-[#18181B] mt-0.5 tabular-nums flex items-baseline gap-1.5">
                    {item.outOfStock ? (
                      <span className="text-xs font-bold text-red-600">Unavailable</span>
                    ) : (
                      <>
                        <span>₹{item.selected.offerPrice * Math.max(1, item.quantity)}</span>
                        {item.selected.mrp > item.selected.offerPrice && (
                          <span className="text-xs font-medium text-[#94A3B8] line-through">
                            ₹{item.selected.mrp * Math.max(1, item.quantity)}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  {(swiggyConnected || item.alternatives.length > 0) && (
                    <button
                      onClick={() => openInventoryPicker(item)}
                      className="px-2.5 py-1 rounded-full border border-black/15 text-[11px] font-bold text-[#18181B] flex items-center gap-1 cursor-pointer hover:bg-[#FDF5EE]"
                    >
                      <ArrowRightLeft className="w-3 h-3" /> {item.outOfStock ? "Pick Alt" : "Choose"}
                    </button>
                  )}
                  {!item.outOfStock && (
                    <div className="flex items-center bg-[#FF5200] text-white rounded-lg overflow-hidden">
                      <button onClick={() => updateQty(item.ingredientId, -1)} className="px-2 py-1 cursor-pointer">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 py-1 bg-white text-[#18181B] text-xs font-extrabold tabular-nums">
                        {item.quantity}
                      </span>
                      <button onClick={() => updateQty(item.ingredientId, 1)} className="px-2 py-1 cursor-pointer">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Checkout Footer */}
      {activeItems.length > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-30 px-4">
          <div className="max-w-lg mx-auto bg-white rounded-[26px] p-4 border border-black/[0.06] shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-base font-extrabold text-[#18181B] tabular-nums">
                {activeItems.length} Items • ₹{totalAmount} Total
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#DDF6E8] text-[#065F46] text-[11px] font-bold">
                Clean Recipe Cart
              </span>
            </div>

            <button
              disabled={pushing}
              onClick={() => handleSyncToInstamart()}
              className="w-full py-3.5 rounded-full bg-[#0050FF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#0050FF]/30 cursor-pointer disabled:opacity-50"
            >
              {pushing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>
                {swiggyConnected
                  ? isLiveMcp
                    ? "Push Clean Cart & Checkout"
                    : "Push to Swiggy Instamart"
                  : "Connect Swiggy OTP to Checkout"}
              </span>
              <ArrowRight className="w-4 h-4 text-[#A4FFFD]" />
            </button>
          </div>
        </div>
      )}

      {/* Instamart Inventory Picker Drawer */}
      {swapTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-lg bg-[#FDF5EE] rounded-t-[28px] p-5 space-y-3 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif-editorial text-lg font-bold">Choose from Instamart</h3>
                <p className="text-xs text-[#64748B]">
                  For {swapTarget.ingredientName} • Need {swapTarget.neededQtyLabel}
                </p>
              </div>
              <button onClick={() => setSwapForId(null)} className="p-1.5 rounded-full bg-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {swiggyConnected && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runInventorySearch(inventoryQuery);
                }}
                className="flex items-center gap-2"
              >
                <div className="flex-1 flex items-center gap-2 bg-white rounded-full px-3 py-2 border border-black/[0.08]">
                  <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                  <input
                    type="text"
                    value={inventoryQuery}
                    onChange={(e) => setInventoryQuery(e.target.value)}
                    placeholder="Search Instamart brands & pack sizes..."
                    className="w-full text-xs font-medium bg-transparent outline-none text-[#18181B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={inventoryLoading}
                  className="px-3.5 py-2 rounded-full bg-[#0050FF] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {inventoryLoading ? "..." : "Search"}
                </button>
              </form>
            )}

            {inventoryLoading ? (
              <div className="py-10 flex flex-col items-center gap-2 text-xs text-[#64748B] font-semibold">
                <Loader2 className="w-5 h-5 animate-spin text-[#0050FF]" />
                <span>Fetching live dark-store stock &amp; pack sizes...</span>
              </div>
            ) : inventoryResults.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B]">
                No matching Instamart items found. Try another search term above.
              </div>
            ) : (
              <div className="space-y-2">
                {inventoryResults.map((alt) => {
                  const isCurrent = alt.spinId === swapTarget.selected.spinId;
                  return (
                    <button
                      key={alt.spinId}
                      disabled={!alt.inStock}
                      onClick={() => swapVariant(swapTarget.ingredientId, alt)}
                      className={`w-full bg-white rounded-2xl p-3 border flex items-center gap-3 text-left transition ${
                        !alt.inStock
                          ? "opacity-55 border-black/[0.04] cursor-not-allowed"
                          : isCurrent
                            ? "border-[#0050FF] ring-1 ring-[#0050FF]/30 cursor-pointer"
                            : "border-black/[0.05] hover:border-[#0050FF] cursor-pointer"
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl ${alt.imageUrl && !brokenImages[alt.spinId] ? "bg-[#FDF5EE]" : getIngredientVisual(alt.displayName).bg} border border-black/[0.04] flex items-center justify-center overflow-hidden shrink-0`}>
                        {alt.imageUrl && !brokenImages[alt.spinId] ? (
                          <img
                            src={alt.imageUrl}
                            alt={alt.displayName}
                            referrerPolicy="no-referrer"
                            onError={() => setBrokenImages((prev) => ({ ...prev, [alt.spinId]: true }))}
                            className="w-full h-full object-contain p-0.5"
                          />
                        ) : (
                          <span className="text-xl leading-none select-none" aria-hidden="true">
                            {getIngredientVisual(alt.displayName).emoji}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-[#18181B] truncate">{alt.displayName}</div>
                        <div className="text-xs text-[#64748B]">
                          {alt.brandName ? `${alt.brandName} · ` : ""}
                          {alt.quantityDescription}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {alt.isPartnerBrand && alt.inStock && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#0050FF] text-[10px] font-bold">
                              <Award className="w-2.5 h-2.5" /> Partner Pick
                            </span>
                          )}
                          {!alt.inStock && (
                            <span className="inline-block px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                              Out of Stock
                            </span>
                          )}
                          {isCurrent && alt.inStock && (
                            <span className="inline-block px-1.5 py-0.5 rounded-full bg-[#DDF6E8] text-[#065F46] text-[10px] font-bold">
                              Selected
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold text-[#0050FF] tabular-nums">₹{alt.offerPrice}</div>
                        {alt.mrp > alt.offerPrice && (
                          <div className="text-[11px] text-[#94A3B8] line-through tabular-nums">₹{alt.mrp}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Confirmation Sheet */}
      {showCheckoutConfirm && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#FDF5EE] rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-xl font-bold">Confirm Instamart Order</h3>
              <button onClick={() => setShowCheckoutConfirm(false)} className="p-1.5 rounded-full bg-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#64748B]">
              Your clean {activeItems.length}-item recipe cart (₹{totalAmount}) is synced to Swiggy Instamart. Open the Swiggy app to review and pay.
            </p>
            <button
              onClick={openSwiggyApp}
              className="w-full py-3.5 rounded-full bg-[#0050FF] text-white text-sm font-bold shadow-md hover:brightness-110 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Pay in Swiggy App (₹{totalAmount})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
