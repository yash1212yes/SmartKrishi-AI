import type {
  CropRecord,
  Farmer,
  MarketPayload,
  MarketPrice,
  PendingConfirmationAction,
  Recommendation,
  SettingsStatus,
  SoilRecord,
  SystemHealth,
  ToolTraceEntry,
  WeatherPayload,
} from '../types';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, typeof data.code === 'string' ? data.code : undefined);
  }
  return data as T;
}

export const api = {
  getHealth: () => request<SystemHealth>('/health'),
  getSettingsStatus: () => request<SettingsStatus>('/settings/status'),
  reconnectMcp: () => request<{ reconnected: boolean; status: SettingsStatus['mcp'] }>('/mcp/reconnect', { method: 'POST' }),

  // Farmers
  listFarmers: (search?: string) =>
    request<{ farmers: Farmer[] }>(
      `/farmers${search ? `?search=${encodeURIComponent(search)}` : ''}`
    ),
  createFarmer: (payload: {
    full_name: string;
    phone?: string;
    email?: string;
    state: string;
    district: string;
    village?: string;
    farm_size_acres: number;
    irrigation_type?: string;
    preferred_language?: string;
    primary_crops?: string[];
  }) =>
    request<{ farmer: Farmer }>('/farmers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteFarmer: (id: string) =>
    request<{ deleted: boolean }>(`/farmers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Crops
  listCrops: (params?: { cropName?: string; season?: string; soilType?: string; farmerId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.cropName) qs.set('cropName', params.cropName);
    if (params?.season) qs.set('season', params.season);
    if (params?.soilType) qs.set('soilType', params.soilType);
    if (params?.farmerId) qs.set('farmerId', params.farmerId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ crops: CropRecord[] }>(`/crops${suffix}`);
  },
  createCrop: (payload: Partial<CropRecord> & { crop_name: string; season: CropRecord['season'] }) =>
    request<{ crop: CropRecord }>('/crops', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Soil
  listSoil: (farmerId?: string) =>
    request<{ soilRecords: SoilRecord[] }>(
      `/soil${farmerId ? `?farmerId=${encodeURIComponent(farmerId)}` : ''}`
    ),
  createSoil: (payload: {
    farmer_id: string;
    plot_name: string;
    soil_type: string;
    ph_level: number;
    nitrogen_kg_ha?: number;
    phosphorus_kg_ha?: number;
    potassium_kg_ha?: number;
    organic_carbon_pct?: number;
    electrical_conductivity_ds_m?: number;
    moisture_pct?: number;
    lab_notes?: string;
  }) =>
    request<{ soilRecord: SoilRecord }>('/soil', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Weather (proxied through real MCP tool)
  getWeather: (location: string, save = false) =>
    request<WeatherPayload>(
      `/weather?location=${encodeURIComponent(location)}&save=${save ? 'true' : 'false'}`
    ),

  // Market (proxied through real MCP tool)
  getMarketPrices: (params?: { cropName?: string; state?: string }) => {
    const qs = new URLSearchParams();
    if (params?.cropName) qs.set('cropName', params.cropName);
    if (params?.state) qs.set('state', params.state);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<MarketPayload>(`/market${suffix}`);
  },
  createMarketPrice: (payload: Omit<MarketPrice, 'id'>) =>
    request<{ price: MarketPrice }>('/market', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Recommendations
  listRecommendations: (params?: { farmerId?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.farmerId) qs.set('farmerId', params.farmerId);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ recommendations: Recommendation[] }>(`/recommendations${suffix}`);
  },
  updateRecommendationStatus: (id: string, status: Recommendation['status']) =>
    request<{ recommendation: Recommendation }>(`/recommendations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteRecommendation: (id: string) =>
    request<{ deleted: boolean }>(`/recommendations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Chat & Confirmation
  sendChat: (payload: {
    message: string;
    conversationId?: string | null;
    farmerId?: string | null;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) =>
    request<{
      conversationId: string | null;
      persisted: boolean;
      reply: string;
      agentsUsed: string[];
      toolTrace: ToolTraceEntry[];
      pendingConfirmation: PendingConfirmationAction | null;
      pendingConfirmations: PendingConfirmationAction[];
      model: string;
    }>('/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: payload.message,
        ...(payload.conversationId ? { conversationId: payload.conversationId } : {}),
        ...(payload.farmerId ? { farmerId: payload.farmerId } : {}),
        ...(payload.history ? { history: payload.history } : {}),
      }),
    }),
  confirmAction: (id: string) =>
    request<{
      confirmed: boolean;
      toolName: string;
      isError: boolean;
      result: Record<string, unknown>;
      durationMs: number;
    }>(`/chat/confirm/${encodeURIComponent(id)}`, { method: 'POST' }),
  cancelAction: (id: string) =>
    request<{ cancelled: boolean; id: string }>(`/chat/cancel/${encodeURIComponent(id)}`, {
      method: 'POST',
    }),
};
