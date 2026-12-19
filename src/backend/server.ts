import { env } from '../config/env.js';
import { checkDatabaseHealth, closePool } from '../database/pool.js';
import { mcpClient } from '../mcp/client/mcpClient.js';
import { createApp } from './app.js';

async function bootstrap() {
  const app = createApp();

  // Connect MCP Client -> Agriculture MCP Server over real stdio transport
  try {
    await mcpClient.connect();
    const mcpStatus = mcpClient.getStatus();
    console.log(
      `[MCP] Connected to ${mcpStatus.serverName} (${mcpStatus.toolCount} tools discovered via stdio).`
    );
  } catch (err) {
    console.error(
      '[MCP] Warning: Failed to connect MCP server on startup:',
      err instanceof Error ? err.message : err
    );
  }

  // Check PostgreSQL connectivity (non-fatal so UI can show setup instructions honestly)
  const dbHealth = await checkDatabaseHealth();
  console.log(`[PostgreSQL] ${dbHealth.message}`);
  console.log(
    `[OpenAI] ${env.OPENAI_API_KEY ? `Configured (model: ${env.OPENAI_MODEL})` : 'NOT configured (set OPENAI_API_KEY in .env)'}`
  );
  console.log(
    `[Weather] Provider: ${env.OPENWEATHER_API_KEY ? 'OpenWeatherMap' : 'Open-Meteo (free live API)'}`
  );

  const server = app.listen(env.PORT, () => {
    console.log(`[SmartKrishi AI] Backend listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log('\n[SmartKrishi AI] Shutting down gracefully...');
    server.close();
    await mcpClient.close().catch(() => undefined);
    await closePool().catch(() => undefined);
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[SmartKrishi AI] Fatal bootstrap error:', err);
  process.exit(1);
});
