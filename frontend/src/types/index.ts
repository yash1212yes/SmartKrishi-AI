export type PageId =
  | 'dashboard'
  | 'chat'
  | 'farmers'
  | 'crops'
  | 'weather'
  | 'soil'
  | 'market'
  | 'recommendations'
  | 'settings';

export interface SystemHealth {
  status: string;
  service: string;
  timestamp: string;
  database: {
    configured: boolean;
    connected: boolean;
    message: string;
    latencyMs?: number;
  };
  mcp: {
    connected: boolean;
    toolCount: number;
    transport: string;
  };
  openai: {
    configured: boolean;
    model: string;
  };
  externalApis: {
    weatherProvider: string;
    marketProvider: string;
  };
}

export interface SettingsStatus {
  config: {
    nodeEnv: string;
    port: number;
    openAiConfigured: boolean;
    openAiModel: string;
    databaseConfigured: boolean;
    openWeatherConfigured: boolean;
    weatherProvider: string;
    dataGovConfigured: boolean;
    marketProvider: string;
    mcpTimeoutMs: number;
  };
  database: SystemHealth['database'];
  mcp: {
    connected: boolean;
    connectedAt: string | null;
    transport: string;
    serverName: string;
    toolCount: number;
    tools: Array<{ name: string; title?: string; description: string }>;
    lastError: string | null;
  };
  setupInstructions: string[];
}

export interface Farmer {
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
}

export interface SoilAnalysis {
  ph_status: string;
  nitrogen_status: string;
  phosphorus_status: string;
  potassium_status: string;
  organic_carbon_status: string;
  salinity_status: string;
  notes: string[];
}

export interface SoilRecord {
  id: string;
  farmer_id: string;
  farmer_name?: string;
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
  analysis?: SoilAnalysis;
}

export interface WeatherForecastItem {
  date: string;
  temp_min_c: number;
  temp_max_c: number;
  precipitation_mm: number;
  precipitation_prob_pct: number | null;
  wind_speed_max_kmh: number;
  condition: string;
}

export interface WeatherPayload {
  source: string;
  snapshot_saved?: boolean;
  snapshot_error?: string;
  weather: {
    location_name: string;
    latitude: number;
    longitude: number;
    provider: string;
    current: {
      temperature_c: number;
      humidity_pct: number;
      wind_speed_kmh: number;
      precipitation_mm: number;
      condition_summary: string;
    };
    forecast: WeatherForecastItem[];
    farming_precautions: string[];
    fetched_at: string;
  };
}

export interface MarketPrice {
  id?: string;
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

export interface MarketPayload {
  ok: boolean;
  source: string;
  live_api_used: boolean;
  live_api_note?: string;
  database_note?: string;
  count: number;
  trend: {
    from_date: string;
    to_date: string;
    from_modal_inr: number;
    to_modal_inr: number;
    change_inr: number;
    change_pct: number;
    direction: 'upward' | 'downward' | 'stable';
  } | null;
  prices: MarketPrice[];
}

export interface Recommendation {
  id: string;
  farmer_id: string | null;
  farmer_name?: string;
  category: 'crop' | 'soil' | 'weather' | 'market' | 'general';
  title: string;
  summary: string;
  details: string | null;
  confidence: 'high' | 'moderate' | 'low';
  source_agent: string;
  status: 'active' | 'applied' | 'archived';
  created_at: string;
}

export interface ToolTraceEntry {
  agent: string;
  toolName: string;
  args: Record<string, unknown>;
  isError: boolean;
  durationMs: number;
  summary: string;
  interceptedForConfirmation?: boolean;
}

export interface PendingConfirmationAction {
  id: string;
  toolName: 'register_farmer' | 'save_farming_recommendation';
  title: string;
  description: string;
  arguments: Record<string, unknown>;
  requestedByAgent: string;
  createdAt: string;
  expiresAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agentsUsed?: string[];
  toolTrace?: ToolTraceEntry[];
  pendingConfirmations?: PendingConfirmationAction[];
  confirmationStates?: Record<string, 'pending' | 'confirmed' | 'cancelled'>;
  createdAt: string;
}
