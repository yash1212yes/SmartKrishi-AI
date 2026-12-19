import { query } from '../pool.js';

export interface CropRecord {
  id: string;
  farmer_id: string | null;
  crop_name: string;
  variety: string | null;
  season: 'Kharif' | 'Rabi' | 'Zaid' | 'Annual';
  suitable_soil_types: string[];
  ideal_ph_min: number | null;
  ideal_ph_max: number | null;
  water_requirement: 'Low' | 'Moderate' | 'High' | null;
  duration_days: number | null;
  area_acres: number | null;
  sowing_date: string | null;
  expected_harvest_date: string | null;
  status: 'catalog' | 'planned' | 'growing' | 'harvested';
  advisory_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CropFilter {
  cropName?: string | undefined;
  season?: string | undefined;
  soilType?: string | undefined;
  farmerId?: string | undefined;
  status?: string | undefined;
}

export interface CreateCropInput {
  farmer_id?: string | null | undefined;
  crop_name: string;
  variety?: string | undefined;
  season: 'Kharif' | 'Rabi' | 'Zaid' | 'Annual';
  suitable_soil_types?: string[] | undefined;
  ideal_ph_min?: number | undefined;
  ideal_ph_max?: number | undefined;
  water_requirement?: 'Low' | 'Moderate' | 'High' | undefined;
  duration_days?: number | undefined;
  area_acres?: number | undefined;
  sowing_date?: string | undefined;
  expected_harvest_date?: string | undefined;
  status?: 'catalog' | 'planned' | 'growing' | 'harvested' | undefined;
  advisory_notes?: string | undefined;
}

function normalizeCrop(row: Record<string, unknown>): CropRecord {
  return {
    id: String(row.id),
    farmer_id: row.farmer_id ? String(row.farmer_id) : null,
    crop_name: String(row.crop_name),
    variety: row.variety ? String(row.variety) : null,
    season: String(row.season) as CropRecord['season'],
    suitable_soil_types: Array.isArray(row.suitable_soil_types)
      ? row.suitable_soil_types.map(String)
      : [],
    ideal_ph_min: row.ideal_ph_min !== null && row.ideal_ph_min !== undefined ? Number(row.ideal_ph_min) : null,
    ideal_ph_max: row.ideal_ph_max !== null && row.ideal_ph_max !== undefined ? Number(row.ideal_ph_max) : null,
    water_requirement: row.water_requirement
      ? (String(row.water_requirement) as CropRecord['water_requirement'])
      : null,
    duration_days: row.duration_days !== null && row.duration_days !== undefined ? Number(row.duration_days) : null,
    area_acres: row.area_acres !== null && row.area_acres !== undefined ? Number(row.area_acres) : null,
    sowing_date: row.sowing_date ? String(row.sowing_date) : null,
    expected_harvest_date: row.expected_harvest_date ? String(row.expected_harvest_date) : null,
    status: String(row.status) as CropRecord['status'],
    advisory_notes: row.advisory_notes ? String(row.advisory_notes) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export const cropsRepo = {
  async list(filter: CropFilter = {}): Promise<CropRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.cropName) {
      params.push(`%${filter.cropName.trim()}%`);
      conditions.push(`crop_name ILIKE $${params.length}`);
    }
    if (filter.season) {
      params.push(filter.season.trim());
      conditions.push(`LOWER(season) = LOWER($${params.length})`);
    }
    if (filter.farmerId) {
      params.push(filter.farmerId);
      conditions.push(`farmer_id = $${params.length}`);
    }
    if (filter.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filter.soilType) {
      params.push(`%${filter.soilType.trim()}%`);
      conditions.push(
        `EXISTS (SELECT 1 FROM unnest(suitable_soil_types) AS s WHERE s ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM crops ${whereClause} ORDER BY created_at DESC`,
      params
    );
    return result.rows.map(normalizeCrop);
  },

  async create(input: CreateCropInput): Promise<CropRecord> {
    const result = await query(
      `INSERT INTO crops (
        farmer_id, crop_name, variety, season, suitable_soil_types,
        ideal_ph_min, ideal_ph_max, water_requirement, duration_days,
        area_acres, sowing_date, expected_harvest_date, status, advisory_notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        input.farmer_id ?? null,
        input.crop_name.trim(),
        input.variety?.trim() || null,
        input.season,
        input.suitable_soil_types ?? [],
        input.ideal_ph_min ?? null,
        input.ideal_ph_max ?? null,
        input.water_requirement ?? null,
        input.duration_days ?? null,
        input.area_acres ?? null,
        input.sowing_date ?? null,
        input.expected_harvest_date ?? null,
        input.status ?? (input.farmer_id ? 'planned' : 'catalog'),
        input.advisory_notes?.trim() || null,
      ]
    );
    return normalizeCrop(result.rows[0]!);
  },

  async remove(id: string): Promise<boolean> {
    const result = await query('DELETE FROM crops WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },
};
