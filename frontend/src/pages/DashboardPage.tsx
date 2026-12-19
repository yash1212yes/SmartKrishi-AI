import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CloudSun,
  FlaskConical,
  Sprout,
  TrendingUp,
  Users,
  Cpu,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Farmer, PageId, Recommendation, SystemHealth, WeatherPayload } from '../types';
import { StatCard } from '../components/StatCard';
import { StatusBanner } from '../components/StatusBanner';

interface DashboardPageProps {
  health: SystemHealth | null;
  farmers: Farmer[];
  activeFarmer: Farmer | null;
  onNavigate: (page: PageId) => void;
}

const AGENTS = [
  { name: 'Main Orchestrator', role: 'Routes & synthesizes multi-agent plans', color: 'bg-emerald-600' },
  { name: 'Crop Advisory', role: 'Season, soil & crop suitability', color: 'bg-green-600' },
  { name: 'Weather Agent', role: 'Live forecasts & farm precautions', color: 'bg-sky-600' },
  { name: 'Soil Analysis', role: 'pH, NPK & organic carbon checks', color: 'bg-amber-600' },
  { name: 'Market Intelligence', role: 'Mandi prices & trend summaries', color: 'bg-teal-600' },
  { name: 'Farmer Management', role: 'Profiles, records & history writes', color: 'bg-lime-700' },
];

export function DashboardPage({
  health,
  farmers,
  activeFarmer,
  onNavigate,
}: DashboardPageProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  useEffect(() => {
    const location = activeFarmer
      ? `${activeFarmer.district}, ${activeFarmer.state}`
      : 'Kolhapur, Maharashtra';

    api
      .getWeather(location, false)
      .then((data) => {
        setWeather(data);
        setWeatherError(null);
      })
      .catch((err) => {
        setWeather(null);
        setWeatherError(err instanceof Error ? err.message : 'Weather unavailable.');
      });

    if (health?.database.connected) {
      api
        .listRecommendations(activeFarmer ? { farmerId: activeFarmer.id } : undefined)
        .then((res) => setRecommendations(res.recommendations))
        .catch(() => setRecommendations([]));
    }
  }, [activeFarmer, health?.database.connected]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            <Cpu className="h-3.5 w-3.5" />
            Real MCP Stdio Protocol · 6 Specialized Agents
          </span>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight">
            SmartKrishi AI Dashboard
          </h1>
          <p className="mt-2 text-sm sm:text-base text-emerald-50/90 leading-relaxed">
            Coordinate crop advisory, live weather forecasts, soil lab analysis, and mandi market intelligence through one verified multi-agent MCP platform.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm hover:bg-emerald-50 transition-colors"
            >
              <Bot className="h-4 w-4" />
              Ask Multi-Agent Assistant
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800/50 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800/70 transition-colors"
            >
              View MCP & DB Setup
            </button>
          </div>
        </div>
      </div>

      {/* Honest setup banners */}
      {health && !health.database.connected && (
        <StatusBanner
          title="PostgreSQL setup required"
          message="DATABASE_URL is not configured or PostgreSQL is unreachable. Configure it in .env and run npm run db:setup to enable persistent farmers, soil, crops, and recommendations."
          actionLabel="Open Settings"
          onAction={() => onNavigate('settings')}
        />
      )}
      {health && !health.openai.configured && (
        <StatusBanner
          tone="warning"
          title="OpenAI API key not configured"
          message="Add OPENAI_API_KEY in .env to enable live multi-agent AI reasoning. No hardcoded or fake AI responses are used."
          actionLabel="Configure Guide"
          onAction={() => onNavigate('settings')}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="MCP Tools Connected"
          value={health?.mcp.connected ? health.mcp.toolCount : 0}
          sublabel={health?.mcp.connected ? 'Real stdio transport' : 'Reconnect in Settings'}
          icon={Cpu}
          tone={health?.mcp.connected ? 'green' : 'amber'}
        />
        <StatCard
          label="Registered Farmers"
          value={health?.database.connected ? farmers.length : '—'}
          sublabel={health?.database.connected ? 'From PostgreSQL' : 'Connect PostgreSQL'}
          icon={Users}
          tone="green"
        />
        <StatCard
          label="Local Weather"
          value={weather ? `${weather.weather.current.temperature_c}°C` : '—'}
          sublabel={
            weather
              ? `${weather.weather.current.condition_summary} · ${weather.weather.provider}`
              : weatherError ?? 'Loading live forecast…'
          }
          icon={CloudSun}
          tone="sky"
        />
        <StatCard
          label="Saved Recommendations"
          value={health?.database.connected ? recommendations.length : '—'}
          sublabel={activeFarmer ? `For ${activeFarmer.full_name}` : 'All farmers'}
          icon={Sprout}
          tone="amber"
        />
      </div>

      {/* Multi-agent architecture overview + quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Multi-Agent Architecture
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Main Orchestrator coordinates specialized agents that call real MCP tools.
              </p>
            </div>
            <button
              onClick={() => onNavigate('settings')}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Inspect MCP Tools
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {AGENTS.map((agent) => (
              <div
                key={agent.name}
                className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5"
              >
                <span className={`h-2.5 w-2.5 rounded-full mt-1.5 shrink-0 ${agent.color}`} />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{agent.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Quick Modules</h2>
          {[
            { label: 'Live Weather Forecast', sub: 'Open-Meteo / OpenWeatherMap via MCP', icon: CloudSun, page: 'weather' as PageId },
            { label: 'Soil Parameter Lab', sub: 'Analyze pH, NPK, OC & moisture', icon: FlaskConical, page: 'soil' as PageId },
            { label: 'Mandi Market Trends', sub: 'Compare crop prices & deltas', icon: TrendingUp, page: 'market' as PageId },
            { label: 'Crop Advisory Catalog', sub: 'Season & soil suitability lookup', icon: Sprout, page: 'crops' as PageId },
          ].map((item) => (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className="w-full flex items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:border-emerald-200 hover:bg-emerald-50/50 transition-colors"
            >
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                <item.icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{item.label}</p>
                <p className="text-xs text-slate-500 truncate">{item.sub}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
