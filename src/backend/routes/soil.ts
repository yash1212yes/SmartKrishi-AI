import { Router } from 'express';
import { z } from 'zod';
import { soilRepo } from '../../database/repositories/soilRepo.js';
import { analyzeSoilRecord } from '../../tools/handlers.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';

export const soilRouter = Router();

const createSoilSchema = z.object({
  farmer_id: z.string().uuid(),
  plot_name: z.string().trim().min(1).max(100).optional(),
  soil_type: z.string().trim().min(2).max(60),
  ph_level: z.coerce.number().min(0).max(14),
  nitrogen_kg_ha: z.coerce.number().min(0).optional(),
  phosphorus_kg_ha: z.coerce.number().min(0).optional(),
  potassium_kg_ha: z.coerce.number().min(0).optional(),
  organic_carbon_pct: z.coerce.number().min(0).max(100).optional(),
  electrical_conductivity_ds_m: z.coerce.number().min(0).optional(),
  moisture_pct: z.coerce.number().min(0).max(100).optional(),
  sample_date: z.string().optional(),
  lab_notes: z.string().trim().max(2000).optional(),
});

soilRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const farmerId = typeof req.query.farmerId === 'string' ? req.query.farmerId : undefined;
    const records = await soilRepo.list(farmerId);
    res.json({
      soilRecords: records.map((r) => ({ ...r, analysis: analyzeSoilRecord(r) })),
    });
  })
);

soilRouter.post(
  '/',
  validateBody(createSoilSchema),
  asyncHandler(async (req, res) => {
    const record = await soilRepo.create(req.body as z.infer<typeof createSoilSchema>);
    res.status(201).json({
      soilRecord: { ...record, analysis: analyzeSoilRecord(record) },
    });
  })
);

soilRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await soilRepo.remove(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Soil record not found.' });
      return;
    }
    res.json({ deleted: true });
  })
);
