import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import { OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js';
import fs from 'fs';
import path from 'path';

class SwiggyOAuthProvider implements OAuthClientProvider {
  private _tokens: OAuthTokens | undefined;
  private tokensFile = path.join(process.cwd(), 'tokens.json');

  constructor() {
    if (fs.existsSync(this.tokensFile)) {
      this._tokens = JSON.parse(fs.readFileSync(this.tokensFile, 'utf8'));
    }
  }

  get redirectUrl() { return new URL("http://localhost:3000/callback"); }
  get clientMetadata() {
    return {
      client_name: "ChefCart Swiggy Test Client",
      redirect_uris: ["http://localhost:3000/callback"],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none" as const,
    };
  }
  clientInformation() { return { client_id: "swiggy-mcp" }; }
  tokens() { return this._tokens; }
  saveTokens(tokens: OAuthTokens): void {
    this._tokens = tokens;
    fs.writeFileSync(this.tokensFile, JSON.stringify(tokens, null, 2), 'utf8');
  }
  redirectToAuthorization(authorizationUrl: URL): void {}
  saveCodeVerifier(codeVerifier: string): void {}
  codeVerifier(): string { return ''; }
}

async function main() {
  const provider = new SwiggyOAuthProvider();
  
  const foodUrl = new URL("https://mcp.swiggy.com/food");
  const foodTransport = new StreamableHTTPClientTransport(foodUrl, { authProvider: provider });
  const foodClient = new Client({ name: "FoodDetails", version: "1.0.0" }, { capabilities: {} });
  await foodClient.connect(foodTransport);

  const orderIds = [
    "231950670888538",
    "228151214210887",
    "225364401286513",
    "221758969119125",
    "220954911407200"
  ];

  for (const orderId of orderIds) {
    console.log(`Calling get_food_order_details for ${orderId}...`);
    try {
      const res = await foodClient.callTool({
        name: "get_food_order_details",
        arguments: { orderId }
      });
      console.log(`Order ${orderId} details:`);
      console.log(JSON.stringify(res, null, 2));
    } catch (err) {
      console.error(`Error fetching details for ${orderId}:`, err);
    }
  }

  await foodTransport.close();
}

main().catch(err => {
  console.error("Error:", err);
});
