import { mcpClient } from '../mcp/client/mcpClient.js';

async function main() {
  console.log('=== SmartKrishi AI MCP Integration Test ===');
  const started = Date.now();

  await mcpClient.connect();
  const tools = await mcpClient.listTools();
  console.log(`Connected via stdio in ${Date.now() - started}ms.`);
  console.log(`Discovered ${tools.length} MCP tools:`);
  for (const tool of tools) {
    console.log(`  - ${tool.name}: ${tool.description}`);
  }

  // Test 1: Input validation error handling (calling get_farmer_details with empty args)
  console.log('\n[Test 1] Calling get_farmer_details with invalid empty args...');
  const invalidCall = await mcpClient.callTool('get_farmer_details', {});
  console.log(`isError=${invalidCall.isError}, response=${invalidCall.rawText}`);

  // Test 2: Real validation error for register_farmer with negative acreage
  console.log('\n[Test 2] Calling register_farmer with invalid negative farm_size_acres...');
  const invalidFarmer = await mcpClient.callTool('register_farmer', {
    full_name: 'Test Farmer',
    state: 'Maharashtra',
    district: 'Pune',
    farm_size_acres: -2,
  });
  console.log(`isError=${invalidFarmer.isError}, response=${invalidFarmer.rawText}`);

  // Test 3: Calling DB-backed tool (honestly reports PostgreSQL status if DATABASE_URL is missing)
  console.log('\n[Test 3] Calling list_farmers over MCP...');
  const farmersCall = await mcpClient.callTool('list_farmers', {});
  console.log(`isError=${farmersCall.isError}, durationMs=${farmersCall.durationMs}`);
  console.log(farmersCall.rawText.slice(0, 400));

  await mcpClient.close();
  console.log('\nMCP client closed cleanly.');
}

main().catch(async (err) => {
  console.error('MCP test failed:', err);
  await mcpClient.close().catch(() => undefined);
  process.exitCode = 1;
});
