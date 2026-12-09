import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSafeOrigin, readSessionIdFromRequest } from "@/lib/sessionSecurity";
import { revokeSwiggySession } from "@/lib/swiggy";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const origin = getSafeOrigin(req);
  const sid = readSessionIdFromRequest(req);
  if (sid) {
    await revokeSwiggySession(sid);
  }
  const res = NextResponse.json({ ok: true, disconnected: true });
  clearSessionCookie(res, origin);
  return res;
}
