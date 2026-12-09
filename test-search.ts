import { getInstamartClient } from './src/lib/swiggy';

function parseToolResponse(result: any): any {
  if (result.structuredContent && Object.keys(result.structuredContent).length > 0) {
    return result.structuredContent;
  }
  
  if (Array.isArray(result.content)) {
    for (const block of result.content) {
      if (block.type === 'text' && block.text.includes('{')) {
        try {
          const startIdx = block.text.indexOf('{');
          const endIdx = block.text.lastIndexOf('}');
          if (startIdx !== -1 && endIdx !== -1) {
            const jsonStr = block.text.substring(startIdx, endIdx + 1);
            return JSON.parse(jsonStr);
          }
        } catch (e) {
          // Ignore
        }
      }
    }
  }
  return null;
}

async function testSearch() {
  console.log("Connecting to Instamart...");
  const { client, transport, addressId } = await getInstamartClient();
  console.log("Resolved Address ID:", addressId);

  const queries = ["button mushrooms", "onion", "garlic", "butter"];

  try {
    for (const query of queries) {
      console.log(`\n=================== SEARCHING FOR: '${query}' ===================`);
      const res = await client.callTool({
        name: "search_products",
        arguments: { addressId, query }
      });

      const data = parseToolResponse(res);
      const products = data?.products || data?.data?.products || [];
      console.log(`Found ${products.length} products`);
      for (const p of products) {
        console.log(`Product: ${p.displayName} (brand: ${p.brandName})`);
        if (p.variations) {
          for (const v of p.variations) {
            console.log(`  Variation: ${v.displayName} (${v.quantityDescription}) - SPIN: ${v.spinId} - Price: ₹${v.price?.offerPrice || v.price?.mrp || v.price} - Available: ${v.isInStockAndAvailable}`);
          }
        }
      }
    }
  } catch (err) {
    console.error("Search failed:", err);
  } finally {
    await transport.close();
  }
}

testSearch().catch(console.error);

