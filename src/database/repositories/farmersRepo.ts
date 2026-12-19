import { query } from '../pool.js';

export interface FarmerRecord {
  id: string;
  farmer_code: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  state: string;
  district: string;
  village: string | null;
  farm_size_acres: number;
  irrigation_type: string;
  preferred_language: string;
  primary_crops: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateFarmerInput {
  full_name: string;
  phone?: string | undefined;
  email?: string | undefined;
  state: string;
  district: string;
  village?: string | undefined;
  farm_size_acres: number;
  irrigation_type?: string | undefined;
  preferred_language?: string | undefined;
  primary_crops?: string[] | undefined;
}

export interface UpdateFarmerInput {
  full_name?: string | undefined;
  phone?: string | null | undefined;
  email?: string | null | undefined;
  state?: string | undefined;
  district?: string | undefined;
  village?: string | null | undefined;
  farm_size_acres?: number | undefined;
  irrigation_type?: string | undefined;
  preferred_language?: string | undefined;
  primary_crops?: string[] | undefined;
}

function normalizeFarmer(row: Record<string, unknown>): FarmerRecord {
  return {
    id: String(row.id),
    farmer_code: String(row.farmer_code),
    full_name: String(row.full_name),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    state: String(row.state),
    district: String(row.district),
    village: row.village ? String(row.village) : null,
    farm_size_acres: Number(row.farm_size_acres),
    irrigation_type: String(row.irrigation_type),
    preferred_language: String(row.preferred_language),
    primary_crops: Array.isArray(row.primary_crops)
      ? row.primary_crops.map(String)
      : [],
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function generateFarmerCode(state: string): string {
  const code = state.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase() || 'IN';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `SK-${code}-${suffix}`;
}

export const farmersRepo = {
  async list(search?: string): Promise<FarmerRecord[]> {
    if (search && search.trim().length > 0) {
      const pattern = `%${search.trim()}%`;
      const result = await query(
        `SELECT * FROM farmers
         WHERE full_name ILIKE $1
            OR farmer_code ILIKE $1
            OR district ILIKE $1
            OR state ILIKE $1
         ORDER BY created_at DESC`,
        [pattern]
      );
      return result.rows.map(normalizeFarmer);
    }

    const result = await query('SELECT * FROM farmers ORDER BY created_at DESC');
    return result.rows.map(normalizeFarmer);
  },

  async findById(id: string): Promise<FarmerRecord | null> {
    const result = await query('SELECT * FROM farmers WHERE id = $1', [id]);
    const row = result.rows[0];
    return row ? normalizeFarmer(row) : null;
  },

  async findByCode(code: string): Promise<FarmerRecord | null> {
    const result = await query(
      'SELECT * FROM farmers WHERE UPPER(farmer_code) = UPPER($1)',
      [code]
    );
    const row = result.rows[0];
    return row ? normalizeFarmer(row) : null;
  },

  async findByName(name: string): Promise<FarmerRecord[]> {
    const result = await query(
      'SELECT * FROM farmers WHERE full_name ILIKE $1 ORDER BY created_at DESC LIMIT 10',
      [`%${name.trim()}%`]
    );
    return result.rows.map(normalizeFarmer);
  },

  async create(input: CreateFarmerInput): Promise<FarmerRecord> {
    const farmerCode = generateFarmerCode(input.state);
    const result = await query(
      `INSERT INTO farmers (
        farmer_code, full_name, phone, email, state, district, village,
        farm_size_acres, irrigation_type, preferred_language, primary_crops
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        farmerCode,
        input.full_name.trim(),
        input.phone?.trim() || null,
        input.email?.trim() || null,
        input.state.trim(),
        input.district.trim(),
        input.village?.trim() || null,
        input.farm_size_acres,
        input.irrigation_type?.trim() || 'Canal',
        input.preferred_language?.trim() || 'English',
        input.primary_crops ?? [],
      ]
    );
    return normalizeFarmer(result.rows[0]!);
  },

  async update(id: string, input: UpdateFarmerInput): Promise<FarmerRecord | null> {
    const fields: string[] = [];
    const values: unknown[] = [];

    const push = (col: string, val: unknown) => {
      values.push(val);
      fields.push(`${col} = $${values.length}`);
    };

    if (input.full_name !== undefined) push('full_name', input.full_name.trim());
    if (input.phone !== undefined) push('phone', input.phone ? input.phone.trim() : null);
    if (input.email !== undefined) push('email', input.email ? input.email.trim() : null);
    if (input.state !== undefined) push('state', input.state.trim());
    if (input.district !== undefined) push('district', input.district.trim());
    if (input.village !== undefined) push('village', input.village ? input.village.trim() : null);
    if (input.farm_size_acres !== undefined) push('farm_size_acres', input.farm_size_acres);
    if (input.irrigation_type !== undefined) push('irrigation_type', input.irrigation_type.trim());
    if (input.preferred_language !== undefined) push('preferred_language', input.preferred_language.trim());
    if (input.primary_crops !== undefined) push('primary_crops', input.primary_crops);

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const result = await query(
      `UPDATE farmers SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    const row = result.rows[0];
    return row ? normalizeFarmer(row) : null;
  },

  async remove(id: string): Promise<boolean> {
    const result = await query('DELETE FROM farmers WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },
};
