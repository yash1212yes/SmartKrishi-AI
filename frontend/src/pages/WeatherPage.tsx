import { useEffect, useState } from 'react';
import { CloudRain, CloudSun, Droplets, Search, ShieldAlert, Thermometer, Wind } from 'lucide-react';
import { api } from '../lib/api';
import type { Farmer, WeatherPayload } from '../types';
import { StatCard } from '../components/StatCard';
import { StatusBanner } from '../components/StatusBanner';

interface WeatherPageProps {
  activeFarmer: Farmer | null;
}

export function WeatherPage({ activeFarmer }: WeatherPageProps) {
  const defaultLoc = activeFarmer
    ? `${activeFarmer.district}, ${activeFarmer.state}`
    : 'Kolhapur, Maharashtra';
  const [location, setLocation] = useState(defaultLoc);
  const [data, setData] = useState<WeatherPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchWeather(loc: string, save = false) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWeather(loc, save);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch weather.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather(defaultLoc);
    setLocation(defaultLoc);
  }, [defaultLoc]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Weather Dashboard</h1>
        <p className="text-sm text-slate-500">
          Real-time forecasts retrieved through the MCP <code className="font-mono text-emerald-700">get_weather_information</code> tool.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchWeather(location, false);
        }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Enter city or district (e.g., Ludhiana, Punjab)"
            className="w-full rounded-xl bg-white border border-emerald-200 pl-9 pr-3 py-2.5 text-sm"
          />
        </div>
        <button
          disabled={loading}
          type="submit"
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Fetching…' : 'Check Forecast'}
        </button>
      </form>

      {error && <StatusBanner tone="error" title="Weather fetch failed" message={error} />}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Location: <strong className="text-slate-800">{data.weather.location_name}</strong> ({data.weather.latitude.toFixed(2)}, {data.weather.longitude.toFixed(2)})
            </span>
            <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-1 font-medium text-sky-800">
              Live Provider: {data.weather.provider}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Temperature"
              value={`${data.weather.current.temperature_c}°C`}
              sublabel={data.weather.current.condition_summary}
              icon={Thermometer}
              tone="amber"
            />
            <StatCard
              label="Humidity"
              value={`${data.weather.current.humidity_pct}%`}
              sublabel="Relative humidity"
              icon={Droplets}
              tone="sky"
            />
            <StatCard
              label="Wind Speed"
              value={`${data.weather.current.wind_speed_kmh} km/h`}
              sublabel="10m surface wind"
              icon={Wind}
              tone="slate"
            />
            <StatCard
              label="Precipitation"
              value={`${data.weather.current.precipitation_mm} mm`}
              sublabel="Current reading"
              icon={CloudRain}
              tone="sky"
            />
          </div>

          {/* 5-Day Forecast */}
          <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <CloudSun className="h-5 w-5 text-emerald-600" />
              5-Day Forecast
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {data.weather.forecast.map((day) => (
                <div
                  key={day.date}
                  className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-bold text-emerald-950">{day.date}</p>
                  <p className="text-xs text-slate-600 capitalize">{day.condition}</p>
                  <p className="text-sm font-bold text-slate-900">
                    {day.temp_max_c}° / <span className="font-normal text-slate-500">{day.temp_min_c}°</span>
                  </p>
                  <p className="text-[11px] text-sky-700">
                    Rain: {day.precipitation_mm} mm
                    {day.precipitation_prob_pct !== null ? ` (${day.precipitation_prob_pct}%)` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">Wind: {day.wind_speed_max_kmh} km/h</p>
                </div>
              ))}
            </div>
          </div>

          {/* Farming Precautions */}
          <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Weather-Based Farming Precautions
            </h2>
            <ul className="space-y-2">
              {data.weather.farming_precautions.map((tip, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-amber-50/70 border border-amber-100 px-3.5 py-2.5 text-sm text-amber-950"
                >
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
