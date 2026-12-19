import { Router } from 'express';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { weatherRepo } from '../../database/repositories/weatherRepo.js';
import { asyncHandler } from '../middleware/validate.js';

export const weatherRouter = Router();

weatherRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const location =
      typeof req.query.location === 'string' && req.query.location.trim().length > 0
        ? req.query.location.trim()
        : 'Kolhapur, Maharashtra';
    const saveSnapshot = req.query.save === 'true';

    // Call real weather tool via MCP client!
    const result = await mcpClient.callTool('get_weather_information', {
      location,
      save_snapshot: saveSnapshot,
    });

    if (result.isError) {
      res.status(502).json({
        error: String(result.data.error ?? 'Failed to fetch live weather via MCP.'),
        mcpTool: 'get_weather_information',
      });
      return;
    }

    res.json(result.data);
  })
);

weatherRouter.get(
  '/history',
  asyncHandler(async (req, res) => {
    const location = typeof req.query.location === 'string' ? req.query.location : undefined;
    const records = await weatherRepo.listRecent(20, location);
    res.json({ weatherRecords: records });
  })
);
