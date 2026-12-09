import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "tadka_sid";

function getSecret(): string {
  return (
    process.env.TADKA_SESSION_SECRET ||
    process.env.DATABASE_URL ||
    "tadka-local-dev-secret-change-in-prod"
  );
}

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(getSecret()).digest();
}

export function signSessionId(sid: string): string {
  const sig = crypto.createHmac("sha256", getSecret()).update(sid).digest("base64url");
  return `${sid}.${sig}`;
}

export function verifySignedSessionCookie(raw?: string | null): string | null {
  if (!raw || !raw.includes(".")) return null;
  const idx = raw.lastIndexOf(".");
  const sid = raw.slice(0, idx);
  const sig = raw.slice(idx + 1);
  if (!sid || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(sid).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? sid : null;
}

export function readSessionIdFromRequest(req: NextRequest): string | null {
  const raw = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySignedSessionCookie(raw);
}

/**
 * In production (HTTPS / Vercel), strictly requires the user's own signed HttpOnly cookie.
 * On local HTTP LAN dev (so a phone on the same Wi-Fi can record live MCP flows after
 * linking OTP on localhost), falls back to the latest active local session if no cookie is set.
 */
export function resolveSessionIdForRequest(req: NextRequest): string | null {
  const fromCookie = readSessionIdFromRequest(req);
  if (fromCookie) return fromCookie;

  const origin = getSafeOrigin(req);
  if (origin.startsWith("https://") || process.env.VERCEL === "1") {
    return null;
  }

  try {
    const sessFile = path.join(process.cwd(), ".tadka-sessions.json");
    if (fs.existsSync(sessFile)) {
      const map = JSON.parse(fs.readFileSync(sessFile, "utf8")) as Record<string, string>;
      const keys = Object.keys(map);
      if (keys.length > 0) return keys[keys.length - 1];
    }
  } catch {
    // ignore
  }
  return null;
}

export function createNewSessionId(): string {
  return `ts_${crypto.randomBytes(16).toString("hex")}`;
}

export function setSessionCookie(res: NextResponse, sid: string, origin: string) {
  res.cookies.set(SESSION_COOKIE_NAME, signSessionId(sid), {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookie(res: NextResponse, origin: string) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 0,
  });
}

export function getSafeOrigin(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const hostHeader = req.headers.get("host");
  if (hostHeader && !hostHeader.startsWith("0.0.0.0")) {
    const proto = req.headers.get("x-forwarded-proto") || "http";
    return `${proto}://${hostHeader}`;
  }
  return "http://localhost:4000";
}

export function encryptJson(obj: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const plaintext = JSON.stringify(obj);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptJson<T>(raw: string): T | null {
  try {
    if (!raw.startsWith("enc:v1:")) {
      return JSON.parse(raw) as T;
    }
    const parts = raw.split(":");
    if (parts.length !== 5) return null;
    const iv = Buffer.from(parts[2], "base64url");
    const tag = Buffer.from(parts[3], "base64url");
    const data = Buffer.from(parts[4], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getAesKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}
