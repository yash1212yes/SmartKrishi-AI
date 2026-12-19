import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const booleanFromEnv = z
  .string()
  .optional()
  .transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173'),

  OPENAI_API_KEY: z.string().trim().optional().default(''),
  OPENAI_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),

  DATABASE_URL: z.string().trim().optional().default(''),
  DATABASE_SSL: booleanFromEnv,

  OPENWEATHER_API_KEY: z.string().trim().optional().default(''),
  DATA_GOV_API_KEY: z.string().trim().optional().default(''),
  DATA_GOV_RESOURCE_ID: z
    .string()
    .trim()
    .default('9ef84268-d588-465a-a308-a864a43d0070'),

  MCP_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(20000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function getPublicConfigStatus() {
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    openAiConfigured: env.OPENAI_API_KEY.length > 0,
    openAiModel: env.OPENAI_MODEL,
    databaseConfigured: env.DATABASE_URL.length > 0,
    openWeatherConfigured: env.OPENWEATHER_API_KEY.length > 0,
    weatherProvider: env.OPENWEATHER_API_KEY.length > 0 ? 'openweathermap' : 'open-meteo',
    dataGovConfigured: env.DATA_GOV_API_KEY.length > 0,
    marketProvider:
      env.DATA_GOV_API_KEY.length > 0 ? 'data.gov.in + postgresql' : 'postgresql',
    mcpTimeoutMs: env.MCP_REQUEST_TIMEOUT_MS,
  };
}
