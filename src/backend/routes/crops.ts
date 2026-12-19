import { Router } from 'express';
import { z } from 'zod';
import { cropsRepo } from '../../database/repositories/cropsRepo.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';

export const cropsRouter = Router();

const createCropSchema = z.object({
  farmer_id: z.string().uuid().nullable().optional(),
  crop_name: z.string().trim().min(2).max(100),
  variety: z.string().trim().max(100).optional(),
  season: z.enum(['Kharif', 'Rabi', 'Zaid', 'Annual']),
  suitable_soil_types: z.array(z.string().trim().min(1)).optional(),
  ideal_ph_min: z.coerce.number().min(0).max(14).optional(),
  ideal_ph_max: z.coerce.number().min(0).max(14).optional(),
  water_requirement: z.enum(['Low', 'Moderate', 'High']).optional(),
  duration_days: z.coerce.number().int().positive().optional(),
  area_acres: z.coerce.number().positive().optional(),
  sowing_date: z.string().optional(),
  expected_harvest_date: z.string().optional(),
  status: z.enum(['catalog', 'planned', 'growing', 'harvested']).optional(),
  advisory_notes: z.string().trim().max(2000).optional(),
});

cropsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const crops = await cropsRepo.list({
      cropName: typeof req.query.cropName === 'string' ? req.query.cropName : undefined,
      season: typeof req.query.season === 'string' ? req.query.season : undefined,
      soilType: typeof req.query.soilType === 'string' ? req.query.soilType : undefined,
      farmerId: typeof req.query.farmerId === 'string' ? req.query.farmerId : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    });
    res.json({ crops });
  })
);

cropsRouter.post(
  '/',
  validateBody(createCropSchema),
  asyncHandler(async (req, res) => {
    const crop = await cropsRepo.create(req.body as z.infer<typeof createCropSchema>);
    res.status(201).json({ crop });
  })
);

cropsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await cropsRepo.remove(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Crop record not found.' });
      return;
    }
    res.json({ deleted: true });
  })
);
