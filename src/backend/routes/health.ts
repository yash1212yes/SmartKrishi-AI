import { Router } from 'express';
import { getPublicConfigStatus } from '../../config/env.js';
import { checkDatabaseHealth } from '../../database/pool.js';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { asyncHandler } from '../middleware/validate.js';

export const healthRouter = Router();

healthRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const db = await checkDatabaseHealth();
    const mcp = mcpClient.getStatus();
    const config = getPublicConfigStatus();

    res.json({
      status: 'ok',
      service: 'SmartKrishi AI Backend',
      timestamp: new Date().toISOString(),
      database: db,
      mcp: {
        connected: mcp.connected,
        toolCount: mcp.toolCount,
        transport: mcp.transport,
      },
      openai: {
        configured: config.openAiConfigured,
        model: config.openAiModel,
      },
      externalApis: {
        weatherProvider: config.weatherProvider,
        marketProvider: config.marketProvider,
      },
    });
  })
);
