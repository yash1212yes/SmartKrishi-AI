import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ZodError } from 'zod';
import { executeToolHandler } from '../../tools/handlers.js';
import { TOOL_METADATA, toolSchemas, type McpToolName } from '../../tools/schemas.js';

function formatZodError(err: ZodError): string {
  return err.issues
    .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
    .join('; ');
}

function createAgricultureMcpServer(): McpServer {
  const server = new McpServer({
    name: 'smartkrishi-agriculture-mcp',
    version: '1.0.0',
  });

  const toolNames = Object.keys(toolSchemas) as McpToolName[];

  for (const name of toolNames) {
    const meta = TOOL_METADATA[name];
    const schema = toolSchemas[name];

    server.registerTool(
      name,
      {
        title: meta.title,
        description: meta.description,
        inputSchema: schema,
        annotations: {
          readOnlyHint: !meta.requiresConfirmation,
          destructiveHint: false,
          openWorldHint: name === 'get_weather_information' || name === 'get_market_prices',
        },
      },
      async (args: unknown) => {
        try {
          const result = await executeToolHandler(name, args);
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify(result, null, 2),
              },
            ],
            structuredContent: result,
          };
        } catch (err) {
          const message =
            err instanceof ZodError
              ? `Validation error: ${formatZodError(err)}`
              : err instanceof Error
                ? err.message
                : 'Unexpected MCP tool execution error.';

          console.error(`[MCP Server] Tool "${name}" failed:`, message);

          return {
            isError: true,
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ ok: false, tool: name, error: message }),
              },
            ],
          };
        }
      }
    );
  }

  return server;
}

async function main() {
  const server = createAgricultureMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[MCP Server] SmartKrishi Agriculture MCP Server connected over stdio.');

  const shutdown = async () => {
    try {
      await server.close();
    } catch {
      // ignore close errors on shutdown
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[MCP Server] Fatal startup error:', err);
  process.exit(1);
});
