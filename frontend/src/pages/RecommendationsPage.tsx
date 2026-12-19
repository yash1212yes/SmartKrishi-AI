import { useEffect, useState } from 'react';
import { CheckCircle2, History, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Farmer, Recommendation, SystemHealth } from '../types';
import { StatusBanner } from '../components/StatusBanner';

interface RecommendationsPageProps {
  health: SystemHealth | null;
  activeFarmer: Farmer | null;
}

export function RecommendationsPage({ health, activeFarmer }: RecommendationsPageProps) {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [category, setCategory] = useState('');
  const [error, setError] = useState<string | null>(null);

  function load() {
    if (!health?.database.connected) return;
    api
      .listRecommendations({
        farmerId: activeFarmer?.id,
        category: category || undefined,
      })
      .then((res) => {
        setItems(res.recommendations);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load history.'));
  }

  useEffect(() => {
    load();
  }, [health?.database.connected, activeFarmer?.id, category]);

  async function markApplied(id: string) {
    await api.updateRecommendationStatus(id, 'applied');
    load();
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this recommendation?')) return;
    await api.deleteRecommendation(id);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recommendation History</h1>
          <p className="text-sm text-slate-500">
            Saved multi-agent advisories persisted via confirmation-gated MCP writes.
          </p>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl bg-white border border-emerald-200 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="crop">Crop</option>
          <option value="soil">Soil</option>
          <option value="weather">Weather</option>
          <option value="market">Market</option>
          <option value="general">General</option>
        </select>
      </div>

      {!health?.database.connected && (
        <StatusBanner
          title="PostgreSQL not connected"
          message="Connect PostgreSQL and run npm run db:setup to view saved farming recommendations."
        />
      )}
      {error && <StatusBanner tone="error" title="Load error" message={error} />}

      <div className="space-y-3">
        {items.map((rec) => (
          <div
            key={rec.id}
            className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-2.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-800 border border-emerald-200">
                    {rec.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {rec.source_agent}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Confidence: {rec.confidence}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {rec.status !== 'applied' ? (
                  <button
                    onClick={() => markApplied(rec.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Applied
                  </button>
                ) : (
                  <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                    Applied
                  </span>
                )}
                <button
                  onClick={() => remove(rec.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700">{rec.summary}</p>
            {rec.details && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed">
                {rec.details}
              </p>
            )}
            <p className="text-[11px] text-slate-400">
              {rec.farmer_name ? `Farmer: ${rec.farmer_name} · ` : ''}
              Saved {new Date(rec.created_at).toLocaleString()}
            </p>
          </div>
        ))}

        {health?.database.connected && items.length === 0 && (
          <div className="rounded-2xl bg-white border border-dashed border-emerald-200 p-10 text-center text-slate-500">
            <History className="h-8 w-8 mx-auto text-emerald-400 mb-2" />
            <p className="text-sm font-medium">No recommendations saved yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
