-- SmartKrishi AI - PostgreSQL Database Schema
-- Requires PostgreSQL 13+ (for built-in gen_random_uuid())

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger to keep updated_at current
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Farmers
CREATE TABLE IF NOT EXISTS farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_code VARCHAR(32) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(160),
  state VARCHAR(80) NOT NULL,
  district VARCHAR(80) NOT NULL,
  village VARCHAR(120),
  farm_size_acres NUMERIC(10, 2) NOT NULL CHECK (farm_size_acres > 0),
  irrigation_type VARCHAR(60) NOT NULL DEFAULT 'Canal',
  preferred_language VARCHAR(40) NOT NULL DEFAULT 'English',
  primary_crops TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_farmers_updated_at ON farmers;
CREATE TRIGGER trg_farmers_updated_at
  BEFORE UPDATE ON farmers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_farmers_state_district ON farmers (state, district);

-- 2. Crops (knowledge catalog + farmer-linked planting records)
CREATE TABLE IF NOT EXISTS crops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  crop_name VARCHAR(100) NOT NULL,
  variety VARCHAR(100),
  season VARCHAR(40) NOT NULL CHECK (season IN ('Kharif', 'Rabi', 'Zaid', 'Annual')),
  suitable_soil_types TEXT[] NOT NULL DEFAULT '{}',
  ideal_ph_min NUMERIC(3, 1) CHECK (ideal_ph_min >= 0 AND ideal_ph_min <= 14),
  ideal_ph_max NUMERIC(3, 1) CHECK (ideal_ph_max >= 0 AND ideal_ph_max <= 14),
  water_requirement VARCHAR(30) CHECK (water_requirement IN ('Low', 'Moderate', 'High')),
  duration_days INTEGER CHECK (duration_days > 0),
  area_acres NUMERIC(10, 2) CHECK (area_acres IS NULL OR area_acres > 0),
  sowing_date DATE,
  expected_harvest_date DATE,
  status VARCHAR(40) NOT NULL DEFAULT 'catalog'
    CHECK (status IN ('catalog', 'planned', 'growing', 'harvested')),
  advisory_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_crops_updated_at ON crops;
CREATE TRIGGER trg_crops_updated_at
  BEFORE UPDATE ON crops
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_crops_name_season ON crops (LOWER(crop_name), season);
CREATE INDEX IF NOT EXISTS idx_crops_farmer_id ON crops (farmer_id);

-- 3. Soil Records
CREATE TABLE IF NOT EXISTS soil_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  plot_name VARCHAR(100) NOT NULL DEFAULT 'Main Plot',
  soil_type VARCHAR(60) NOT NULL,
  ph_level NUMERIC(3, 1) NOT NULL CHECK (ph_level >= 0 AND ph_level <= 14),
  nitrogen_kg_ha NUMERIC(8, 2) CHECK (nitrogen_kg_ha >= 0),
  phosphorus_kg_ha NUMERIC(8, 2) CHECK (phosphorus_kg_ha >= 0),
  potassium_kg_ha NUMERIC(8, 2) CHECK (potassium_kg_ha >= 0),
  organic_carbon_pct NUMERIC(5, 2) CHECK (organic_carbon_pct >= 0 AND organic_carbon_pct <= 100),
  electrical_conductivity_ds_m NUMERIC(6, 2) CHECK (electrical_conductivity_ds_m >= 0),
  moisture_pct NUMERIC(5, 2) CHECK (moisture_pct >= 0 AND moisture_pct <= 100),
  sample_date DATE NOT NULL DEFAULT CURRENT_DATE,
  lab_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_soil_farmer_date ON soil_records (farmer_id, sample_date DESC);

-- 4. Weather Records (cached snapshots from real weather APIs)
CREATE TABLE IF NOT EXISTS weather_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  location_name VARCHAR(160) NOT NULL,
  latitude NUMERIC(8, 5),
  longitude NUMERIC(8, 5),
  provider VARCHAR(40) NOT NULL,
  temperature_c NUMERIC(5, 2),
  humidity_pct NUMERIC(5, 2),
  wind_speed_kmh NUMERIC(6, 2),
  precipitation_mm NUMERIC(6, 2),
  condition_summary VARCHAR(160),
  forecast_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weather_location_time ON weather_records (LOWER(location_name), recorded_at DESC);

-- 5. Market Prices
CREATE TABLE IF NOT EXISTS market_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  crop_name VARCHAR(100) NOT NULL,
  variety VARCHAR(100) NOT NULL DEFAULT 'FAQ',
  market_name VARCHAR(120) NOT NULL,
  district VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL,
  min_price_inr NUMERIC(10, 2) NOT NULL CHECK (min_price_inr >= 0),
  modal_price_inr NUMERIC(10, 2) NOT NULL CHECK (modal_price_inr >= 0),
  max_price_inr NUMERIC(10, 2) NOT NULL CHECK (max_price_inr >= 0),
  unit VARCHAR(40) NOT NULL DEFAULT 'INR/quintal',
  price_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source VARCHAR(60) NOT NULL DEFAULT 'agmarknet-snapshot',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_market_crop_date ON market_prices (LOWER(crop_name), price_date DESC);
CREATE INDEX IF NOT EXISTS idx_market_state ON market_prices (LOWER(state), price_date DESC);

-- 6. Recommendations
CREATE TABLE IF NOT EXISTS recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID REFERENCES farmers(id) ON DELETE CASCADE,
  category VARCHAR(40) NOT NULL CHECK (category IN ('crop', 'soil', 'weather', 'market', 'general')),
  title VARCHAR(200) NOT NULL,
  summary TEXT NOT NULL,
  details TEXT,
  confidence VARCHAR(20) NOT NULL DEFAULT 'moderate' CHECK (confidence IN ('high', 'moderate', 'low')),
  source_agent VARCHAR(80) NOT NULL DEFAULT 'Main Orchestrator Agent',
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'applied', 'archived')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendations_farmer_time ON recommendations (farmer_id, created_at DESC);

-- 7. Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL DEFAULT 'New Farming Consultation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON conversations;
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations (updated_at DESC);

-- 8. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  agents_used TEXT[] NOT NULL DEFAULT '{}',
  tool_trace JSONB NOT NULL DEFAULT '[]'::jsonb,
  pending_confirmation JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_time ON messages (conversation_id, created_at ASC);
