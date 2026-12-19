-- SmartKrishi AI - Sample Seed Data (Idempotent)
-- Deterministic UUIDs allow re-running safely without duplicating rows.

-- 1. Farmers
INSERT INTO farmers (
  id, farmer_code, full_name, phone, email, state, district, village,
  farm_size_acres, irrigation_type, preferred_language, primary_crops
) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'SK-MH-001',
    'Rajesh Patil',
    '+91-9822011223',
    'rajesh.patil@example.com',
    'Maharashtra',
    'Kolhapur',
    'Shirol',
    8.50,
    'Drip + Canal',
    'Marathi',
    ARRAY['Sugarcane', 'Soybean']
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'SK-PB-002',
    'Harpreet Singh',
    '+91-9814022334',
    'harpreet.singh@example.com',
    'Punjab',
    'Ludhiana',
    'Samrala',
    14.00,
    'Tubewell',
    'Punjabi',
    ARRAY['Wheat', 'Rice']
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'SK-KA-003',
    'Ananya Gowda',
    '+91-9845033445',
    'ananya.gowda@example.com',
    'Karnataka',
    'Mandya',
    'Maddur',
    5.25,
    'Canal',
    'Kannada',
    ARRAY['Sugarcane', 'Ragi', 'Turmeric']
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Crops (Catalog entries + farmer planting records)
INSERT INTO crops (
  id, farmer_id, crop_name, variety, season, suitable_soil_types,
  ideal_ph_min, ideal_ph_max, water_requirement, duration_days,
  area_acres, sowing_date, expected_harvest_date, status, advisory_notes
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Sugarcane',
    'Co 86032',
    'Annual',
    ARRAY['Black Clay', 'Loamy', 'Alluvial'],
    6.0, 7.8, 'High', 360,
    5.00, '2026-01-15', '2027-01-10', 'growing',
    'Responds well to drip fertigation and balanced NPK with trash mulching.'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Soybean',
    'JS 9305',
    'Kharif',
    ARRAY['Black Clay', 'Medium Loam'],
    6.0, 7.2, 'Moderate', 95,
    3.50, '2026-06-22', '2026-09-25', 'harvested',
    'Good drainage is critical during pod filling. Rotate with wheat or gram.'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'Wheat',
    'PBW 826',
    'Rabi',
    ARRAY['Alluvial', 'Loamy', 'Clay Loam'],
    6.0, 7.5, 'Moderate', 145,
    10.00, '2026-11-10', '2027-04-05', 'growing',
    'Ensure timely irrigation at crown root initiation (CRI) and flowering stages.'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    NULL,
    'Cotton',
    'Bt Hybrid',
    'Kharif',
    ARRAY['Black Clay', 'Deep Loam'],
    6.0, 8.0, 'Moderate', 165,
    NULL, NULL, NULL, 'catalog',
    'Performs well in warm semi-arid climates with deep moisture-retentive black soil.'
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    NULL,
    'Rice',
    'PR 126',
    'Kharif',
    ARRAY['Clay', 'Clay Loam', 'Alluvial'],
    5.5, 7.0, 'High', 123,
    NULL, NULL, NULL, 'catalog',
    'Short-duration paddy suited for water-efficient alternate wetting and drying.'
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    NULL,
    'Chickpea',
    'JG 11',
    'Rabi',
    ARRAY['Black Clay', 'Sandy Loam', 'Loamy'],
    6.0, 7.8, 'Low', 100,
    NULL, NULL, NULL, 'catalog',
    'Nitrogen-fixing pulse ideal for residual soil moisture and crop rotation.'
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    '11111111-1111-4111-8111-111111111103',
    'Turmeric',
    'Salem',
    'Kharif',
    ARRAY['Red Loam', 'Sandy Loam', 'Clay Loam'],
    5.5, 7.5, 'Moderate', 240,
    1.50, '2026-05-20', '2027-01-15', 'growing',
    'Requires well-drained soils, organic mulch, and protection from waterlogging.'
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    NULL,
    'Maize',
    'DHM 117',
    'Kharif',
    ARRAY['Loamy', 'Sandy Loam', 'Alluvial'],
    5.8, 7.5, 'Moderate', 105,
    NULL, NULL, NULL, 'catalog',
    'Versatile cereal suited to moderate rainfall; avoid water stagnation early on.'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Soil Records
INSERT INTO soil_records (
  id, farmer_id, plot_name, soil_type, ph_level,
  nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha,
  organic_carbon_pct, electrical_conductivity_ds_m, moisture_pct,
  sample_date, lab_notes
) VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    'Riverbank Plot A',
    'Black Clay',
    7.4,
    248.0, 26.5, 310.0,
    0.68, 0.42, 34.0,
    '2026-11-18',
    'Moderately low nitrogen; adequate potassium. Organic compost recommended before top dressing.'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111102',
    'North Field Block 2',
    'Alluvial Loam',
    7.9,
    210.0, 18.0, 195.0,
    0.44, 0.61, 22.5,
    '2026-10-28',
    'Slightly alkaline with low organic carbon. Incorporate green manure or farmyard manure.'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111103',
    'West Terrace',
    'Red Loam',
    6.4,
    290.0, 31.0, 235.0,
    0.72, 0.29, 28.0,
    '2026-11-05',
    'Balanced pH and healthy organic carbon for turmeric and sugarcane.'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Market Prices (Multi-date snapshots for trend comparison)
INSERT INTO market_prices (
  id, crop_name, variety, market_name, district, state,
  min_price_inr, modal_price_inr, max_price_inr, unit, price_date, source
) VALUES
  ('44444444-4444-4444-8444-444444444401', 'Sugarcane', 'Co 86032', 'Kolhapur APMC', 'Kolhapur', 'Maharashtra', 3150, 3400, 3550, 'INR/tonne', '2026-11-20', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444402', 'Sugarcane', 'Co 86032', 'Kolhapur APMC', 'Kolhapur', 'Maharashtra', 3200, 3450, 3620, 'INR/tonne', '2026-12-04', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444403', 'Sugarcane', 'Co 86032', 'Kolhapur APMC', 'Kolhapur', 'Maharashtra', 3250, 3520, 3700, 'INR/tonne', '2026-12-17', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444404', 'Sugarcane', 'General', 'Mandya APMC', 'Mandya', 'Karnataka', 3100, 3380, 3510, 'INR/tonne', '2026-12-17', 'sample-seed'),

  ('44444444-4444-4444-8444-444444444405', 'Wheat', 'HD 2967', 'Ludhiana Mandi', 'Ludhiana', 'Punjab', 2380, 2450, 2520, 'INR/quintal', '2026-11-20', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444406', 'Wheat', 'HD 2967', 'Ludhiana Mandi', 'Ludhiana', 'Punjab', 2410, 2490, 2575, 'INR/quintal', '2026-12-04', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444407', 'Wheat', 'HD 2967', 'Ludhiana Mandi', 'Ludhiana', 'Punjab', 2440, 2530, 2610, 'INR/quintal', '2026-12-17', 'sample-seed'),

  ('44444444-4444-4444-8444-444444444408', 'Soybean', 'Yellow', 'Sangli APMC', 'Sangli', 'Maharashtra', 4450, 4720, 4910, 'INR/quintal', '2026-12-04', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444409', 'Soybean', 'Yellow', 'Sangli APMC', 'Sangli', 'Maharashtra', 4520, 4780, 4980, 'INR/quintal', '2026-12-17', 'sample-seed'),

  ('44444444-4444-4444-8444-444444444410', 'Rice', 'Basmati 1121', 'Amritsar Mandi', 'Amritsar', 'Punjab', 3800, 4120, 4390, 'INR/quintal', '2026-12-17', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444411', 'Turmeric', 'Finger', 'Erode Market', 'Erode', 'Tamil Nadu', 13200, 14500, 15800, 'INR/quintal', '2026-12-17', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444412', 'Cotton', 'Medium Staple', 'Akola APMC', 'Akola', 'Maharashtra', 6850, 7180, 7420, 'INR/quintal', '2026-12-17', 'sample-seed'),
  ('44444444-4444-4444-8444-444444444413', 'Chickpea', 'Desi', 'Latur APMC', 'Latur', 'Maharashtra', 5600, 5880, 6100, 'INR/quintal', '2026-12-17', 'sample-seed')
ON CONFLICT (id) DO NOTHING;

-- 5. Recommendations
INSERT INTO recommendations (
  id, farmer_id, category, title, summary, details, confidence, source_agent, status
) VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    '11111111-1111-4111-8111-111111111101',
    'soil',
    'Boost Nitrogen & Organic Matter in Riverbank Plot A',
    'Soil report shows moderately low nitrogen (248 kg/ha) and healthy potassium (310 kg/ha).',
    'Apply split doses of nitrogen through drip fertigation rather than a single heavy broadcast. Incorporate well-decomposed farmyard manure or sugarcane trash mulch to sustain organic carbon above 0.7%.',
    'high',
    'Soil Analysis Agent',
    'active'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '11111111-1111-4111-8111-111111111102',
    'crop',
    'Rabi Pulse Rotation After Wheat Harvest',
    'Introduce chickpea or moong after wheat to improve low soil organic carbon (0.44%).',
    'Because North Field Block 2 has slightly alkaline pH (7.9) and low organic carbon, integrating a short-duration legume improves soil structure and reduces synthetic nitrogen demand.',
    'moderate',
    'Crop Advisory Agent',
    'active'
  )
ON CONFLICT (id) DO NOTHING;
