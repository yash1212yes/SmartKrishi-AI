import { query } from '../pool.js';

export interface WeatherRecord {
  id: string;
  farmer_id: string | null;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  provider: string;
  temperature_c: number | null;
  humidity_pct: number | null;
  wind_speed_kmh: number | null;
  precipitation_mm: number | null;
  condition_summary: string | null;
  forecast_json: unknown[];
  recorded_at: string;
}

export interface CreateWeatherSnapshotInput {
  farmer_id?: string | null | undefined;
  location_name: string;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  provider: string;
  temperature_c?: number | null | undefined;
  humidity_pct?: number | null | undefined;
  wind_speed_kmh?: number | null | undefined;
  precipitation_mm?: number | null | undefined;
  condition_summary?: string | null | undefined;
  forecast_json?: unknown[] | undefined;
}

function toNum(v: unknown): number | null {
  return v !== null && v !== undefined ? Number(v) : null;
}

function normalizeWeather(row: Record<string, unknown>): WeatherRecord {
  return {
    id: String(row.id),
    farmer_id: row.farmer_id ? String(row.farmer_id) : null,
    location_name: String(row.location_name),
    latitude: toNum(row.latitude),
    longitude: toNum(row.longitude),
    provider: String(row.provider),
    temperature_c: toNum(row.temperature_c),
    humidity_pct: toNum(row.humidity_pct),
    wind_speed_kmh: toNum(row.wind_speed_kmh),
    precipitation_mm: toNum(row.precipitation_mm),
    condition_summary: row.condition_summary ? String(row.condition_summary) : null,
    forecast_json: Array.isArray(row.forecast_json) ? row.forecast_json : [],
    recorded_at: String(row.recorded_at),
  };
}

export const weatherRepo = {
  async listRecent(limit = 20, location?: string): Promise<WeatherRecord[]> {
    const safeLimit = Math.min(Math.max(1, limit), 100);
    if (location && location.trim().length > 0) {
      const result = await query(
        `SELECT * FROM weather_records
         WHERE location_name ILIKE $1
         ORDER BY recorded_at DESC
         LIMIT $2`,
        [`%${location.trim()}%`, safeLimit]
      );
      return result.rows.map(normalizeWeather);
    }

    const result = await query(
      `SELECT * FROM weather_records ORDER BY recorded_at DESC LIMIT $1`,
      [safeLimit]
    );
    return result.rows.map(normalizeWeather);
  },

  async saveSnapshot(input: CreateWeatherSnapshotInput): Promise<WeatherRecord> {
    const result = await query(
      `INSERT INTO weather_records (
        farmer_id, location_name, latitude, longitude, provider,
        temperature_c, humidity_pct, wind_speed_kmh, precipitation_mm,
        condition_summary, forecast_json
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)
      RETURNING *`,
      [
        input.farmer_id ?? null,
        input.location_name,
        input.latitude ?? null,
        input.longitude ?? null,
        input.provider,
        input.temperature_c ?? null,
        input.humidity_pct ?? null,
        input.wind_speed_kmh ?? null,
        input.precipitation_mm ?? null,
        input.condition_summary ?? null,
        JSON.stringify(input.forecast_json ?? []),
      ]
    );
    return normalizeWeather(result.rows[0]!);
  },
};
