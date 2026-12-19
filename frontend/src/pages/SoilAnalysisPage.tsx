import { useEffect, useState } from 'react';
import { FlaskConical, Plus } from 'lucide-react';
import { api } from '../lib/api';
import type { Farmer, SoilRecord, SystemHealth } from '../types';
import { StatusBanner } from '../components/StatusBanner';

interface SoilAnalysisPageProps {
  health: SystemHealth | null;
  farmers: Farmer[];
  activeFarmer: Farmer | null;
}

export function SoilAnalysisPage({ health, farmers, activeFarmer }: SoilAnalysisPageProps) {
  const [records, setRecords] = useState<SoilRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    farmer_id: activeFarmer?.id ?? farmers[0]?.id ?? '',
    plot_name: 'Main Plot',
    soil_type: 'Black Clay',
    ph_level: '6.8',
    nitrogen_kg_ha: '260',
    phosphorus_kg_ha: '22',
    potassium_kg_ha: '240',
    organic_carbon_pct: '0.62',
    moisture_pct: '30',
    lab_notes: '',
  });

  function loadSoil() {
    if (!health?.database.connected) return;
    api
      .listSoil(activeFarmer?.id)
      .then((res) => {
        setRecords(res.soilRecords);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load soil records.'));
  }

  useEffect(() => {
    loadSoil();
  }, [health?.database.connected, activeFarmer?.id]);

  useEffect(() => {
    if (!form.farmer_id && (activeFarmer?.id || farmers[0]?.id)) {
      setForm((prev) => ({ ...prev, farmer_id: activeFarmer?.id ?? farmers[0]?.id ?? '' }));
    }
  }, [activeFarmer?.id, farmers, form.farmer_id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createSoil({
        farmer_id: form.farmer_id,
        plot_name: form.plot_name,
        soil_type: form.soil_type,
        ph_level: Number(form.ph_level),
        nitrogen_kg_ha: form.nitrogen_kg_ha ? Number(form.nitrogen_kg_ha) : undefined,
        phosphorus_kg_ha: form.phosphorus_kg_ha ? Number(form.phosphorus_kg_ha) : undefined,
        potassium_kg_ha: form.potassium_kg_ha ? Number(form.potassium_kg_ha) : undefined,
        organic_carbon_pct: form.organic_carbon_pct ? Number(form.organic_carbon_pct) : undefined,
        moisture_pct: form.moisture_pct ? Number(form.moisture_pct) : undefined,
        lab_notes: form.lab_notes || undefined,
      });
      setShowForm(false);
      loadSoil();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save soil record.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Soil Analysis</h1>
          <p className="text-sm text-slate-500">
            Track lab soil parameters (pH, N, P, K, organic carbon, moisture) and rule-based soil ratings.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          disabled={!health?.database.connected || farmers.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Soil Sample
        </button>
      </div>

      {!health?.database.connected && (
        <StatusBanner
          title="PostgreSQL not connected"
          message="Connect PostgreSQL and run npm run db:setup to store and analyze soil lab reports."
        />
      )}
      {error && <StatusBanner tone="error" title="Soil record error" message={error} />}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-emerald-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <select
            required
            value={form.farmer_id}
            onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value="">Select Farmer *</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name} ({f.farmer_code})
              </option>
            ))}
          </select>
          <input required placeholder="Plot Name *" value={form.plot_name} onChange={(e) => setForm({ ...form, plot_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="Soil Type *" value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required type="number" step="0.1" min="0" max="14" placeholder="pH Level *" value={form.ph_level} onChange={(e) => setForm({ ...form, ph_level: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="number" step="0.1" min="0" placeholder="Nitrogen (kg/ha)" value={form.nitrogen_kg_ha} onChange={(e) => setForm({ ...form, nitrogen_kg_ha: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="number" step="0.1" min="0" placeholder="Phosphorus (kg/ha)" value={form.phosphorus_kg_ha} onChange={(e) => setForm({ ...form, phosphorus_kg_ha: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="number" step="0.1" min="0" placeholder="Potassium (kg/ha)" value={form.potassium_kg_ha} onChange={(e) => setForm({ ...form, potassium_kg_ha: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="number" step="0.01" min="0" placeholder="Organic Carbon (%)" value={form.organic_carbon_pct} onChange={(e) => setForm({ ...form, organic_carbon_pct: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="number" step="0.1" min="0" max="100" placeholder="Moisture (%)" value={form.moisture_pct} onChange={(e) => setForm({ ...form, moisture_pct: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Lab notes" value={form.lab_notes} onChange={(e) => setForm({ ...form, lab_notes: e.target.value })} className="sm:col-span-2 lg:col-span-3 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <div className="sm:col-span-2 lg:col-span-3 flex gap-2">
            <button disabled={saving} type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Saving…' : 'Save Soil Sample'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {rec.plot_name} — {rec.soil_type}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {rec.farmer_name ? `${rec.farmer_name} · ` : ''}Sampled {rec.sample_date.slice(0, 10)}
                  </p>
                </div>
              </div>
              {rec.analysis && (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                  pH: {rec.analysis.ph_status}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {[
                { label: 'pH Level', val: rec.ph_level, status: rec.analysis?.ph_status },
                { label: 'Nitrogen', val: rec.nitrogen_kg_ha !== null ? `${rec.nitrogen_kg_ha} kg/ha` : '—', status: rec.analysis?.nitrogen_status },
                { label: 'Phosphorus', val: rec.phosphorus_kg_ha !== null ? `${rec.phosphorus_kg_ha} kg/ha` : '—', status: rec.analysis?.phosphorus_status },
                { label: 'Potassium', val: rec.potassium_kg_ha !== null ? `${rec.potassium_kg_ha} kg/ha` : '—', status: rec.analysis?.potassium_status },
                { label: 'Organic C', val: rec.organic_carbon_pct !== null ? `${rec.organic_carbon_pct}%` : '—', status: rec.analysis?.organic_carbon_status },
                { label: 'Moisture', val: rec.moisture_pct !== null ? `${rec.moisture_pct}%` : '—', status: '' },
              ].map((cell) => (
                <div key={cell.label} className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <p className="text-slate-400">{cell.label}</p>
                  <p className="font-bold text-slate-900 mt-0.5">{cell.val}</p>
                  {cell.status && <p className="text-[10px] text-emerald-700 mt-0.5">{cell.status}</p>}
                </div>
              ))}
            </div>

            {rec.analysis && rec.analysis.notes.length > 0 && (
              <div className="space-y-1.5">
                {rec.analysis.notes.map((n, i) => (
                  <p
                    key={i}
                    className="rounded-lg bg-emerald-50/70 border border-emerald-100 px-3 py-2 text-xs text-emerald-950"
                  >
                    {n}
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
