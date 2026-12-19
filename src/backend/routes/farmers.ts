import { Router } from 'express';
import { z } from 'zod';
import { farmersRepo } from '../../database/repositories/farmersRepo.js';
import { cropsRepo } from '../../database/repositories/cropsRepo.js';
import { soilRepo } from '../../database/repositories/soilRepo.js';
import { recommendationsRepo } from '../../database/repositories/recommendationsRepo.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';

export const farmersRouter = Router();

const createFarmerSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email().max(160).optional(),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  village: z.string().trim().max(120).optional(),
  farm_size_acres: z.coerce.number().positive().max(100000),
  irrigation_type: z.string().trim().min(2).max(60).optional(),
  preferred_language: z.string().trim().min(2).max(40).optional(),
  primary_crops: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
});

const updateFarmerSchema = createFarmerSchema.partial();

farmersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const farmers = await farmersRepo.list(search);
    res.json({ farmers });
  })
);

farmersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const farmer = await farmersRepo.findById(id);
    if (!farmer) {
      res.status(404).json({ error: 'Farmer not found.' });
      return;
    }
    const [crops, soilRecords, recommendations] = await Promise.all([
      cropsRepo.list({ farmerId: id }),
      soilRepo.list(id),
      recommendationsRepo.list({ farmerId: id }),
    ]);
    res.json({ farmer, crops, soilRecords, recommendations });
  })
);

farmersRouter.post(
  '/',
  validateBody(createFarmerSchema),
  asyncHandler(async (req, res) => {
    const farmer = await farmersRepo.create(req.body as z.infer<typeof createFarmerSchema>);
    res.status(201).json({ farmer });
  })
);

farmersRouter.patch(
  '/:id',
  validateBody(updateFarmerSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const farmer = await farmersRepo.update(id, req.body as z.infer<typeof updateFarmerSchema>);
    if (!farmer) {
      res.status(404).json({ error: 'Farmer not found.' });
      return;
    }
    res.json({ farmer });
  })
);

farmersRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await farmersRepo.remove(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Farmer not found.' });
      return;
    }
    res.json({ deleted: true });
  })
);
