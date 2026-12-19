import { z } from 'zod';
import { farmersRepo, type FarmerRecord } from '../database/repositories/farmersRepo.js';
import { cropsRepo } from '../database/repositories/cropsRepo.js';
import { soilRepo, type SoilRecord } from '../database/repositories/soilRepo.js';
import { weatherRepo } from '../database/repositories/weatherRepo.js';
import { marketRepo } from '../database/repositories/marketRepo.js';
import { recommendationsRepo } from '../database/repositories/recommendationsRepo.js';
import { fetchLiveWeather } from './external/weatherApi.js';
import { fetchAgmarknetPrices } from './external/marketApi.js';
import { toolSchemas, type McpToolName } from './schemas.js';

export interface SoilAnalysisSummary {
  ph_status: string;
  nitrogen_status: string;
  phosphorus_status: string;
  potassium_status: string;
  organic_carbon_status: string;
  salinity_status: string;
  notes: string[];
}

export function analyzeSoilRecord(record: SoilRecord): SoilAnalysisSummary {
  const notes: string[] = [];

  let phStatus = 'Optimal (neutral range)';
  if (record.ph_level < 5.5) {
    phStatus = 'Strongly acidic';
    notes.push('Low pH may reduce nutrient availability. Consider soil-test-guided liming.');
  } else if (record.ph_level < 6.0) {
    phStatus = 'Moderately acidic';
    notes.push('Slightly acidic soil suits acid-tolerant crops; verify pH before sensitive plantings.');
  } else if (record.ph_level > 8.2) {
    phStatus = 'Strongly alkaline';
    notes.push('High pH can limit micronutrient uptake (iron, zinc). Incorporate organic matter and consider gypsum based on lab guidance.');
  } else if (record.ph_level > 7.5) {
    phStatus = 'Slightly alkaline';
    notes.push('Slightly alkaline pH; adding compost/green manure helps buffer soil chemistry.');
  }

  let nStatus = 'Not measured';
  if (record.nitrogen_kg_ha !== null) {
    if (record.nitrogen_kg_ha < 280) {
      nStatus = 'Low';
      notes.push('Nitrogen is low (<280 kg/ha). Use split nitrogen doses and legume rotation where suitable.');
    } else if (record.nitrogen_kg_ha <= 560) {
      nStatus = 'Medium';
    } else {
      nStatus = 'High';
      notes.push('Nitrogen is high; avoid excessive urea application to prevent lodging and leaching.');
    }
  }

  let pStatus = 'Not measured';
  if (record.phosphorus_kg_ha !== null) {
    if (record.phosphorus_kg_ha < 11) {
      pStatus = 'Low';
      notes.push('Phosphorus is low; basal phosphorus or phosphate-solubilizing biofertilizers may help.');
    } else if (record.phosphorus_kg_ha <= 25) {
      pStatus = 'Medium';
    } else {
      pStatus = 'High';
    }
  }

  let kStatus = 'Not measured';
  if (record.potassium_kg_ha !== null) {
    if (record.potassium_kg_ha < 110) {
      kStatus = 'Low';
      notes.push('Potassium is low; balanced potash supports stress tolerance and crop quality.');
    } else if (record.potassium_kg_ha <= 280) {
      kStatus = 'Medium';
    } else {
      kStatus = 'High';
    }
  }

  let ocStatus = 'Not measured';
  if (record.organic_carbon_pct !== null) {
    if (record.organic_carbon_pct < 0.5) {
      ocStatus = 'Low';
      notes.push('Organic carbon is low (<0.5%). Incorporate farmyard manure, compost, or crop residue mulch.');
    } else if (record.organic_carbon_pct <= 0.75) {
      ocStatus = 'Medium';
    } else {
      ocStatus = 'High';
    }
  }

  let ecStatus = 'Not measured';
  if (record.electrical_conductivity_ds_m !== null) {
    if (record.electrical_conductivity_ds_m <= 1.0) {
      ecStatus = 'Normal (non-saline)';
    } else if (record.electrical_conductivity_ds_m <= 2.0) {
      ecStatus = 'Slightly saline';
      notes.push('Mild salinity detected; monitor irrigation water quality and drainage.');
    } else {
      ecStatus = 'High salinity';
      notes.push('High electrical conductivity; consult local agronomy lab for salinity reclamation.');
    }
  }

  return {
    ph_status: phStatus,
    nitrogen_status: nStatus,
    phosphorus_status: pStatus,
    potassium_status: kStatus,
    organic_carbon_status: ocStatus,
    salinity_status: ecStatus,
    notes,
  };
}

export async function executeToolHandler(
  toolName: McpToolName,
  rawArgs: unknown
): Promise<Record<string, unknown>> {
  switch (toolName) {
    case 'list_farmers': {
      const args = toolSchemas.list_farmers.parse(rawArgs ?? {});
      const farmers = await farmersRepo.list(args.search);
      return {
        ok: true,
        source: 'postgresql:farmers',
        count: farmers.length,
        farmers,
      };
    }

    case 'get_farmer_details': {
      const args = toolSchemas.get_farmer_details.parse(rawArgs ?? {});
      let farmer: FarmerRecord | null = null;
      let matches: FarmerRecord[] = [];

      if (args.farmer_id) {
        farmer = await farmersRepo.findById(args.farmer_id);
      } else if (args.farmer_code) {
        farmer = await farmersRepo.findByCode(args.farmer_code);
      } else if (args.full_name) {
        matches = await farmersRepo.findByName(args.full_name);
        farmer = matches[0] ?? null;
      }

      if (!farmer) {
        return {
          ok: false,
          source: 'postgresql:farmers',
          error: 'No matching farmer record was found in PostgreSQL.',
          matches: [],
        };
      }

      const [crops, soilRecords, recommendations] = await Promise.all([
        cropsRepo.list({ farmerId: farmer.id }),
        soilRepo.list(farmer.id),
        recommendationsRepo.list({ farmerId: farmer.id }),
      ]);

      return {
        ok: true,
        source: 'postgresql:farmers+crops+soil_records+recommendations',
        farmer,
        other_matches: matches.length > 1 ? matches.slice(1) : [],
        crops,
        soil_records: soilRecords,
        recommendations,
      };
    }

    case 'register_farmer': {
      const args = toolSchemas.register_farmer.parse(rawArgs ?? {});
      const farmer = await farmersRepo.create(args);
      return {
        ok: true,
        source: 'postgresql:farmers',
        message: `Registered farmer ${farmer.full_name} with code ${farmer.farmer_code}.`,
        farmer,
      };
    }

    case 'get_crop_information': {
      const args = toolSchemas.get_crop_information.parse(rawArgs ?? {});
      const crops = await cropsRepo.list({
        cropName: args.crop_name,
        season: args.season,
        soilType: args.soil_type,
        farmerId: args.farmer_id,
      });
      return {
        ok: true,
        source: 'postgresql:crops',
        count: crops.length,
        crops,
      };
    }

    case 'get_weather_information': {
      const args = toolSchemas.get_weather_information.parse(rawArgs ?? {});
      const weather = await fetchLiveWeather(args.location);

      let snapshotSaved = false;
      let snapshotError: string | undefined;

      if (args.save_snapshot) {
        try {
          await weatherRepo.saveSnapshot({
            farmer_id: args.farmer_id ?? null,
            location_name: weather.location_name,
            latitude: weather.latitude,
            longitude: weather.longitude,
            provider: weather.provider,
            temperature_c: weather.current.temperature_c,
            humidity_pct: weather.current.humidity_pct,
            wind_speed_kmh: weather.current.wind_speed_kmh,
            precipitation_mm: weather.current.precipitation_mm,
            condition_summary: weather.current.condition_summary,
            forecast_json: weather.forecast,
          });
          snapshotSaved = true;
        } catch (err) {
          snapshotError =
            err instanceof Error ? err.message : 'Could not persist weather snapshot.';
        }
      }

      return {
        ok: true,
        source: `external:${weather.provider}`,
        snapshot_saved: snapshotSaved,
        ...(snapshotError ? { snapshot_error: snapshotError } : {}),
        weather,
      };
    }

    case 'get_soil_details': {
      const args = toolSchemas.get_soil_details.parse(rawArgs ?? {});
      let farmerId = args.farmer_id;

      if (!farmerId && args.farmer_code) {
        const farmer = await farmersRepo.findByCode(args.farmer_code);
        if (!farmer) {
          return {
            ok: false,
            source: 'postgresql:soil_records',
            error: `No farmer found with code "${args.farmer_code}".`,
          };
        }
        farmerId = farmer.id;
      }

      const records = await soilRepo.list(farmerId);
      const analyzed = records.map((rec) => ({
        ...rec,
        analysis: analyzeSoilRecord(rec),
      }));

      return {
        ok: true,
        source: 'postgresql:soil_records',
        count: analyzed.length,
        soil_records: analyzed,
      };
    }

    case 'get_market_prices': {
      const args = toolSchemas.get_market_prices.parse(rawArgs ?? {});
      let liveRecords: Awaited<ReturnType<typeof fetchAgmarknetPrices>> = [];
      let liveApiError: string | undefined;

      try {
        liveRecords = await fetchAgmarknetPrices({
          cropName: args.crop_name,
          state: args.state,
          district: args.district,
          limit: args.limit,
        });
      } catch (err) {
        liveApiError = err instanceof Error ? err.message : 'Agmarknet API error.';
      }

      let dbRecords: Awaited<ReturnType<typeof marketRepo.list>> = [];
      let dbError: string | undefined;
      try {
        dbRecords = await marketRepo.list({
          cropName: args.crop_name,
          state: args.state,
          district: args.district,
          limit: args.limit,
        });
      } catch (err) {
        dbError = err instanceof Error ? err.message : 'PostgreSQL unavailable.';
      }

      if (liveRecords.length === 0 && dbRecords.length === 0 && dbError) {
        throw new Error(dbError);
      }

      const combined = liveRecords.length > 0 ? liveRecords : dbRecords;

      // Build simple trend comparison if multiple dates exist for the same crop
      const sortedByDate = [...combined].sort((a, b) =>
        a.price_date.localeCompare(b.price_date)
      );
      let trend: Record<string, unknown> | null = null;
      if (sortedByDate.length >= 2) {
        const first = sortedByDate[0]!;
        const last = sortedByDate[sortedByDate.length - 1]!;
        const diff = last.modal_price_inr - first.modal_price_inr;
        const pct = first.modal_price_inr > 0 ? (diff / first.modal_price_inr) * 100 : 0;
        trend = {
          from_date: first.price_date,
          to_date: last.price_date,
          from_modal_inr: first.modal_price_inr,
          to_modal_inr: last.modal_price_inr,
          change_inr: Number(diff.toFixed(2)),
          change_pct: Number(pct.toFixed(2)),
          direction: diff > 0 ? 'upward' : diff < 0 ? 'downward' : 'stable',
        };
      }

      return {
        ok: true,
        source: liveRecords.length > 0 ? 'external:data.gov.in-agmarknet' : 'postgresql:market_prices',
        live_api_used: liveRecords.length > 0,
        ...(liveApiError ? { live_api_note: liveApiError } : {}),
        ...(dbError ? { database_note: dbError } : {}),
        count: combined.length,
        trend,
        prices: combined,
      };
    }

    case 'save_farming_recommendation': {
      const args = toolSchemas.save_farming_recommendation.parse(rawArgs ?? {});
      const recommendation = await recommendationsRepo.create(args);
      return {
        ok: true,
        source: 'postgresql:recommendations',
        message: `Saved recommendation "${recommendation.title}".`,
        recommendation,
      };
    }

    case 'get_farmer_recommendations': {
      const args = toolSchemas.get_farmer_recommendations.parse(rawArgs ?? {});
      const recommendations = await recommendationsRepo.list({
        farmerId: args.farmer_id,
        category: args.category,
      });
      return {
        ok: true,
        source: 'postgresql:recommendations',
        count: recommendations.length,
        recommendations,
      };
    }

    default: {
      const exhaustive: never = toolName;
      throw new z.ZodError([
        {
          code: 'custom',
          message: `Unknown MCP tool: ${String(exhaustive)}`,
          path: ['toolName'],
        },
      ]);
    }
  }
}
