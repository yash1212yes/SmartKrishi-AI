import { useState } from 'react';
import { Plus, Trash2, Users, MapPin, Droplets } from 'lucide-react';
import { api } from '../lib/api';
import type { Farmer, SystemHealth } from '../types';
import { StatusBanner } from '../components/StatusBanner';

interface FarmersPageProps {
  health: SystemHealth | null;
  farmers: Farmer[];
  onRefresh: () => void;
  onSelectActive: (farmer: Farmer) => void;
  activeFarmerId: string | null;
}

export function FarmersPage({
  health,
  farmers,
  onRefresh,
  onSelectActive,
  activeFarmerId,
}: FarmersPageProps) {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    state: 'Maharashtra',
    district: '',
    village: '',
    farm_size_acres: '5',
    irrigation_type: 'Drip',
    preferred_language: 'English',
    primary_crops: 'Sugarcane, Soybean',
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createFarmer({
        full_name: form.full_name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        state: form.state,
        district: form.district,
        village: form.village || undefined,
        farm_size_acres: Number(form.farm_size_acres),
        irrigation_type: form.irrigation_type,
        preferred_language: form.preferred_language,
        primary_crops: form.primary_crops
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setShowForm(false);
      setForm({ ...form, full_name: '', phone: '', email: '', district: '', village: '' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register farmer.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete farmer profile "${name}" and linked records?`)) return;
    try {
      await api.deleteFarmer(id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Farmer Management</h1>
          <p className="text-sm text-slate-500">
            Manage farmer profiles stored in PostgreSQL and pick the active context for AI chat.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          disabled={!health?.database.connected}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Register Farmer
        </button>
      </div>

      {!health?.database.connected && (
        <StatusBanner
          title="PostgreSQL not connected"
          message="Configure DATABASE_URL in .env and run npm run db:setup to manage farmer records."
        />
      )}
      {error && <StatusBanner tone="error" title="Operation failed" message={error} />}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-emerald-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 shadow-xs"
        >
          <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="State *" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="District *" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required type="number" step="0.1" min="0.1" placeholder="Farm Size (acres) *" value={form.farm_size_acres} onChange={(e) => setForm({ ...form, farm_size_acres: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Irrigation Type" value={form.irrigation_type} onChange={(e) => setForm({ ...form, irrigation_type: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Primary Crops (comma-separated)" value={form.primary_crops} onChange={(e) => setForm({ ...form, primary_crops: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <div className="sm:col-span-2 lg:col-span-3 flex gap-2">
            <button disabled={saving} type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Farmer'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {farmers.map((f) => {
          const isActive = f.id === activeFarmerId;
          return (
            <div
              key={f.id}
              className={`rounded-2xl bg-white border p-5 shadow-xs transition-all ${
                isActive ? 'border-emerald-500 ring-2 ring-emerald-500/15' : 'border-emerald-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {f.farmer_code}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900">{f.full_name}</h3>
                </div>
                <button
                  onClick={() => handleDelete(f.id, f.full_name)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Delete farmer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {[f.village, f.district, f.state].filter(Boolean).join(', ')}
                </p>
                <p className="flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-sky-600" />
                  {f.farm_size_acres} acres · {f.irrigation_type}
                </p>
              </div>
              {f.primary_crops.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {f.primary_crops.map((crop) => (
                    <span
                      key={crop}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {crop}
                    </span>
                  ))}
                </div>
              )}
              <button
                onClick={() => onSelectActive(f)}
                className={`mt-4 w-full rounded-xl py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {isActive ? 'Active in AI Assistant' : 'Use as Active Farmer'}
              </button>
            </div>
          );
        })}
      </div>

      {health?.database.connected && farmers.length === 0 && (
        <div className="rounded-2xl bg-white border border-dashed border-emerald-200 p-10 text-center text-slate-500">
          <Users className="h-8 w-8 mx-auto text-emerald-400 mb-2" />
          <p className="text-sm font-medium">No farmers registered yet.</p>
          <p className="text-xs mt-1">Run npm run db:seed or click Register Farmer above.</p>
        </div>
      )}
    </div>
  );
}
