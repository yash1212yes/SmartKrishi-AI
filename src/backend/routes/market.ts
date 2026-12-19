import { Router } from 'express';
import { z } from 'zod';
import { marketRepo } from '../../database/repositories/marketRepo.js';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';

export const marketRouter = Router();

const createPriceSchema = z.object({
  crop_name: z.string().trim().min(2).max(100),
  variety: z.string().trim().max(100).optional(),
  market_name: z.string().trim().min(2).max(120),
  district: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  min_price_inr: z.coerce.number().min(0),
  modal_price_inr: z.coerce.number().min(0),
  max_price_inr: z.coerce.number().min(0),
  unit: z.string().trim().max(40).optional(),
  price_date: z.string().optional(),
  source: z.string().trim().max(60).optional(),
});

marketRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const args: Record<string, unknown> = { limit: 40 };
    if (typeof req.query.cropName === 'string' && req.query.cropName.trim()) {
      args.crop_name = req.query.cropName.trim();
    }
    if (typeof req.query.state === 'string' && req.query.state.trim()) {
      args.state = req.query.state.trim();
    }
    if (typeof req.query.district === 'string' && req.query.district.trim()) {
      args.district = req.query.district.trim();
    }

    const result = await mcpClient.callTool('get_market_prices', args);
    if (result.isError) {
      res.status(503).json({
        error: String(result.data.error ?? 'Unable to load market prices.'),
        mcpTool: 'get_market_prices',
      });
      return;
    }
    res.json(result.data);
  })
);

marketRouter.post(
  '/',
  validateBody(createPriceSchema),
  asyncHandler(async (req, res) => {
    const price = await marketRepo.create(req.body as z.infer<typeof createPriceSchema>);
    res.status(201).json({ price });
  })
);
