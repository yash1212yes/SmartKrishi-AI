import { useEffect, useState } from 'react';
import { Sprout, Search } from 'lucide-react';
import { api } from '../lib/api';
import type { CropRecord, SystemHealth } from '../types';
import { StatusBanner } from '../components/StatusBanner';

interface CropAdvisoryPageProps {
  health: SystemHealth | null;
}

export function CropAdvisoryPage({ health }: CropAdvisoryPageProps) {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [cropName, setCropName] = useState('');
  const [season, setSeason] = useState('');
  const [soilType, setSoilType] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!health?.database.connected) return;
    api
      .listCrops({
        cropName: cropName || undefined,
        season: season || undefined,
        soilType: soilType || undefined,
      })
      .then((res) => {
        setCrops(res.crops);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load crops.'));
  }, [health?.database.connected, cropName, season, soilType]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Crop Advisory & Records</h1>
        <p className="text-sm text-slate-500">
          Browse crop suitability profiles and farmer planting records backed by PostgreSQL.
        </p>
      </div>

      {!health?.database.connected && (
        <StatusBanner
          title="PostgreSQL not connected"
          message="Connect PostgreSQL and run npm run db:setup to query the crops catalog and planting history."
        />
      )}
      {error && <StatusBanner tone="error" title="Error loading crops" message={error} />}

      <div className="rounded-2xl bg-white border border-emerald-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder="Filter by crop name…"
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Seasons</option>
          <option value="Kharif">Kharif</option>
          <option value="Rabi">Rabi</option>
          <option value="Zaid">Zaid</option>
          <option value="Annual">Annual</option>
        </select>
        <input
          value={soilType}
          onChange={(e) => setSoilType(e.target.value)}
          placeholder="Soil type (e.g., Black Clay)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {crops.map((crop) => (
          <div
            key={crop.id}
            className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {crop.crop_name}
                    {crop.variety ? ` (${crop.variety})` : ''}
                  </h3>
                  <p className="text-xs text-slate-500">{crop.season} Season</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700 border border-emerald-100">
                {crop.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-slate-400">Water</p>
                <p className="font-semibold text-slate-800">{crop.water_requirement ?? '—'}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-slate-400">Ideal pH</p>
                <p className="font-semibold text-slate-800">
                  {crop.ideal_ph_min ?? '—'}–{crop.ideal_ph_max ?? '—'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-slate-400">Duration</p>
                <p className="font-semibold text-slate-800">
                  {crop.duration_days ? `${crop.duration_days}d` : '—'}
                </p>
              </div>
            </div>

            {crop.suitable_soil_types.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {crop.suitable_soil_types.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}

            {crop.advisory_notes && (
              <p className="text-xs text-slate-600 leading-relaxed">{crop.advisory_notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
