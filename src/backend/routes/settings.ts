import { Router } from 'express';
import { getPublicConfigStatus } from '../../config/env.js';
import { checkDatabaseHealth } from '../../database/pool.js';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { asyncHandler } from '../middleware/validate.js';

export const settingsRouter = Router();

settingsRouter.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const db = await checkDatabaseHealth();
    const mcp = mcpClient.getStatus();
    const config = getPublicConfigStatus();

    res.json({
      config,
      database: db,
      mcp,
      setupInstructions: [
        ...(!config.openAiConfigured
          ? ['Set OPENAI_API_KEY in .env to enable live OpenAI multi-agent chat.']
          : []),
        ...(!db.configured
          ? ['Set DATABASE_URL in .env to connect PostgreSQL (see .env.example).']
          : !db.connected
            ? [`PostgreSQL is not reachable: ${db.message}`]
            : []),
        ...(!config.openWeatherConfigured
          ? ['Optional: set OPENWEATHER_API_KEY in .env. Currently using free Open-Meteo real weather API.']
          : []),
        ...(!config.dataGovConfigured
          ? ['Optional: set DATA_GOV_API_KEY in .env for live Agmarknet mandi prices. Currently reading PostgreSQL market_prices records.']
          : []),
      ],
    });
  })
);
