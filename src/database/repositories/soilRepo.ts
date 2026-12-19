import { query } from '../pool.js';

export interface SoilRecord {
  id: string;
  farmer_id: string;
  farmer_name?: string | undefined;
  plot_name: string;
  soil_type: string;
  ph_level: number;
  nitrogen_kg_ha: number | null;
  phosphorus_kg_ha: number | null;
  potassium_kg_ha: number | null;
  organic_carbon_pct: number | null;
  electrical_conductivity_ds_m: number | null;
  moisture_pct: number | null;
  sample_date: string;
  lab_notes: string | null;
  created_at: string;
}

export interface CreateSoilInput {
  farmer_id: string;
  plot_name?: string | undefined;
  soil_type: string;
  ph_level: number;
  nitrogen_kg_ha?: number | undefined;
  phosphorus_kg_ha?: number | undefined;
  potassium_kg_ha?: number | undefined;
  organic_carbon_pct?: number | undefined;
  electrical_conductivity_ds_m?: number | undefined;
  moisture_pct?: number | undefined;
  sample_date?: string | undefined;
  lab_notes?: string | undefined;
}

function toNum(v: unknown): number | null {
  return v !== null && v !== undefined ? Number(v) : null;
}

function normalizeSoil(row: Record<string, unknown>): SoilRecord {
  return {
    id: String(row.id),
    farmer_id: String(row.farmer_id),
    farmer_name: row.farmer_name ? String(row.farmer_name) : undefined,
    plot_name: String(row.plot_name),
    soil_type: String(row.soil_type),
    ph_level: Number(row.ph_level),
    nitrogen_kg_ha: toNum(row.nitrogen_kg_ha),
    phosphorus_kg_ha: toNum(row.phosphorus_kg_ha),
    potassium_kg_ha: toNum(row.potassium_kg_ha),
    organic_carbon_pct: toNum(row.organic_carbon_pct),
    electrical_conductivity_ds_m: toNum(row.electrical_conductivity_ds_m),
    moisture_pct: toNum(row.moisture_pct),
    sample_date: String(row.sample_date),
    lab_notes: row.lab_notes ? String(row.lab_notes) : null,
    created_at: String(row.created_at),
  };
}

export const soilRepo = {
  async list(farmerId?: string): Promise<SoilRecord[]> {
    if (farmerId) {
      const result = await query(
        `SELECT s.*, f.full_name AS farmer_name
         FROM soil_records s
         JOIN farmers f ON f.id = s.farmer_id
         WHERE s.farmer_id = $1
         ORDER BY s.sample_date DESC, s.created_at DESC`,
        [farmerId]
      );
      return result.rows.map(normalizeSoil);
    }

    const result = await query(
      `SELECT s.*, f.full_name AS farmer_name
       FROM soil_records s
       JOIN farmers f ON f.id = s.farmer_id
       ORDER BY s.sample_date DESC, s.created_at DESC`
    );
    return result.rows.map(normalizeSoil);
  },

  async create(input: CreateSoilInput): Promise<SoilRecord> {
    const result = await query(
      `INSERT INTO soil_records (
        farmer_id, plot_name, soil_type, ph_level,
        nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha,
        organic_carbon_pct, electrical_conductivity_ds_m, moisture_pct,
        sample_date, lab_notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,COALESCE($11::date, CURRENT_DATE),$12)
      RETURNING *`,
      [
        input.farmer_id,
        input.plot_name?.trim() || 'Main Plot',
        input.soil_type.trim(),
        input.ph_level,
        input.nitrogen_kg_ha ?? null,
        input.phosphorus_kg_ha ?? null,
        input.potassium_kg_ha ?? null,
        input.organic_carbon_pct ?? null,
        input.electrical_conductivity_ds_m ?? null,
        input.moisture_pct ?? null,
        input.sample_date ?? null,
        input.lab_notes?.trim() || null,
      ]
    );
    return normalizeSoil(result.rows[0]!);
  },

  async remove(id: string): Promise<boolean> {
    const result = await query('DELETE FROM soil_records WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },
};
