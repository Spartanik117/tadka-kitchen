import { getInstamartClient } from './src/lib/swiggy';

async function listAddresses() {
  const { client, transport } = await getInstamartClient();
  try {
    const res = await client.callTool({
      name: "get_addresses",
      arguments: {}
    });
    console.log("\n=================== USER ADDRESSES ===================");
    console.log(JSON.stringify(res, null, 2));
    console.log("=====================================================");
  } catch (err) {
    console.error("Failed to get addresses:", err);
  } finally {
    await transport.close();
  }
}

listAddresses().catch(console.error);
