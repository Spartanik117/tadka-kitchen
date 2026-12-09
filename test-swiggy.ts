import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { OAuthClientProvider, UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';
import { OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { URL } from 'url';

class SwiggyOAuthProvider implements OAuthClientProvider {
  private _tokens: OAuthTokens | undefined;
  private _codeVerifier: string = '';
  private tokensFile = path.join(process.cwd(), 'tokens.json');

  constructor() {
    // Load saved tokens if they exist on disk
    if (fs.existsSync(this.tokensFile)) {
      try {
        this._tokens = JSON.parse(fs.readFileSync(this.tokensFile, 'utf8'));
        console.log('🔑 Loaded existing tokens from tokens.json');
      } catch (err) {
        console.error('⚠️ Failed to parse tokens.json:', err);
      }
    }
  }

  get redirectUrl() { 
    return new URL("http://localhost:3000/callback"); 
  }
  
  get clientMetadata() {
    return {
      client_name: "ChefCart Swiggy Test Client",
      redirect_uris: ["http://localhost:3000/callback"],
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
    this._tokens = tokens;
    fs.writeFileSync(this.tokensFile, JSON.stringify(tokens, null, 2), 'utf8');
    console.log('💾 Tokens saved successfully to tokens.json');
  }

  redirectToAuthorization(authorizationUrl: URL): void {
    console.log("\n========================================================");
    console.log("👉 ACTION REQUIRED: Please sign in to Swiggy using the link below:");
    console.log(authorizationUrl.toString());
    console.log("========================================================\n");
  }

  saveCodeVerifier(codeVerifier: string): void { 
    this._codeVerifier = codeVerifier; 
    console.log(`📝 Generated and saved PKCE code_verifier (length: ${codeVerifier.length})`);
  }

  codeVerifier(): string { 
    return this._codeVerifier; 
  }
}

function waitForCallback(port: number): Promise<{ code: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      console.log(`[HTTP] Received request: ${req.method} ${req.url}`);
      
      const url = new URL(req.url || '', `http://localhost:${port}`);
      if (url.pathname === '/callback') {
        const code = url.searchParams.get('code');
        console.log(`[HTTP] Callback endpoint hit! Query code param: ${code ? code.substring(0, 10) + '...' : 'NONE'}`);
        
        if (code) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <html>
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                  background-color: #f7f9fa;
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  height: 100vh;
                  margin: 0;
                }
                .card {
                  background: white;
                  padding: 2.5rem;
                  border-radius: 12px;
                  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                  text-align: center;
                  max-width: 400px;
                }
                h1 { color: #10b981; margin-top: 0; }
                p { color: #4b5563; line-height: 1.5; }
              </style>
              <body>
                <div class="card">
                  <h1>✅ Authorized!</h1>
                  <p>Swiggy MCP connection successful. You can safely close this browser window and return to your terminal.</p>
                </div>
              </body>
            </html>
          `);
          
          server.close(() => {
            console.log('🔒 Callback server closed.');
          });
          resolve({ code });
        } else {
          res.writeHead(400, { 'Content-Type': 'text/plain' });
          res.end('Authorization code missing.');
        }
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });
    server.listen(port, () => {
      console.log(`📡 Callback server listening at http://localhost:${port}`);
    });
  });
}

async function main() {
  const provider = new SwiggyOAuthProvider();
  const serverUrl = new URL("https://mcp.swiggy.com/im");
  
  console.log(`🚀 Connecting to Swiggy Instamart MCP at ${serverUrl.origin}...`);
  
  let transport = new StreamableHTTPClientTransport(serverUrl, { authProvider: provider });
  const client = new Client(
    { name: "ChefCart-SwiggyTest", version: "1.0.0" },
    { capabilities: {} }
  );

  let connected = false;

  try {
    // Attempt standard connection. If tokens are missing/expired, it throws UnauthorizedError.
    await client.connect(transport);
    connected = true;
    console.log("⚡ Connected using cached tokens!");
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      console.log("🔒 Authentication required. Launching local authorization flow...");
      
      // Wait for the redirect callback
      const callbackPromise = waitForCallback(3000);
      
      // We already triggered redirectToAuthorization as part of the connect() auth challenge.
      // So we wait for the callback containing the OAuth code.
      const { code } = await callbackPromise;
      
      console.log("🔑 Exchanging authorization code for tokens...");
      await transport.finishAuth(code);
      
      console.log("🔄 Re-instantiating transport for a clean retry...");
      // Re-instantiate transport to avoid the "already started" error, using the newly saved tokens.
      transport = new StreamableHTTPClientTransport(serverUrl, { authProvider: provider });
      
      console.log("🔄 Re-attempting connection to Swiggy Instamart...");
      await client.connect(transport);
      connected = true;
      console.log("⚡ Connection established!");
    } else {
      console.error("❌ Unexpected connection error:", err);
      process.exit(1);
    }
  }

  if (connected) {
    try {
      console.log("\n📋 Listing available tools from Swiggy Instamart MCP server:");
      const tools = await client.listTools({});
      console.log(JSON.stringify(tools, null, 2));
      
      const resources = await client.listResources({});
      console.log("\n📋 Listing available resources:");
      console.log(JSON.stringify(resources, null, 2));

    } catch (toolError) {
      console.error("⚠️ Failed to query MCP tools or resources:", toolError);
    } finally {
      console.log("\n🔌 Closing transport connection...");
      await transport.close();
      console.log("👋 Done.");
      process.exit(0);
    }
  }
}

main().catch((err) => {
  console.error("❌ Fatal error in test-swiggy script:", err);
  process.exit(1);
});
