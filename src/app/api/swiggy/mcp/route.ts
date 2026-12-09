import { NextRequest, NextResponse } from "next/server";
import { pickBestInstamartSku, searchInstamartInventory, type RawProduct } from "@/lib/instamartMatcher";
import { getSafeOrigin, resolveSessionIdForRequest } from "@/lib/sessionSecurity";
import { callMcpToolSafe, getInstamartClient, readToolData } from "@/lib/swiggy";
import type { BaseUnit, CartMatchItem, Recipe } from "@/types/recipe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action as string;

    if (action === "import_recipe") {
      const rawText = String(body?.text || "").trim();
      const titleGuess = rawText.split("\n")[0]?.replace(/https?:\/\/\S+/g, "").trim() || "Imported Kitchen Recipe";
      const parsed: Recipe = {
        id: `imp_${Date.now()}`,
        slug: `imp-${Date.now()}`,
        title: titleGuess.slice(0, 46) || "Chef's Quick Tadka",
        subtitle: "Imported via Tadka Link & Text Parser",
        cuisine: "North Indian",
        diet: "veg",
        prepMinutes: 10,
        cookMinutes: 15,
        rating: 4.8,
        ratingCount: "New",
        baseServings: 2,
        macrosPerServing: { kcal: 360, proteinG: 16, carbsG: 34, fatG: 14 },
        tags: ["15-Min Meals", "One-Pot"],
        cardTint: "sky",
        imageUrl: "/images/paneer_butter_masala.png",
        ingredients: [
          { id: "imp-1", name: "Malai Paneer", baseQty: 200, unit: "g", isPantryStaple: false, scalingCurve: "linear", richnessRole: "protein", instamartQuery: "Malai Paneer 200g", estimatedPrice: 98, packLabel: "200g", substitutes: ["Tofu"] },
          { id: "imp-2", name: "Hybrid Tomatoes", baseQty: 250, unit: "g", isPantryStaple: false, scalingCurve: "linear", richnessRole: "base", instamartQuery: "Fresh Hybrid Tomatoes", estimatedPrice: 32, packLabel: "500g", substitutes: [] },
          { id: "imp-3", name: "Fresh Coriander", baseQty: 1, unit: "bunch", isPantryStaple: false, scalingCurve: "sublinear", richnessRole: "spice", instamartQuery: "Fresh Coriander", estimatedPrice: 15, packLabel: "100g", substitutes: [] },
          { id: "imp-4", name: "Salt, Haldi & Oil", baseQty: 1, unit: "tbsp", isPantryStaple: true, scalingCurve: "sublinear", richnessRole: "fat", instamartQuery: "Oil", estimatedPrice: 120, packLabel: "1L", substitutes: [] },
        ],
        steps: [
          { stepNumber: 1, title: "Prep & Temper Aromatics", instruction: rawText.slice(0, 140) || "Heat oil in a heavy pan, temper jeera and saute finely chopped aromatics.", timerSeconds: 240, timerLabel: "Temper Base", highlightedIngredients: ["Hybrid Tomatoes"] },
          { stepNumber: 2, title: "Fold Main Protein & Simmer", instruction: "Add Malai Paneer cubes and simmer gently for 5 mins. Garnish with Fresh Coriander.", timerSeconds: 300, timerLabel: "Simmer Dish", highlightedIngredients: ["Malai Paneer", "Fresh Coriander"] },
        ],
        sosFixes: [],
      };
      return NextResponse.json({ ok: true, recipe: parsed });
    }

    const sid = resolveSessionIdForRequest(req);
    if (!sid) {
      return NextResponse.json(
        { ok: false, authRequired: true, error: "Swiggy Instamart session not linked" },
        { status: 401 }
      );
    }
    const session = await getInstamartClient(sid, getSafeOrigin(req));
    const addressId = (body?.addressId as string) || session.addressId;

    try {
      if (action === "sync_pantry") {
        const goToRes = await callMcpToolSafe(session.client, {
          name: "your_go_to_items",
          arguments: { addressId },
        });
        const goToData = readToolData<{ products?: RawProduct[] }>(goToRes as never);
        const names = (goToData.products || [])
          .map((p) => p.displayName || "")
          .filter(Boolean)
          .slice(0, 16);
        return NextResponse.json({ ok: true, isLiveMcp: true, staples: names });
      }

      if (action === "sync_orders") {
        const goToRes = await callMcpToolSafe(session.client, {
          name: "your_go_to_items",
          arguments: { addressId },
        });
        const goToData = readToolData<{ products?: RawProduct[] }>(goToRes as never);
        let orderNames: string[] = [];
        try {
          const ordRes = await callMcpToolSafe(session.client, { name: "get_orders", arguments: {} });
          const ordData = readToolData<{ orders?: Array<{ items?: Array<{ name?: string }> }> }>(ordRes as never);
          orderNames = (ordData.orders || []).flatMap((o) => (o.items || []).map((i) => i.name || "")).filter(Boolean);
        } catch {
          // non-fatal
        }
        const names = Array.from(
          new Set([...(goToData.products || []).map((p) => p.displayName || "").filter(Boolean), ...orderNames])
        ).slice(0, 18);
        return NextResponse.json({ ok: true, isLiveMcp: true, items: names });
      }

      if (action === "search_inventory") {
        const query = String(body?.query || "").trim();
        if (!query) {
          return NextResponse.json({ ok: true, variants: [] });
        }
        const res = await callMcpToolSafe(session.client, {
          name: "search_products",
          arguments: { addressId, query },
        });
        const data = readToolData<{ products?: RawProduct[]; similarProducts?: RawProduct[] }>(res as never);
        const variants = searchInstamartInventory(
          data.products || [],
          data.similarProducts || [],
          query
        );
        return NextResponse.json({ ok: true, variants });
      }

      if (action === "match_cart") {
        const queries = (body?.items || []) as Array<{
          ingredientId: string;
          ingredientName: string;
          neededQtyLabel: string;
          neededBaseQty?: number;
          baseUnit?: BaseUnit;
          substitutes?: string[];
          reasonTag?: string;
          instamartQuery: string;
          estimatedPrice: number;
          packLabel: string;
        }>;

        const matches: CartMatchItem[] = await Promise.all(
          queries.map(async (q) => {
            const needQty = q.neededBaseQty || 0;
            const needUnit = q.baseUnit || "g";
            try {
              const res = await callMcpToolSafe(session.client, {
                name: "search_products",
                arguments: { addressId, query: q.instamartQuery },
              });
              const data = readToolData<{ products?: RawProduct[]; similarProducts?: RawProduct[] }>(res as never);
              const pick = pickBestInstamartSku(
                data.products || [],
                data.similarProducts || [],
                q.instamartQuery,
                needQty,
                needUnit
              );
              if (pick.selected) {
                return {
                  ingredientId: q.ingredientId,
                  ingredientName: q.ingredientName,
                  neededQtyLabel: q.neededQtyLabel,
                  reasonTag: q.reasonTag,
                  selected: pick.selected,
                  alternatives: pick.alternatives,
                  quantity: pick.quantity,
                  isLiveMcp: true,
                };
              }

              // Primary query out-of-stock in this dark store -> try first substitute!
              if (q.substitutes && q.substitutes.length > 0) {
                const subQuery = q.substitutes[0];
                const subRes = await callMcpToolSafe(session.client, {
                  name: "search_products",
                  arguments: { addressId, query: subQuery },
                });
                const subData = readToolData<{ products?: RawProduct[]; similarProducts?: RawProduct[] }>(subRes as never);
                const subPick = pickBestInstamartSku(
                  subData.products || [],
                  subData.similarProducts || [],
                  subQuery,
                  needQty,
                  needUnit
                );
                if (subPick.selected) {
                  return {
                    ingredientId: q.ingredientId,
                    ingredientName: q.ingredientName,
                    neededQtyLabel: q.neededQtyLabel,
                    reasonTag: `Primary OOS · Substitute: ${subQuery}`,
                    selected: subPick.selected,
                    alternatives: subPick.alternatives,
                    quantity: subPick.quantity,
                    isLiveMcp: true,
                  };
                }
              }

              // Completely out of stock at this dark store
              return {
                ingredientId: q.ingredientId,
                ingredientName: q.ingredientName,
                neededQtyLabel: q.neededQtyLabel,
                reasonTag: "Out of stock at nearby dark store",
                outOfStock: true,
                selected: {
                  spinId: `oos_${q.ingredientId}`,
                  displayName: `${q.instamartQuery} (Unavailable)`,
                  brandName: "Dark Store OOS",
                  quantityDescription: q.packLabel,
                  offerPrice: 0,
                  mrp: 0,
                  imageUrl: "",
                  inStock: false,
                },
                alternatives: [],
                quantity: 0,
                isLiveMcp: true,
              };
            } catch {
              // network fallback per item
            }
            return {
              ingredientId: q.ingredientId,
              ingredientName: q.ingredientName,
              neededQtyLabel: q.neededQtyLabel,
              reasonTag: q.reasonTag,
              selected: {
                spinId: `local_${q.ingredientId}`,
                displayName: q.instamartQuery,
                brandName: "Instamart",
                quantityDescription: q.packLabel,
                offerPrice: q.estimatedPrice,
                mrp: Math.round(q.estimatedPrice * 1.1),
                imageUrl: "",
                inStock: true,
              },
              alternatives: [],
              quantity: 1,
              isLiveMcp: false,
            };
          })
        );

        return NextResponse.json({ ok: true, isLiveMcp: true, addressId, matches });
      }

      if (action === "push_cart") {
        const items = (body?.items || []) as Array<{ spinId: string; quantity: number }>;
        const realItems = items.filter((it) => !it.spinId.startsWith("local_") && it.quantity > 0);
        if (realItems.length === 0) {
          return NextResponse.json({ ok: false, error: "No live Instamart SKUs in cart." }, { status: 400 });
        }
        const updateRes = await callMcpToolSafe(session.client, {
          name: "update_cart",
          arguments: { selectedAddressId: addressId, items: realItems },
        });
        const cartRes = await callMcpToolSafe(session.client, {
          name: "get_cart",
          arguments: { addressId },
        });
        return NextResponse.json({
          ok: true,
          updated: readToolData(updateRes as never),
          cart: readToolData(cartRes as never),
        });
      }

      if (action === "payment_options") {
        const res = await callMcpToolSafe(session.client, {
          name: "get_payment_options",
          arguments: { addressId },
        });
        return NextResponse.json({ ok: true, options: readToolData(res as never) });
      }

      if (action === "checkout") {
        const paymentMethod = (body?.paymentMethod as string) || "COD";
        const args: Record<string, unknown> = { addressId, paymentMethod };
        if (body?.intentApp) args.intentApp = body.intentApp;
        if (body?.generateUPIQR) args.generateUPIQR = true;
        const res = await callMcpToolSafe(session.client, {
          name: "checkout",
          arguments: args,
        });
        return NextResponse.json({ ok: true, order: readToolData(res as never) });
      }

      if (action === "check_payment") {
        const res = await callMcpToolSafe(session.client, {
          name: "check_payment_status",
          arguments: { paasId: body?.paasId, orderId: body?.orderId },
        });
        return NextResponse.json({ ok: true, status: readToolData(res as never) });
      }

      if (action === "confirm_order") {
        const res = await callMcpToolSafe(session.client, {
          name: "confirm_order",
          arguments: { orderId: body?.orderId },
        });
        return NextResponse.json({ ok: true, confirmed: readToolData(res as never) });
      }

      if (action === "track_order") {
        const res = await callMcpToolSafe(session.client, {
          name: "track_order",
          arguments: { orderId: body?.orderId },
        });
        return NextResponse.json({ ok: true, tracking: readToolData(res as never) });
      }

      return NextResponse.json({ ok: false, error: "Unknown MCP action" }, { status: 400 });
    } finally {
      await session.transport.close().catch(() => {});
    }
  } catch (err: unknown) {
    const e = err as { status?: number; code?: number; message?: string };
    const is429 = e?.status === 429 || e?.code === 429 || /\b429\b|rate.?limit|too many requests/i.test(e?.message || "");
    if (is429) {
      return NextResponse.json(
        { ok: false, rateLimited: true, error: "Swiggy rate limit reached. Please retry shortly." },
        { status: 429, headers: { "Retry-After": "3" } }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        authRequired: true,
        error: err instanceof Error ? err.message : "Swiggy Instamart session not linked",
      },
      { status: 401 }
    );
  }
}
