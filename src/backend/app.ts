import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRouter } from './routes/health.js';
import { settingsRouter } from './routes/settings.js';
import { mcpRouter } from './routes/mcp.js';
import { chatRouter } from './routes/chat.js';
import { farmersRouter } from './routes/farmers.js';
import { cropsRouter } from './routes/crops.js';
import { soilRouter } from './routes/soil.js';
import { weatherRouter } from './routes/weather.js';
import { marketRouter } from './routes/market.js';
import { recommendationsRouter } from './routes/recommendations.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN.split(',').map((s) => s.trim()),
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please slow down.' },
    })
  );

  // Mount REST API routes
  app.use('/api/health', healthRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/mcp', mcpRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/farmers', farmersRouter);
  app.use('/api/crops', cropsRouter);
  app.use('/api/soil', soilRouter);
  app.use('/api/weather', weatherRouter);
  app.use('/api/market', marketRouter);
  app.use('/api/recommendations', recommendationsRouter);

  // 404 handler for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(errorHandler);
  return app;
}
