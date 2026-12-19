import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import type { MarketPayload } from '../types';
import { StatusBanner } from '../components/StatusBanner';

export function MarketPricesPage() {
  const [cropName, setCropName] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [data, setData] = useState<MarketPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadPrices() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMarketPrices({
        cropName: cropName || undefined,
        state: stateFilter || undefined,
      });
      setData(res);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Unable to load market prices.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrices();
  }, []);

  const chartData = (data?.prices ?? [])
    .slice(0, 10)
    .map((p) => ({
      label: `${p.crop_name} (${p.price_date.slice(5, 10)})`,
      modal: p.modal_price_inr,
      min: p.min_price_inr,
      max: p.max_price_inr,
    }))
    .reverse();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Market Intelligence</h1>
        <p className="text-sm text-slate-500">
          Crop mandi prices retrieved through the MCP <code className="font-mono text-emerald-700">get_market_prices</code> tool (Agmarknet API when configured, or PostgreSQL records).
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadPrices();
        }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder="Crop (e.g., Sugarcane, Wheat)"
            className="w-full rounded-xl bg-white border border-emerald-200 pl-9 pr-3 py-2.5 text-sm"
          />
        </div>
        <input
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          placeholder="State (e.g., Maharashtra)"
          className="rounded-xl bg-white border border-emerald-200 px-3 py-2.5 text-sm"
        />
        <button
          disabled={loading}
          type="submit"
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Loading…' : 'Search Prices'}
        </button>
      </form>

      {error && (
        <StatusBanner
          title="Market prices unavailable"
          message={error}
        />
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-medium text-emerald-800">
              Source: {data.source}
            </span>
            {data.trend && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 font-semibold text-slate-800">
                {data.trend.direction === 'downward' ? (
                  <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Trend: {data.trend.change_pct >= 0 ? '+' : ''}
                {data.trend.change_pct}% ({data.trend.from_date.slice(0, 10)} → {data.trend.to_date.slice(0, 10)})
              </span>
            )}
          </div>

          {chartData.length > 0 && (
            <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">
                Modal Price Comparison (INR)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2f0e6" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="modal" fill="#24843e" radius={[6, 6, 0, 0]} name="Modal Price (INR)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white border border-emerald-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-emerald-50/70 text-xs uppercase text-emerald-900">
                  <tr>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3">Market</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3 text-right">Min</th>
                    <th className="px-4 py-3 text-right">Modal</th>
                    <th className="px-4 py-3 text-right">Max</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.prices.map((p, i) => (
                    <tr key={p.id ?? i} className="hover:bg-emerald-50/30">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {p.crop_name}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {p.variety}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.market_name}</td>
                      <td className="px-4 py-3 text-slate-600">{p.district}, {p.state}</td>
                      <td className="px-4 py-3 text-right text-slate-600">₹{p.min_price_inr.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-800">₹{p.modal_price_inr.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right text-slate-600">₹{p.max_price_inr.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{p.unit}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{p.price_date.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
