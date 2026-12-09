import { NextRequest, NextResponse } from "next/server";
import {
  createNewSessionId,
  getSafeOrigin,
  readSessionIdFromRequest,
  setSessionCookie,
} from "@/lib/sessionSecurity";
import { startSwiggyBrowserAuth } from "@/lib/swiggy";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const origin = getSafeOrigin(req);
    const sid = readSessionIdFromRequest(req) || createNewSessionId();
    const { authUrl } = await startSwiggyBrowserAuth(sid, origin);
    const res = NextResponse.json({ authUrl });
    setSessionCookie(res, sid, origin);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to start Swiggy OAuth" },
      { status: 500 }
    );
  }
}
