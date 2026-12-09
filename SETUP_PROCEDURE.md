# Swiggy MCP — Setup & Connection Procedure

## Your Original Command

The exact prompt given to initialize this project:

> **Initialize a new Node/TypeScript project in this directory from scratch. Create an mcp.json file specifying the three live Swiggy HTTP protocol endpoints (Food, Instamart, and Dineout). Write a clean script file called test-swiggy.ts that uses the Model Context Protocol to fetch a live item or menu parameter, compile the code, and spin up the environment. Trigger the initial OAuth connection link for my phone number right here in the terminal console when you are ready.**

---

## Step-by-Step Procedure (What We Did)

### Phase 1: Research & Discovery

1. **Searched for Swiggy's MCP implementation** — Found `Swiggy/swiggy-mcp-server-manifest` on GitHub
2. **Discovered 3 live endpoints**:
   - `https://mcp.swiggy.com/food` — Restaurant food delivery
   - `https://mcp.swiggy.com/im` — Instamart (groceries/quick commerce)
   - `https://mcp.swiggy.com/dineout` — Table reservations
3. **Identified auth protocol** — OAuth 2.0 with authorization code flow, using Swiggy's phone number login

### Phase 2: Project Initialization

```powershell
# 1. Create empty project directory
mkdir SwiggyMcp
cd SwiggyMcp

# 2. Initialize npm project
npm init -y

# 3. Install dependencies
npm install @modelcontextprotocol/sdk express qrcode whatsapp-web.js
npm install -D typescript tsx ts-node @types/node @types/express @types/qrcode

# 4. Initialize TypeScript
npx tsc --init
```

### Phase 3: Configuration Files Created

#### `mcp.json` — MCP Server Endpoints
```json
{
  "mcpServers": {
    "swiggy-food": {
      "type": "http",
      "url": "https://mcp.swiggy.com/food"
    },
    "swiggy-instamart": {
      "type": "http",
      "url": "https://mcp.swiggy.com/im"
    },
    "swiggy-dineout": {
      "type": "http",
      "url": "https://mcp.swiggy.com/dineout"
    }
  }
}
```

#### `tsconfig.json` — TypeScript Config
```json
{
  "compilerOptions": {
    "module": "nodenext",
    "target": "esnext",
    "moduleResolution": "nodenext",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "sourceMap": true,
    "declaration": true,
    "declarationMap": true,
    "types": ["node"]
  }
}
```

#### `package.json` — Key Settings
```json
{
  "type": "module",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.29.0",
    "express": "^5.2.1",
    "qrcode": "^1.5.4",
    "whatsapp-web.js": "^1.34.7"
  }
}
```

> **IMPORTANT**: `"type": "module"` is required — the MCP SDK uses ESM imports exclusively.

### Phase 4: OAuth Connection Flow

The core OAuth flow is implemented in `test-swiggy.ts`. Here's how it works:

#### 1. OAuth Provider Class
```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import { OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js';

class SwiggyOAuthProvider implements OAuthClientProvider {
  private _tokens: OAuthTokens | undefined;
  private tokensFile = path.join(process.cwd(), 'tokens.json');

  constructor() {
    // Load saved tokens if they exist
    if (fs.existsSync(this.tokensFile)) {
      this._tokens = JSON.parse(fs.readFileSync(this.tokensFile, 'utf8'));
    }
  }

  get redirectUrl() { return new URL("http://localhost:3000/callback"); }
  
  get clientMetadata() {
    return {
      client_name: "Swiggy Test Client",
      redirect_uris: ["http://localhost:3000/callback"],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  clientInformation() { return { client_id: "swiggy-mcp" }; }
  tokens() { return this._tokens; }
  
  saveTokens(tokens: OAuthTokens): void {
    this._tokens = tokens;
    fs.writeFileSync(this.tokensFile, JSON.stringify(tokens, null, 2), 'utf8');
  }

  redirectToAuthorization(authorizationUrl: URL): void {
    console.log("👉 Open this link to sign in:");
    console.log(authorizationUrl.toString());
  }

  saveCodeVerifier(codeVerifier: string): void { this._codeVerifier = codeVerifier; }
  codeVerifier(): string { return this._codeVerifier; }
}
```

#### 2. Local Callback Server (catches the OAuth redirect)
```typescript
function waitForCallback(port: number): Promise<{ code: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || '', `http://localhost:${port}`);
      if (url.pathname === '/callback') {
        const code = url.searchParams.get('code');
        if (code) {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end('<html><body><h1>✅ Authorized! You can close this tab.</h1></body></html>');
          server.close();
          resolve({ code });
        }
      }
    });
    server.listen(port, () => console.log(`Callback server on http://localhost:${port}`));
  });
}
```

#### 3. Connection Flow
```typescript
const provider = new SwiggyOAuthProvider();
const transport = new StreamableHTTPClientTransport(
  new URL("https://mcp.swiggy.com/im"),   // or /food or /dineout
  { authProvider: provider }
);
const client = new Client(
  { name: "SwiggyMCP-Client", version: "1.0.0" },
  { capabilities: {} }
);

// First connection attempt triggers OAuth if no tokens saved
try {
  await client.connect(transport);
} catch (err) {
  if (err instanceof UnauthorizedError) {
    // OAuth flow will redirect to Swiggy login
    // Wait for callback with auth code
    const { code } = await waitForCallback(3000);
    // Exchange code for tokens
    const serverInfo = await discoverOAuthServerInfo("https://mcp.swiggy.com/im");
    const tokens = await exchangeAuthorization(serverInfo, {
      client_id: "swiggy-mcp",
      code,
      code_verifier: provider.codeVerifier(),
      redirect_uri: "http://localhost:3000/callback",
      grant_type: "authorization_code"
    });
    provider.saveTokens(tokens);
    // Retry connection with tokens
    await client.connect(transport);
  }
}

// Now you can call tools
const result = await client.callTool({
  name: "get_addresses",
  arguments: {}
});
```

### Phase 5: First-Time Auth Procedure

```powershell
# Run the test script
npx tsx test-swiggy.ts
```

**What happens**:
1. Script starts → attempts MCP connection → gets `UnauthorizedError`
2. OAuth flow kicks in → prints a Swiggy auth URL to the terminal
3. **You open that URL in your browser** → Swiggy login page appears
4. Enter your phone number → get OTP → verify
5. Browser redirects to `localhost:3000/callback?code=...`
6. Script catches the auth code → exchanges it for OAuth tokens
7. Tokens are saved to `tokens.json` (access_token + refresh_token)
8. **Connection established!** Script lists your tools/addresses

### Phase 6: Subsequent Connections

Once `tokens.json` exists, you skip the auth flow entirely:

```typescript
// This is how server.ts connects on every request
const provider = new SwiggyOAuthProvider(); // reads tokens.json
const transport = new StreamableHTTPClientTransport(
  new URL("https://mcp.swiggy.com/im"),
  { authProvider: provider }
);
const client = new Client({ name: "Milkrun-Server", version: "1.0.0" }, { capabilities: {} });
await client.connect(transport);  // uses saved tokens — no browser needed

// Call any tool
const result = await client.callTool({
  name: "search_products",
  arguments: { addressId: "your-address-id", query: "chips" }
});
```

---

## Running the Current System

```powershell
# Navigate to project
cd C:\Users\Nik\Desktop\SwiggyMcp

# Clear WhatsApp auth cache (fresh QR each time) and start server
Remove-Item -Recurse -Force .\.wwebjs_auth -ErrorAction SilentlyContinue
npx tsx server.ts

# Server runs on http://localhost:4000
# Scan WhatsApp QR from the dashboard
# Text yourself: "hey swiggy search chips"
```

---

## Key Files

| File | Purpose |
|---|---|
| `mcp.json` | MCP server endpoint definitions |
| `tokens.json` | OAuth access + refresh tokens (auto-generated after first auth) |
| `test-swiggy.ts` | Original OAuth flow + MCP test script |
| `server.ts` | Main application server (Express + MCP + WhatsApp) |
| `whatsapp.ts` | WhatsApp Web client with wake word logic |
| `tsconfig.json` | TypeScript configuration |
| `package.json` | Dependencies and project config |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `UnauthorizedError` on connect | Delete `tokens.json` and re-run `test-swiggy.ts` to re-auth |
| WhatsApp not connecting | Delete `.wwebjs_auth` folder and restart server |
| `MODULE_NOT_FOUND` errors | Ensure `"type": "module"` is in `package.json` |
| TypeScript import errors | Use `.js` extensions in imports (ESM requirement) |
| Puppeteer crash | Restart server — WhatsApp Web navigation sometimes destroys context |
