import { env } from '../../config/env.js';

export interface DailyForecastItem {
  date: string;
  temp_min_c: number;
  temp_max_c: number;
  precipitation_mm: number;
  precipitation_prob_pct: number | null;
  wind_speed_max_kmh: number;
  condition: string;
}

export interface WeatherResult {
  location_name: string;
  latitude: number;
  longitude: number;
  provider: 'openweathermap' | 'open-meteo';
  current: {
    temperature_c: number;
    humidity_pct: number;
    wind_speed_kmh: number;
    precipitation_mm: number;
    condition_summary: string;
  };
  forecast: DailyForecastItem[];
  farming_precautions: string[];
  fetched_at: string;
}

const WMO_WEATHER_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

function derivePrecautions(
  current: WeatherResult['current'],
  forecast: DailyForecastItem[]
): string[] {
  const tips: string[] = [];
  const nextRain = forecast.slice(0, 3).reduce((sum, d) => sum + d.precipitation_mm, 0);
  const maxTemp = Math.max(current.temperature_c, ...forecast.slice(0, 3).map((d) => d.temp_max_c));
  const minTemp = Math.min(current.temperature_c, ...forecast.slice(0, 3).map((d) => d.temp_min_c));

  if (nextRain >= 20) {
    tips.push('Heavy rain expected within 72 hours: clear field drainage channels and postpone fertilizer broadcasting or pesticide spraying.');
  } else if (nextRain >= 5) {
    tips.push('Light to moderate rainfall forecasted: delay scheduled irrigation to conserve water and reduce root waterlogging.');
  } else {
    tips.push('Low rainfall expected over the next 3 days: monitor soil moisture and schedule irrigation during cool morning or evening hours.');
  }

  if (maxTemp >= 36) {
    tips.push(`High heat forecast (${Math.round(maxTemp)}°C): consider mulching and light irrigation to reduce heat stress during flowering/pod-filling.`);
  }
  if (minTemp <= 8) {
    tips.push(`Cool nights forecast (${Math.round(minTemp)}°C): inspect sensitive vegetable/nursery crops for cold or frost stress.`);
  }
  if (current.wind_speed_kmh >= 20) {
    tips.push('Strong winds detected: avoid foliar spraying to prevent spray drift and protect tall crops/young saplings.');
  }
  if (current.humidity_pct >= 80) {
    tips.push('High humidity increases fungal disease risk: inspect undersides of leaves and ensure good crop canopy airflow.');
  }

  return tips;
}

async function fetchJson<T>(url: string, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromOpenWeatherMap(location: string): Promise<WeatherResult> {
  const key = encodeURIComponent(env.OPENWEATHER_API_KEY);
  const q = encodeURIComponent(location);

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${q}&units=metric&appid=${key}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${q}&units=metric&appid=${key}`;

  const [curr, fore] = await Promise.all([
    fetchJson<{
      name: string;
      sys?: { country?: string };
      coord: { lat: number; lon: number };
      main: { temp: number; humidity: number };
      wind: { speed: number };
      rain?: { '1h'?: number; '3h'?: number };
      weather: Array<{ description: string }>;
    }>(currentUrl),
    fetchJson<{
      list: Array<{
        dt_txt: string;
        main: { temp_min: number; temp_max: number };
        wind: { speed: number };
        rain?: { '3h'?: number };
        pop?: number;
        weather: Array<{ description: string }>;
      }>;
    }>(forecastUrl),
  ]);

  const byDate = new Map<
    string,
    { min: number; max: number; rain: number; pop: number; wind: number; cond: string }
  >();

  for (const item of fore.list) {
    const date = item.dt_txt.slice(0, 10);
    const windKmh = Number((item.wind.speed * 3.6).toFixed(1));
    const rainMm = item.rain?.['3h'] ?? 0;
    const popPct = Math.round((item.pop ?? 0) * 100);
    const existing = byDate.get(date);
    if (!existing) {
      byDate.set(date, {
        min: item.main.temp_min,
        max: item.main.temp_max,
        rain: rainMm,
        pop: popPct,
        wind: windKmh,
        cond: item.weather[0]?.description ?? 'Clear',
      });
    } else {
      existing.min = Math.min(existing.min, item.main.temp_min);
      existing.max = Math.max(existing.max, item.main.temp_max);
      existing.rain += rainMm;
      existing.pop = Math.max(existing.pop, popPct);
      existing.wind = Math.max(existing.wind, windKmh);
    }
  }

  const forecast: DailyForecastItem[] = Array.from(byDate.entries())
    .slice(0, 5)
    .map(([date, agg]) => ({
      date,
      temp_min_c: Number(agg.min.toFixed(1)),
      temp_max_c: Number(agg.max.toFixed(1)),
      precipitation_mm: Number(agg.rain.toFixed(1)),
      precipitation_prob_pct: agg.pop,
      wind_speed_max_kmh: Number(agg.wind.toFixed(1)),
      condition: agg.cond,
    }));

  const current: WeatherResult['current'] = {
    temperature_c: Number(curr.main.temp.toFixed(1)),
    humidity_pct: Math.round(curr.main.humidity),
    wind_speed_kmh: Number((curr.wind.speed * 3.6).toFixed(1)),
    precipitation_mm: Number((curr.rain?.['1h'] ?? curr.rain?.['3h'] ?? 0).toFixed(1)),
    condition_summary: curr.weather[0]?.description ?? 'Unavailable',
  };

  return {
    location_name: curr.sys?.country ? `${curr.name}, ${curr.sys.country}` : curr.name,
    latitude: curr.coord.lat,
    longitude: curr.coord.lon,
    provider: 'openweathermap',
    current,
    forecast,
    farming_precautions: derivePrecautions(current, forecast),
    fetched_at: new Date().toISOString(),
  };
}

async function fetchFromOpenMeteo(location: string): Promise<WeatherResult> {
  // Use the primary location segment before any comma for geocoding reliability
  const cleanName = location.split(',')[0]?.trim() || location.trim();
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanName)}&count=1&language=en&format=json`;
  const geo = await fetchJson<{
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  }>(geoUrl);

  const hit = geo.results?.[0];
  if (!hit) {
    throw new Error(`Could not geocode location "${location}" via Open-Meteo.`);
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&forecast_days=5&timezone=auto`;

  const data = await fetchJson<{
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max?: number[];
      wind_speed_10m_max: number[];
    };
  }>(forecastUrl);

  const current: WeatherResult['current'] = {
    temperature_c: Number(data.current.temperature_2m.toFixed(1)),
    humidity_pct: Math.round(data.current.relative_humidity_2m),
    wind_speed_kmh: Number(data.current.wind_speed_10m.toFixed(1)),
    precipitation_mm: Number(data.current.precipitation.toFixed(1)),
    condition_summary: WMO_WEATHER_LABELS[data.current.weather_code] ?? 'Variable conditions',
  };

  const forecast: DailyForecastItem[] = data.daily.time.map((date, idx) => ({
    date,
    temp_min_c: Number((data.daily.temperature_2m_min[idx] ?? 0).toFixed(1)),
    temp_max_c: Number((data.daily.temperature_2m_max[idx] ?? 0).toFixed(1)),
    precipitation_mm: Number((data.daily.precipitation_sum[idx] ?? 0).toFixed(1)),
    precipitation_prob_pct: data.daily.precipitation_probability_max?.[idx] ?? null,
    wind_speed_max_kmh: Number((data.daily.wind_speed_10m_max[idx] ?? 0).toFixed(1)),
    condition: WMO_WEATHER_LABELS[data.daily.weather_code[idx] ?? -1] ?? 'Variable conditions',
  }));

  const parts = [hit.name, hit.admin1, hit.country].filter(Boolean);

  return {
    location_name: parts.join(', '),
    latitude: hit.latitude,
    longitude: hit.longitude,
    provider: 'open-meteo',
    current,
    forecast,
    farming_precautions: derivePrecautions(current, forecast),
    fetched_at: new Date().toISOString(),
  };
}

export async function fetchLiveWeather(location: string): Promise<WeatherResult> {
  if (env.OPENWEATHER_API_KEY) {
    try {
      return await fetchFromOpenWeatherMap(location);
    } catch (err) {
      console.warn(
        '[WeatherAPI] OpenWeatherMap failed, attempting Open-Meteo:',
        err instanceof Error ? err.message : err
      );
    }
  }
  return fetchFromOpenMeteo(location);
}
