import { NextRequest, NextResponse } from "next/server";
import {
  createNewSessionId,
  getSafeOrigin,
  readSessionIdFromRequest,
  setSessionCookie,
} from "@/lib/sessionSecurity";
import { finishSwiggyBrowserAuth } from "@/lib/swiggy";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");
  const origin = getSafeOrigin(req);
  const sid = readSessionIdFromRequest(req) || createNewSessionId();

  if (error || !code) {
    const target = new URL("/", origin);
    target.searchParams.set("swiggy", "error");
    if (error) target.searchParams.set("reason", error);
    return NextResponse.redirect(target);
  }

  try {
    await finishSwiggyBrowserAuth(code, sid, origin);
    const target = new URL("/", origin);
    target.searchParams.set("swiggy", "connected");
    const res = NextResponse.redirect(target);
    setSessionCookie(res, sid, origin);
    return res;
  } catch (err) {
    console.error("Swiggy OAuth callback error:", err);
    const target = new URL("/", origin);
    target.searchParams.set("swiggy", "error");
    target.searchParams.set("reason", err instanceof Error ? err.message : "exchange_failed");
    return NextResponse.redirect(target);
  }
}
