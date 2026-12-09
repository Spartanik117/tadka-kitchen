import { NextRequest, NextResponse } from "next/server";
import { getSafeOrigin, resolveSessionIdForRequest } from "@/lib/sessionSecurity";
import { getInstamartClient, isJwtActive, loadProviderWithTokens } from "@/lib/swiggy";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sid = resolveSessionIdForRequest(req);
    if (!sid) {
      return NextResponse.json({
        connected: false,
        reason: "not_linked",
        addresses: [],
      });
    }

    const origin = getSafeOrigin(req);
    const provider = await loadProviderWithTokens(sid, origin);
    const tokens = provider.tokens();
    if (!tokens || !isJwtActive(tokens.access_token)) {
      return NextResponse.json({
        connected: false,
        reason: tokens ? "expired" : "not_linked",
        addresses: [],
      });
    }

    const session = await getInstamartClient(sid, origin);
    try {
      return NextResponse.json({
        connected: true,
        addressId: session.addressId,
        addresses: session.addresses,
      });
    } finally {
      await session.transport.close().catch(() => {});
    }
  } catch (err) {
    return NextResponse.json({
      connected: false,
      reason: err instanceof Error ? err.message : "auth_required",
      addresses: [],
    });
  }
}
