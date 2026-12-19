import { Router } from 'express';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { TOOL_METADATA, type McpToolName } from '../../tools/schemas.js';
import { asyncHandler } from '../middleware/validate.js';

export const mcpRouter = Router();

mcpRouter.get('/status', (_req, res) => {
  res.json(mcpClient.getStatus());
});

mcpRouter.get(
  '/tools',
  asyncHandler(async (_req, res) => {
    const tools = await mcpClient.listTools();
    res.json({
      connected: true,
      count: tools.length,
      tools: tools.map((tool) => {
        const meta = TOOL_METADATA[tool.name as McpToolName];
        return {
          ...tool,
          agentGroup: meta?.agentGroup ?? 'general',
          requiresConfirmation: meta?.requiresConfirmation ?? false,
        };
      }),
    });
  })
);

mcpRouter.post(
  '/reconnect',
  asyncHandler(async (_req, res) => {
    await mcpClient.close();
    await mcpClient.connect();
    res.json({
      reconnected: true,
      status: mcpClient.getStatus(),
    });
  })
);
