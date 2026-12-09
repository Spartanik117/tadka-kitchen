"use client";

import React, { useEffect, useState } from "react";
import { CalendarDays, Home, Link2, Refrigerator, User } from "lucide-react";
import { DEFAULT_PANTRY_STAPLES, INITIAL_WEEKLY_PLAN, RECIPES } from "@/data/recipes";
import { INITIAL_CUPBOARD_INVENTORY } from "@/data/virtualStoreCatalog";
import {
  creditOrderToStore,
  deductCookedFromStore,
  mergeFamilyPlanWithCupboard,
  scaleIngredients,
} from "@/lib/scaler";
import { haversineKm } from "@/lib/instamartMatcher";
import type {
  CartMatchItem,
  CookingStyle,
  KitchenInventoryItem,
  KitchenProfile,
  MealPlanDay,
  PlannedSlot,
  Recipe,
} from "@/types/recipe";
import HomeScreen from "./HomeScreen";
import ImportModal from "./ImportModal";
import NightlyCheckInModal from "./NightlyCheckInModal";
import OnboardingSheet from "./OnboardingSheet";
import PantryScreen from "./PantryScreen";
import PlannerScreen from "./PlannerScreen";
import ProfileScreen from "./ProfileScreen";
import RecipeDetailScreen from "./RecipeDetailScreen";
import SmartCartScreen from "./SmartCartScreen";
import StoveModeScreen from "./StoveModeScreen";

type NavTab = "home" | "pantry" | "planner" | "profile";

const DEFAULT_PROFILE: KitchenProfile = {
  onboarded: false,
  diet: "non-veg",
  householdSize: 4,
  householdPreset: "Family",
  appliances: ["Pressure Cooker", "Induction"],
  pantryStaples: DEFAULT_PANTRY_STAPLES,
  inventory: INITIAL_CUPBOARD_INVENTORY,
  fridgeItems: ["Malai Paneer", "Hybrid Tomatoes"],
  savedIds: ["paneer-lababdar"],
  recentIds: [],
  isPro: false,
  dishesCooked: 7,
  savedRupees: 1420,
  streakDays: 4,
  householdMembers: ["You", "Home Kitchen"],
};

const STORAGE_KEY = "tadka_kitchen_profile_v2";
const PLAN_KEY = "tadka_weekly_plan_v2";

export default function TadkaApp() {
  const [recipes, setRecipes] = useState<Recipe[]>(RECIPES);
  const [profile, setProfile] = useState<KitchenProfile>(DEFAULT_PROFILE);
  const [plan, setPlan] = useState<MealPlanDay[]>(INITIAL_WEEKLY_PLAN);
  const [hydrated, setHydrated] = useState(false);

  const [tab, setTab] = useState<NavTab>("home");
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [servings, setServings] = useState(4);
  const [style, setStyle] = useState<CookingStyle>("restaurantRich");

  const [cartContext, setCartContext] = useState<{
    title: string;
    servingsLabel: string;
    missing: ReturnType<typeof scaleIngredients>;
    skipped: ReturnType<typeof scaleIngredients>;
  } | null>(null);

  const [inStoveMode, setInStoveMode] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [checkInDayKey, setCheckInDayKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [swiggyConnected, setSwiggyConnected] = useState(false);
  const [addresses, setAddresses] = useState<Array<{ id: string; label: string; addressLine: string; lat?: number; lng?: number }>>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [locality, setLocality] = useState("Bengaluru");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4000);
  };

  const handleMatchGpsLocation = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      showToast("GPS not available in this browser.");
      return;
    }
    const coordsAddresses = addresses.filter(
      (a) => typeof a.lat === "number" && typeof a.lng === "number"
    );
    if (coordsAddresses.length === 0) {
      showToast("Saved Swiggy addresses do not include GPS coordinates.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let best = coordsAddresses[0];
        let bestDist = haversineKm(latitude, longitude, best.lat!, best.lng!);
        for (let i = 1; i < coordsAddresses.length; i++) {
          const cand = coordsAddresses[i];
          const d = haversineKm(latitude, longitude, cand.lat!, cand.lng!);
          if (d < bestDist) {
            best = cand;
            bestDist = d;
          }
        }
        setSelectedAddressId(best.id);
        setLocality(best.addressLine);
        showToast(`Delivering to nearest address: ${best.label} (${bestDist.toFixed(1)} km)`);
      },
      () => {
        showToast("Location permission denied. Select address manually.");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    try {
      const savedProf = localStorage.getItem(STORAGE_KEY);
      if (savedProf) {
        const parsed = JSON.parse(savedProf);
        setProfile({
          ...DEFAULT_PROFILE,
          ...parsed,
          inventory: Array.isArray(parsed.inventory) && parsed.inventory.length > 0 ? parsed.inventory : INITIAL_CUPBOARD_INVENTORY,
        });
      }
      const savedPlan = localStorage.getItem(PLAN_KEY);
      if (savedPlan) {
        const parsedPlan = JSON.parse(savedPlan);
        if (Array.isArray(parsedPlan) && Array.isArray(parsedPlan[0]?.slots)) setPlan(parsedPlan);
      }
    } catch {
      // ignore
    }
    setHydrated(true);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("swiggy") === "connected") {
      showToast("Swiggy Instamart connected via OTP!");
      window.history.replaceState({}, "", "/");
    } else if (params.get("swiggy") === "error") {
      const reason = params.get("reason");
      showToast(reason ? `Swiggy login failed: ${reason}` : "Swiggy OTP login cancelled or failed.");
      window.history.replaceState({}, "", "/");
    }

    fetch("/api/swiggy/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setSwiggyConnected(Boolean(d.connected));
        if (Array.isArray(d.addresses) && d.addresses.length > 0) {
          setAddresses(d.addresses);
          setSelectedAddressId(d.addressId || d.addresses[0].id);
          setLocality(d.addresses[0].addressLine);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    } catch {
      // ignore
    }
  }, [plan, hydrated]);

  const handleConnectSwiggy = async () => {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      showToast("Open http://localhost:3000 on PC once to complete Swiggy OTP (OAuth redirects to localhost).");
      return;
    }
    try {
      showToast("Opening Swiggy OTP login...");
      const res = await fetch("/api/swiggy/auth", { cache: "no-store" });
      const data = await res.json();
      if (data.authUrl) window.location.href = data.authUrl;
      else showToast(data.error || "Could not start Swiggy OAuth.");
    } catch {
      showToast("Failed to reach Swiggy MCP auth endpoint.");
    }
  };

  const openRecipeDetail = (r: Recipe) => {
    setActiveRecipe(r);
    setServings(profile.householdSize || r.baseServings);
    setStyle("homeStyle");
  };

  const openCartForRecipe = (r: Recipe, selectedIds?: string[]) => {
    const sc = scaleIngredients(r, servings || profile.householdSize, style, profile.pantryStaples, profile.inventory);
    const missing = sc.filter((i) => !i.inPantry && (!selectedIds || selectedIds.includes(i.id)));
    const skipped = sc.filter((i) => i.inPantry);
    setCartContext({
      title: r.title,
      servingsLabel: `${servings || profile.householdSize} Servings`,
      missing,
      skipped,
    });
  };

  const handleEmergencyOrder = (query: string) => {
    setInStoveMode(false);
    setCartContext({
      title: activeRecipe?.title ? `${activeRecipe.title} Rescue` : "SOS Kitchen Rescue",
      servingsLabel: "10-Min Express",
      missing: [
        {
          id: "sos_item",
          name: query,
          baseQty: 1,
          unit: "pcs",
          isPantryStaple: false,
          scalingCurve: "linear",
          instamartQuery: query,
          estimatedPrice: 68,
          packLabel: "1 pack",
          substitutes: [],
          scaledQty: 1,
          qtyLabel: "1 pack",
          neededBaseQty: 1,
          baseUnit: "pcs",
          inPantry: false,
          status: "missing",
          shortfallQty: 1,
          statusLabel: "SOS Express",
        },
      ],
      skipped: [],
    });
  };

  const handleOrderWeekly = () => {
    const merged = mergeFamilyPlanWithCupboard(plan, profile.inventory);
    setCartContext({
      title: "Family Weekly Meal Plan",
      servingsLabel: `${profile.householdSize} People`,
      missing: merged.items.map((m, idx) => ({
        id: `wk_${idx}`,
        name: m.name,
        baseQty: 1,
        unit: "pcs",
        isPantryStaple: false,
        scalingCurve: "linear",
        instamartQuery: m.instamartQuery,
        estimatedPrice: m.estimatedPrice,
        packLabel: m.packLabel,
        substitutes: [],
        scaledQty: 1,
        qtyLabel: m.totalQtyLabel,
        neededBaseQty: 1,
        baseUnit: "pcs",
        inPantry: false,
        status: "missing",
        shortfallQty: 1,
        statusLabel: "Weekly plan",
      })),
      skipped: [],
    });
  };

  const handleSyncOrdersMcp = async () => {
    try {
      const res = await fetch("/api/swiggy/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_orders", addressId: selectedAddressId || undefined }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
        setProfile((p) => ({
          ...p,
          inventory: creditOrderToStore(
            p.inventory,
            data.items.slice(0, 8).map((name: string) => ({
              name,
              addQty: 250,
              unit: "g" as const,
              instamartQuery: name,
            }))
          ),
        }));
        showToast(`Imported ${Math.min(8, data.items.length)} Swiggy items into your Cupboard!`);
      } else {
        showToast("No recent Instamart items found.");
      }
    } catch {
      showToast("Could not sync Instamart orders.");
    }
  };

  const handleOrderRestock = (ordered: CartMatchItem[]) => {
    setProfile((p) => ({
      ...p,
      inventory: creditOrderToStore(
        p.inventory,
        ordered.map((it) => ({
          name: it.ingredientName,
          addQty: 250 * it.quantity,
          unit: "g" as const,
          instamartQuery: it.selected.displayName,
          estimatedPrice: it.selected.offerPrice,
        }))
      ),
    }));
  };

  const handleUpdateSlot = (dayKey: string, updatedSlot: PlannedSlot) => {
    setPlan((prev) =>
      prev.map((d) =>
        d.dayKey !== dayKey
          ? d
          : { ...d, slots: d.slots.map((s) => (s.id === updatedSlot.id ? updatedSlot : s)) }
      )
    );
    showToast(`${updatedSlot.slot} updated!`);
  };

  if (inStoveMode && activeRecipe) {
    return (
      <StoveModeScreen
        recipe={activeRecipe}
        servings={servings}
        style={style}
        pantryStaples={profile.pantryStaples}
        inventory={profile.inventory}
        onExit={() => setInStoveMode(false)}
        onConfirmDeductions={(deductions) => {
          setInStoveMode(false);
          setProfile((p) => {
            const { nextInventory, newlyLow } = deductCookedFromStore(p.inventory, deductions);
            if (newlyLow.length > 0) {
              showToast(`Cooked ${activeRecipe.title}! Low now: ${newlyLow.map((x) => x.name).join(", ")}`);
            } else {
              showToast(`Cooked ${activeRecipe.title}! Cupboard updated.`);
            }
            return {
              ...p,
              inventory: nextInventory,
              dishesCooked: p.dishesCooked + 1,
              savedRupees: p.savedRupees + 240,
            };
          });
        }}
        onEmergencyOrder={handleEmergencyOrder}
      />
    );
  }

  if (cartContext) {
    return (
      <SmartCartScreen
        dishTitle={cartContext.title}
        servingsLabel={cartContext.servingsLabel}
        missingIngredients={cartContext.missing}
        skippedStaples={cartContext.skipped}
        swiggyConnected={swiggyConnected}
        addresses={addresses}
        selectedAddressId={selectedAddressId}
        onSelectAddress={setSelectedAddressId}
        onUseGpsLocation={handleMatchGpsLocation}
        onBack={() => setCartContext(null)}
        onConnectSwiggy={handleConnectSwiggy}
        onOrderRestock={handleOrderRestock}
      />
    );
  }

  if (activeRecipe) {
    const isSaved = profile.savedIds.includes(activeRecipe.id);
    return (
      <RecipeDetailScreen
        recipe={activeRecipe}
        servings={servings}
        style={style}
        pantryStaples={profile.pantryStaples}
        inventory={profile.inventory}
        isSaved={isSaved}
        onChangeServings={setServings}
        onChangeStyle={setStyle}
        onToggleSave={() =>
          setProfile((p) => ({
            ...p,
            savedIds: isSaved ? p.savedIds.filter((id) => id !== activeRecipe.id) : [...p.savedIds, activeRecipe.id],
          }))
        }
        onBack={() => setActiveRecipe(null)}
        onStartStoveMode={() => setInStoveMode(true)}
        onOpenCart={(ids) => openCartForRecipe(activeRecipe, ids)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF5EE]">
      <main className="max-w-lg mx-auto px-4 pt-3">
        {tab === "home" && (
          <HomeScreen
            recipes={recipes}
            profile={profile}
            swiggyConnected={swiggyConnected}
            onOpenRecipe={openRecipeDetail}
            onOrderMissing={(r) => openCartForRecipe(r)}
            onOpenImport={() => setShowImport(true)}
            onConnectSwiggy={handleConnectSwiggy}
          />
        )}

        {tab === "pantry" && (
          <PantryScreen
            recipes={recipes}
            profile={profile}
            swiggyConnected={swiggyConnected}
            onUpdateInventoryItem={(id, nextQty) =>
              setProfile((p) => ({
                ...p,
                inventory: p.inventory.map((it) =>
                  it.id === id ? { ...it, qtyRemaining: nextQty, lastUpdatedAt: Date.now() } : it
                ),
              }))
            }
            onRemoveInventoryItem={(id) =>
              setProfile((p) => ({
                ...p,
                inventory: p.inventory.filter((it) => it.id !== id),
              }))
            }
            onAddInventoryItem={(item: KitchenInventoryItem) =>
              setProfile((p) => {
                const exists = p.inventory.some((x) => x.id === item.id || x.name.toLowerCase() === item.name.toLowerCase());
                return {
                  ...p,
                  inventory: exists
                    ? p.inventory.map((x) =>
                        x.id === item.id || x.name.toLowerCase() === item.name.toLowerCase()
                          ? { ...x, qtyRemaining: x.qtyRemaining + item.qtyRemaining, lastUpdatedAt: Date.now() }
                          : x
                      )
                    : [item, ...p.inventory],
                };
              })
            }
            onToggleFridgeItem={(name) =>
              setProfile((p) => ({
                ...p,
                fridgeItems: p.fridgeItems.includes(name)
                  ? p.fridgeItems.filter((s) => s !== name)
                  : [...p.fridgeItems, name],
              }))
            }
            onAddCustomFridge={(name) =>
              setProfile((p) => ({
                ...p,
                fridgeItems: p.fridgeItems.includes(name) ? p.fridgeItems : [...p.fridgeItems, name],
              }))
            }
            onSyncOrdersMcp={handleSyncOrdersMcp}
            onOpenRecipe={openRecipeDetail}
          />
        )}

        {tab === "planner" && (
          <PlannerScreen
            recipes={recipes}
            plan={plan}
            profile={profile}
            onBack={() => setTab("home")}
            onUpdateSlot={handleUpdateSlot}
            onOpenCheckIn={(dk) => setCheckInDayKey(dk)}
            onOrderWeekly={handleOrderWeekly}
            onUpgradePro={() => {
              setProfile((p) => ({ ...p, isPro: true }));
              showToast("Tadka Pro unlocked! Weekly merged cart ready.");
            }}
          />
        )}

        {tab === "profile" && (
          <ProfileScreen
            recipes={recipes}
            profile={profile}
            swiggyConnected={swiggyConnected}
            locality={locality}
            onConnectSwiggy={handleConnectSwiggy}
            onTogglePro={() => setProfile((p) => ({ ...p, isPro: !p.isPro }))}
            onOpenRecipe={openRecipeDetail}
            onAddMember={(name) =>
              setProfile((p) => ({
                ...p,
                householdMembers: [...p.householdMembers, name],
              }))
            }
            onResetOnboarding={() => setProfile((p) => ({ ...p, onboarded: false }))}
          />
        )}
      </main>

      <nav className="fixed bottom-4 inset-x-0 z-30 px-4 pointer-events-none">
        <div className="pointer-events-auto max-w-md mx-auto bg-white/95 backdrop-blur-md rounded-full px-3 py-2 border border-black/[0.06] shadow-2xl grid grid-cols-5 items-center">
          {(
            [
              { id: "home", label: "Home", Icon: Home },
              { id: "import", label: "Import", Icon: Link2 },
              { id: "planner", label: "Planner", Icon: CalendarDays },
              { id: "pantry", label: "Cupboard", Icon: Refrigerator },
              { id: "profile", label: "Profile", Icon: User },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => {
                  if (id === "import") setShowImport(true);
                  else setTab(id);
                }}
                className={`flex flex-col items-center gap-0.5 py-1 rounded-full transition cursor-pointer ${
                  active ? "text-[#FF5200]" : "text-[#64748B] hover:text-[#18181B]"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px] font-bold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div className="fixed top-4 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div className="bg-[#18181B] text-white px-4 py-2.5 rounded-full text-xs font-bold shadow-xl">
            {toast}
          </div>
        </div>
      )}

      {hydrated && !profile.onboarded && (
        <OnboardingSheet
          profile={profile}
          swiggyConnected={swiggyConnected}
          onComplete={(next) => setProfile((p) => ({ ...p, ...next }))}
          onConnectSwiggy={handleConnectSwiggy}
        />
      )}

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onImported={(newRec) => {
            setRecipes((prev) => [newRec, ...prev]);
            setShowImport(false);
            openRecipeDetail(newRec);
          }}
        />
      )}

      {checkInDayKey && (
        <NightlyCheckInModal
          day={plan.find((d) => d.dayKey === checkInDayKey) || plan[0]}
          inventory={profile.inventory}
          onClose={() => setCheckInDayKey(null)}
          onSubmit={(dayKey, madeSlotIds, deductions) => {
            setCheckInDayKey(null);
            setPlan((prev) =>
              prev.map((d) =>
                d.dayKey !== dayKey
                  ? d
                  : {
                      ...d,
                      checkedInAt: Date.now(),
                      slots: d.slots.map((s) => ({ ...s, checkedMade: madeSlotIds.includes(s.id) })),
                    }
              )
            );
            setProfile((p) => {
              const { nextInventory, newlyLow } = deductCookedFromStore(p.inventory, deductions);
              if (newlyLow.length > 0) {
                showToast(`Day checked in! Running low: ${newlyLow.map((x) => x.name).join(", ")}`);
              } else {
                showToast(`Day checked in! ${deductions.length} cupboard items updated.`);
              }
              return {
                ...p,
                inventory: nextInventory,
                dishesCooked: p.dishesCooked + madeSlotIds.length,
              };
            });
          }}
        />
      )}
    </div>
  );
}
