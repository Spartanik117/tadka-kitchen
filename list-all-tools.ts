import { getInstamartClient } from './src/lib/swiggy';

async function listTools() {
  const { client, transport } = await getInstamartClient();
  try {
    const tools = await client.listTools({});
    console.log("\n=================== INSTAMART TOOLS ===================");
    for (const tool of tools.tools) {
        console.log(`Tool: ${tool.name}`);
        console.log(`Description: ${tool.description}`);
        console.log(`Input Schema: ${JSON.stringify(tool.inputSchema, null, 2)}`);
        console.log("-----------------------------------------");
    }
    console.log("=====================================================");
  } catch (err) {
    console.error("Failed to list tools:", err);
  } finally {
    await transport.close();
  }
}

listTools().catch(console.error);
