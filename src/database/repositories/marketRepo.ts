import { query } from '../pool.js';

export interface MarketPriceRecord {
  id: string;
  crop_name: string;
  variety: string;
  market_name: string;
  district: string;
  state: string;
  min_price_inr: number;
  modal_price_inr: number;
  max_price_inr: number;
  unit: string;
  price_date: string;
  source: string;
  created_at: string;
}

export interface MarketFilter {
  cropName?: string | undefined;
  state?: string | undefined;
  district?: string | undefined;
  limit?: number | undefined;
}

export interface CreateMarketPriceInput {
  crop_name: string;
  variety?: string | undefined;
  market_name: string;
  district: string;
  state: string;
  min_price_inr: number;
  modal_price_inr: number;
  max_price_inr: number;
  unit?: string | undefined;
  price_date?: string | undefined;
  source?: string | undefined;
}

function normalizeMarket(row: Record<string, unknown>): MarketPriceRecord {
  return {
    id: String(row.id),
    crop_name: String(row.crop_name),
    variety: String(row.variety),
    market_name: String(row.market_name),
    district: String(row.district),
    state: String(row.state),
    min_price_inr: Number(row.min_price_inr),
    modal_price_inr: Number(row.modal_price_inr),
    max_price_inr: Number(row.max_price_inr),
    unit: String(row.unit),
    price_date: String(row.price_date),
    source: String(row.source),
    created_at: String(row.created_at),
  };
}

export const marketRepo = {
  async list(filter: MarketFilter = {}): Promise<MarketPriceRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.cropName) {
      params.push(`%${filter.cropName.trim()}%`);
      conditions.push(`crop_name ILIKE $${params.length}`);
    }
    if (filter.state) {
      params.push(`%${filter.state.trim()}%`);
      conditions.push(`state ILIKE $${params.length}`);
    }
    if (filter.district) {
      params.push(`%${filter.district.trim()}%`);
      conditions.push(`district ILIKE $${params.length}`);
    }

    const safeLimit = Math.min(Math.max(1, filter.limit ?? 50), 200);
    params.push(safeLimit);

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM market_prices
       ${whereClause}
       ORDER BY price_date DESC, created_at DESC
       LIMIT $${params.length}`,
      params
    );
    return result.rows.map(normalizeMarket);
  },

  async create(input: CreateMarketPriceInput): Promise<MarketPriceRecord> {
    const result = await query(
      `INSERT INTO market_prices (
        crop_name, variety, market_name, district, state,
        min_price_inr, modal_price_inr, max_price_inr,
        unit, price_date, source
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10::date, CURRENT_DATE),$11)
      RETURNING *`,
      [
        input.crop_name.trim(),
        input.variety?.trim() || 'FAQ',
        input.market_name.trim(),
        input.district.trim(),
        input.state.trim(),
        input.min_price_inr,
        input.modal_price_inr,
        input.max_price_inr,
        input.unit?.trim() || 'INR/quintal',
        input.price_date ?? null,
        input.source?.trim() || 'manual-entry',
      ]
    );
    return normalizeMarket(result.rows[0]!);
  },
};
