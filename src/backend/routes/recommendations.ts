import { Router } from 'express';
import { z } from 'zod';
import { recommendationsRepo } from '../../database/repositories/recommendationsRepo.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';

export const recommendationsRouter = Router();

const createRecSchema = z.object({
  farmer_id: z.string().uuid().nullable().optional(),
  category: z.enum(['crop', 'soil', 'weather', 'market', 'general']),
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().min(10).max(1000),
  details: z.string().trim().max(4000).optional(),
  confidence: z.enum(['high', 'moderate', 'low']).optional(),
  source_agent: z.string().trim().max(80).optional(),
});

const patchRecSchema = z.object({
  status: z.enum(['active', 'applied', 'archived']),
});

recommendationsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const recommendations = await recommendationsRepo.list({
      farmerId: typeof req.query.farmerId === 'string' ? req.query.farmerId : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
    });
    res.json({ recommendations });
  })
);

recommendationsRouter.post(
  '/',
  validateBody(createRecSchema),
  asyncHandler(async (req, res) => {
    const recommendation = await recommendationsRepo.create(
      req.body as z.infer<typeof createRecSchema>
    );
    res.status(201).json({ recommendation });
  })
);

recommendationsRouter.patch(
  '/:id',
  validateBody(patchRecSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof patchRecSchema>;
    const recommendation = await recommendationsRepo.updateStatus(
      String(req.params.id),
      body.status
    );
    if (!recommendation) {
      res.status(404).json({ error: 'Recommendation not found.' });
      return;
    }
    res.json({ recommendation });
  })
);

recommendationsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await recommendationsRepo.remove(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Recommendation not found.' });
      return;
    }
    res.json({ deleted: true });
  })
);
