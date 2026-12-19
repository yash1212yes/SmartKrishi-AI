import { z } from 'zod';

const uuidSchema = z.string().uuid('Must be a valid UUID');

export const toolSchemas = {
  list_farmers: z.object({
    search: z.string().trim().max(120).optional().describe('Optional name, farmer code, district, or state filter'),
  }),

  get_farmer_details: z.object({
    farmer_id: uuidSchema.optional().describe('Farmer UUID'),
    farmer_code: z.string().trim().max(32).optional().describe('Unique farmer code such as SK-MH-001'),
    full_name: z.string().trim().max(120).optional().describe('Partial or full farmer name to look up'),
  }).refine(
    (data) => Boolean(data.farmer_id || data.farmer_code || data.full_name),
    { message: 'Provide at least one of farmer_id, farmer_code, or full_name.' }
  ),

  register_farmer: z.object({
    full_name: z.string().trim().min(2).max(120).describe('Full name of the farmer'),
    phone: z.string().trim().max(20).optional().describe('Contact phone number'),
    email: z.string().trim().email().max(160).optional().describe('Email address'),
    state: z.string().trim().min(2).max(80).describe('State name (e.g., Maharashtra)'),
    district: z.string().trim().min(2).max(80).describe('District name (e.g., Kolhapur)'),
    village: z.string().trim().max(120).optional().describe('Village or town name'),
    farm_size_acres: z.number().positive().max(100000).describe('Total farm size in acres'),
    irrigation_type: z.string().trim().min(2).max(60).optional().describe('Canal, Drip, Tubewell, Rainfed, etc.'),
    preferred_language: z.string().trim().min(2).max(40).optional().describe('Preferred language for advice'),
    primary_crops: z.array(z.string().trim().min(1).max(60)).max(15).optional().describe('List of primary crops'),
  }),

  get_crop_information: z.object({
    crop_name: z.string().trim().max(100).optional().describe('Crop name filter (e.g., Sugarcane, Wheat, Soybean)'),
    season: z.enum(['Kharif', 'Rabi', 'Zaid', 'Annual']).optional().describe('Agricultural season'),
    soil_type: z.string().trim().max(80).optional().describe('Soil type filter (e.g., Black Clay, Alluvial)'),
    farmer_id: uuidSchema.optional().describe('Filter planting records for a specific farmer'),
  }),

  get_weather_information: z.object({
    location: z.string().trim().min(2).max(140).describe('City, town, or district name (e.g., Kolhapur, Maharashtra)'),
    farmer_id: uuidSchema.optional().describe('Optional farmer UUID to associate cached snapshot'),
    save_snapshot: z.boolean().optional().default(false).describe('Save fetched weather snapshot into PostgreSQL if connected'),
  }),

  get_soil_details: z.object({
    farmer_id: uuidSchema.optional().describe('Farmer UUID to fetch soil lab reports for'),
    farmer_code: z.string().trim().max(32).optional().describe('Farmer code such as SK-MH-001'),
  }),

  get_market_prices: z.object({
    crop_name: z.string().trim().max(100).optional().describe('Crop/commodity name (e.g., Sugarcane, Wheat)'),
    state: z.string().trim().max(80).optional().describe('State filter (e.g., Maharashtra, Punjab)'),
    district: z.string().trim().max(80).optional().describe('District filter'),
    limit: z.number().int().min(1).max(50).optional().default(20).describe('Maximum records to return'),
  }),

  save_farming_recommendation: z.object({
    farmer_id: uuidSchema.optional().describe('Farmer UUID to attach the recommendation to'),
    category: z.enum(['crop', 'soil', 'weather', 'market', 'general']).describe('Category of recommendation'),
    title: z.string().trim().min(3).max(200).describe('Short recommendation headline'),
    summary: z.string().trim().min(10).max(1000).describe('Concise recommendation summary'),
    details: z.string().trim().max(4000).optional().describe('Actionable detailed steps, precautions, and uncertainty notes'),
    confidence: z.enum(['high', 'moderate', 'low']).optional().default('moderate').describe('Confidence level'),
    source_agent: z.string().trim().min(2).max(80).optional().default('Main Orchestrator Agent').describe('Agent that produced this advice'),
  }),

  get_farmer_recommendations: z.object({
    farmer_id: uuidSchema.optional().describe('Farmer UUID'),
    category: z.enum(['crop', 'soil', 'weather', 'market', 'general']).optional().describe('Optional category filter'),
  }),
} as const;

export type McpToolName = keyof typeof toolSchemas;

export const MUTATING_TOOLS: ReadonlySet<McpToolName> = new Set([
  'register_farmer',
  'save_farming_recommendation',
]);

export function isMutatingTool(name: string): name is McpToolName {
  return MUTATING_TOOLS.has(name as McpToolName);
}

export const TOOL_METADATA: Record<
  McpToolName,
  {
    title: string;
    description: string;
    agentGroup: 'farmer' | 'crop' | 'weather' | 'soil' | 'market' | 'general';
    requiresConfirmation: boolean;
  }
> = {
  list_farmers: {
    title: 'List Farmers',
    description: 'Search and list registered farmer profiles from PostgreSQL.',
    agentGroup: 'farmer',
    requiresConfirmation: false,
  },
  get_farmer_details: {
    title: 'Get Farmer Details',
    description: 'Fetch a farmer profile along with their linked crop records, soil records, and recent recommendations.',
    agentGroup: 'farmer',
    requiresConfirmation: false,
  },
  register_farmer: {
    title: 'Register Farmer',
    description: 'Create a new farmer profile in PostgreSQL. Requires user confirmation before execution.',
    agentGroup: 'farmer',
    requiresConfirmation: true,
  },
  get_crop_information: {
    title: 'Get Crop Information',
    description: 'Retrieve crop catalog entries and farmer planting records filtered by crop name, season, soil type, or farmer ID.',
    agentGroup: 'crop',
    requiresConfirmation: false,
  },
  get_weather_information: {
    title: 'Get Weather Information',
    description: 'Fetch live current weather, 5-day forecast, and farming precautions from OpenWeatherMap (if configured) or Open-Meteo.',
    agentGroup: 'weather',
    requiresConfirmation: false,
  },
  get_soil_details: {
    title: 'Get Soil Details',
    description: 'Retrieve soil lab records (pH, NPK, organic carbon, moisture, EC) from PostgreSQL and compute rule-based parameter ratings.',
    agentGroup: 'soil',
    requiresConfirmation: false,
  },
  get_market_prices: {
    title: 'Get Market Prices',
    description: 'Retrieve mandi/APMC crop prices and trend summaries from Agmarknet (when DATA_GOV_API_KEY is configured) and PostgreSQL.',
    agentGroup: 'market',
    requiresConfirmation: false,
  },
  save_farming_recommendation: {
    title: 'Save Farming Recommendation',
    description: 'Persist an AI-generated farming recommendation into PostgreSQL. Requires user confirmation before execution.',
    agentGroup: 'general',
    requiresConfirmation: true,
  },
  get_farmer_recommendations: {
    title: 'Get Farmer Recommendations',
    description: 'Fetch saved farming recommendations from PostgreSQL, optionally filtered by farmer and category.',
    agentGroup: 'general',
    requiresConfirmation: false,
  },
};
