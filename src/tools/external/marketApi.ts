import { env } from '../../config/env.js';

export interface ExternalMarketPrice {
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
}

export async function fetchAgmarknetPrices(params: {
  cropName?: string | undefined;
  state?: string | undefined;
  district?: string | undefined;
  limit?: number | undefined;
}): Promise<ExternalMarketPrice[]> {
  if (!env.DATA_GOV_API_KEY) {
    return [];
  }

  const query = new URLSearchParams({
    'api-key': env.DATA_GOV_API_KEY,
    format: 'json',
    limit: String(Math.min(Math.max(1, params.limit ?? 15), 50)),
  });

  if (params.cropName) query.set('filters[commodity]', params.cropName);
  if (params.state) query.set('filters[state]', params.state);
  if (params.district) query.set('filters[district]', params.district);

  const url = `https://api.data.gov.in/resource/${encodeURIComponent(env.DATA_GOV_RESOURCE_ID)}?${query.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Agmarknet API HTTP ${res.status}`);
    }
    const payload = (await res.json()) as { records?: Array<Record<string, string>> };
    const records = payload.records ?? [];

    return records.map((r) => ({
      crop_name: r.commodity ?? params.cropName ?? 'Unknown',
      variety: r.variety ?? 'FAQ',
      market_name: r.market ?? 'Unknown Market',
      district: r.district ?? '',
      state: r.state ?? '',
      min_price_inr: Number(r.min_price ?? 0),
      modal_price_inr: Number(r.modal_price ?? 0),
      max_price_inr: Number(r.max_price ?? 0),
      unit: 'INR/quintal',
      price_date: r.arrival_date ?? new Date().toISOString().slice(0, 10),
      source: 'data.gov.in-agmarknet',
    }));
  } finally {
    clearTimeout(timer);
  }
}
