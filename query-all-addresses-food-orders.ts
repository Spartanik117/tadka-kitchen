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
  const transport = new StreamableHTTPClientTransport(foodUrl, { authProvider: provider });
  const client = new Client({ name: "FoodFetcher", version: "1.0.0" }, { capabilities: {} });
  await client.connect(transport);

  const addressIds = [
    "d1l8s0501m831pbv6eog",
    "cvn3u52tjiobbehe7bng",
    "d7q7cimfbvvcd4vs37n0",
    "d28d21th45gtj07k3ps0",
    "d22vntopfk9pbg2qjlrg"
  ];

  for (const addressId of addressIds) {
    console.log(`\n========================================`);
    console.log(`Calling get_food_orders for addressId: ${addressId}`);
    try {
      const res = await client.callTool({
        name: "get_food_orders",
        arguments: { addressId }
      });
      console.log(JSON.stringify(res, null, 2));
    } catch (e) {
      console.error(`Error for ${addressId}:`, e);
    }
  }

  await transport.close();
}

main().catch(err => {
  console.error("Error:", err);
});
