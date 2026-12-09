import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { OAuthClientProvider, UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import fs from "fs";
import path from "path";
import { getDB } from "./db";
import { decryptJson, encryptJson } from "./sessionSecurity";

const SESSIONS_FILE = path.join(process.cwd(), ".tadka-sessions.json");
const PKCE_FILE = path.join(process.cwd(), ".swiggy-pkce.json");

const g = globalThis as unknown as {
  __tadkaPendingTransports?: Record<string, StreamableHTTPClientTransport>;
  __tadkaSessionTokens?: Record<string, OAuthTokens>;
};

function readLocalSessionMap(): Record<string, string> {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SESSIONS_FILE, "utf8")) as Record<string, string>;
    }
  } catch {
    // ignore
  }
  return {};
}

function writeLocalSessionMap(map: Record<string, string>) {
  try {
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(map, null, 2), "utf8");
  } catch {
    // ignore read-only fs
  }
}

function readPkceMap(): Record<string, string> {
  try {
    if (fs.existsSync(PKCE_FILE)) {
      const d = JSON.parse(fs.readFileSync(PKCE_FILE, "utf8")) as Record<string, string>;
      return typeof d === "object" && d ? d : {};
    }
  } catch {
    // ignore
  }
  return {};
}

export class TadkaOAuthProvider implements OAuthClientProvider {
  private _tokens: OAuthTokens | undefined;
  private _codeVerifier = "";
  public capturedAuthUrl: string | null = null;
  public readonly sessionId: string;
  private readonly baseUrl: string;

  constructor(sessionId: string, baseUrl = "http://localhost:4000") {
    this.sessionId = sessionId;
    this.baseUrl = baseUrl.replace(/\/+$/, "");

    const mem = g.__tadkaSessionTokens?.[sessionId];
    if (mem) {
      this._tokens = mem;
    } else {
      const localMap = readLocalSessionMap();
      if (localMap[sessionId]) {
        const dec = decryptJson<OAuthTokens>(localMap[sessionId]);
        if (dec) this._tokens = dec;
      }
    }

    const pkceMap = readPkceMap();
    if (typeof pkceMap[sessionId] === "string") {
      this._codeVerifier = pkceMap[sessionId];
    }
  }

  setInMemoryTokens(tokens: OAuthTokens | undefined) {
    this._tokens = tokens;
    if (!g.__tadkaSessionTokens) g.__tadkaSessionTokens = {};
    if (tokens) {
      g.__tadkaSessionTokens[this.sessionId] = tokens;
    } else {
      delete g.__tadkaSessionTokens[this.sessionId];
    }
  }

  get redirectUrl() {
    return new URL(`${this.baseUrl}/callback`);
  }

  get clientMetadata() {
    return {
      client_name: "Tadka Kitchen OS",
      redirect_uris: [`${this.baseUrl}/callback`],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none" as const,
    };
  }

  clientInformation() {
    return { client_id: "swiggy-mcp" };
  }

  tokens() {
    return this._tokens;
  }

  saveTokens(tokens: OAuthTokens): void {
    this.setInMemoryTokens(tokens);
    const encrypted = encryptJson(tokens);

    const localMap = readLocalSessionMap();
    localMap[this.sessionId] = encrypted;
    writeLocalSessionMap(localMap);

    try {
      const db = getDB();
      db`
        INSERT INTO swiggy_tokens (id, tokens_json, updated_at)
        VALUES (${this.sessionId}, ${encrypted}, NOW())
        ON CONFLICT (id) DO UPDATE
        SET tokens_json = EXCLUDED.tokens_json, updated_at = NOW()
      `.catch(() => {});
    } catch {
      // ignore if DB not configured
    }
  }

  redirectToAuthorization(authorizationUrl: URL): void {
    this.capturedAuthUrl = authorizationUrl.toString();
    throw new UnauthorizedError("Swiggy OTP login required");
  }

  saveCodeVerifier(codeVerifier: string): void {
    this._codeVerifier = codeVerifier;
    try {
      const pkceMap = readPkceMap();
      pkceMap[this.sessionId] = codeVerifier;
      fs.writeFileSync(PKCE_FILE, JSON.stringify(pkceMap, null, 2), "utf8");
    } catch {
      // ignore
    }
  }

  codeVerifier(): string {
    return this._codeVerifier;
  }
}

export function isJwtActive(accessToken?: string): boolean {
  if (!accessToken) return false;
  try {
    const parts = accessToken.split(".");
    if (parts.length < 2) return true;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 > Date.now() + 30_000;
    }
    return true;
  } catch {
    return false;
  }
}

export async function loadProviderWithTokens(
  sessionId: string,
  baseUrl?: string
): Promise<TadkaOAuthProvider> {
  const provider = new TadkaOAuthProvider(sessionId, baseUrl);
  if (!provider.tokens()) {
    try {
      const db = getDB();
      await db`
        CREATE TABLE IF NOT EXISTS swiggy_tokens (
          id VARCHAR(100) PRIMARY KEY,
          tokens_json TEXT NOT NULL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
      const rows = (await db`SELECT tokens_json FROM swiggy_tokens WHERE id = ${sessionId}`) as Array<{
        tokens_json: string;
      }>;
      if (rows?.[0]?.tokens_json) {
        const dec = decryptJson<OAuthTokens>(rows[0].tokens_json);
        if (dec) provider.setInMemoryTokens(dec);
      }
    } catch {
      // ignore DB errors
    }
  }
  return provider;
}

export async function revokeSwiggySession(sessionId: string): Promise<void> {
  if (g.__tadkaSessionTokens) {
    delete g.__tadkaSessionTokens[sessionId];
  }
  const localMap = readLocalSessionMap();
  if (localMap[sessionId]) {
    delete localMap[sessionId];
    writeLocalSessionMap(localMap);
  }
  try {
    const db = getDB();
    await db`DELETE FROM swiggy_tokens WHERE id = ${sessionId}`.catch(() => {});
  } catch {
    // ignore
  }
}

export function readToolData<T = Record<string, unknown>>(result: {
  isError?: boolean;
  structuredContent?: unknown;
  content?: Array<{ type?: string; text?: string }>;
}): T {
  if (result.structuredContent && typeof result.structuredContent === "object") {
    const sc = result.structuredContent as Record<string, unknown>;
    if (sc.data && typeof sc.data === "object") return sc.data as T;
    return sc as T;
  }
  const textPart = result.content?.find((c) => c.type === "text" && c.text)?.text;
  if (textPart) {
    try {
      const parsed = JSON.parse(textPart);
      return (parsed?.data ?? parsed) as T;
    } catch {
      return { text: textPart } as unknown as T;
    }
  }
  return {} as T;
}

export function getSwiggyMcpServerUrl(): URL {
  const raw = process.env.SWIGGY_MCP_BASE_URL?.trim() || "https://mcp.swiggy.com/im";
  return new URL(raw);
}

export async function callMcpToolSafe<T = unknown>(
  client: Client,
  params: { name: string; arguments: Record<string, unknown> }
): Promise<T> {
  try {
    return (await client.callTool(params)) as T;
  } catch (err: unknown) {
    const e = err as { code?: number; status?: number; message?: string; headers?: Headers };
    const is429 = e?.status === 429 || e?.code === 429 || /\b429\b|rate.?limit|too many requests/i.test(e?.message || "");
    if (!is429) throw err;

    let waitMs = 1500;
    const retryAfter = e?.headers?.get?.("retry-after");
    if (retryAfter) {
      const sec = Number(retryAfter);
      if (Number.isFinite(sec) && sec > 0) waitMs = Math.min(5000, Math.round(sec * 1000));
    }
    await new Promise((r) => setTimeout(r, waitMs + Math.floor(Math.random() * 250)));
    return (await client.callTool(params)) as T;
  }
}

export interface SwiggyClientSession {
  client: Client;
  transport: StreamableHTTPClientTransport;
  addressId: string;
  addresses: Array<{ id: string; label: string; addressLine: string; lat?: number; lng?: number }>;
}

export async function getInstamartClient(
  sessionId: string,
  baseUrl?: string
): Promise<SwiggyClientSession> {
  const provider = await loadProviderWithTokens(sessionId, baseUrl);
  const serverUrl = getSwiggyMcpServerUrl();
  const transport = new StreamableHTTPClientTransport(serverUrl, { authProvider: provider });
  const client = new Client({ name: "Tadka-Kitchen-OS", version: "1.0.0" }, { capabilities: {} });

  try {
    await client.connect(transport);
  } catch (err) {
    try {
      await transport.close();
    } catch {
      // ignore
    }
    throw err;
  }

  let addressId = "";
  const addresses: Array<{ id: string; label: string; addressLine: string; lat?: number; lng?: number }> = [];

  try {
    const res = await client.callTool({ name: "get_addresses", arguments: {} });
    const data = readToolData<{
      addresses?: Array<{
        id: string;
        annotation?: string;
        addressCategory?: string;
        addressLine?: string;
        flatNo?: string;
        area?: string;
        lat?: number;
        lng?: number;
        latitude?: number;
        longitude?: number;
        location?: { lat?: number; lng?: number };
      }>;
      resolution?: { defaultAddressId?: string };
    }>(res as never);

    if (Array.isArray(data.addresses)) {
      for (const a of data.addresses) {
        const lat = a.location?.lat ?? a.lat ?? a.latitude;
        const lng = a.location?.lng ?? a.lng ?? a.longitude;
        addresses.push({
          id: a.id,
          label: a.annotation || a.addressCategory || "Home",
          addressLine: a.addressLine || [a.flatNo, a.area].filter(Boolean).join(", ") || "Saved Swiggy Address",
          lat: typeof lat === "number" ? lat : undefined,
          lng: typeof lng === "number" ? lng : undefined,
        });
      }
      addressId =
        data.resolution?.defaultAddressId ||
        data.addresses.find((a) => a.addressCategory === "Home")?.id ||
        data.addresses[0]?.id ||
        "";
    }
  } catch {
    // non-fatal
  }

  return { client, transport, addressId, addresses };
}

export async function startSwiggyBrowserAuth(
  sessionId: string,
  baseUrl?: string
): Promise<{ authUrl: string }> {
  await revokeSwiggySession(sessionId);

  const provider = new TadkaOAuthProvider(sessionId, baseUrl);
  provider.setInMemoryTokens(undefined);

  const serverUrl = getSwiggyMcpServerUrl();
  const transport = new StreamableHTTPClientTransport(serverUrl, { authProvider: provider });
  const client = new Client({ name: "Tadka-Kitchen-OS", version: "1.0.0" }, { capabilities: {} });

  try {
    await client.connect(transport);
  } catch {
    // Expected UnauthorizedError triggers redirectToAuthorization
  }

  if (!provider.capturedAuthUrl) {
    await transport.close().catch(() => {});
    throw new Error("Could not initiate Swiggy OAuth URL. Please try again.");
  }

  if (!g.__tadkaPendingTransports) g.__tadkaPendingTransports = {};
  g.__tadkaPendingTransports[sessionId] = transport;

  return { authUrl: provider.capturedAuthUrl };
}

export async function finishSwiggyBrowserAuth(
  code: string,
  sessionId: string,
  baseUrl?: string
): Promise<void> {
  let transport = g.__tadkaPendingTransports?.[sessionId];

  if (!transport) {
    const provider = new TadkaOAuthProvider(sessionId, baseUrl);
    const savedVerifier = provider.codeVerifier();
    provider.setInMemoryTokens(undefined);
    const serverUrl = getSwiggyMcpServerUrl();
    transport = new StreamableHTTPClientTransport(serverUrl, { authProvider: provider });
    const client = new Client({ name: "Tadka-Kitchen-OS", version: "1.0.0" }, { capabilities: {} });
    try {
      await client.connect(transport);
    } catch {
      // Expected UnauthorizedError populates _resourceMetadataUrl
    }
    if (savedVerifier) provider.saveCodeVerifier(savedVerifier);
  }

  try {
    await transport.finishAuth(code);
  } finally {
    await transport.close().catch(() => {});
    if (g.__tadkaPendingTransports) {
      delete g.__tadkaPendingTransports[sessionId];
    }
  }
}
