import { useCallback, useEffect, useState } from 'react';
import { Menu, Sprout } from 'lucide-react';
import { api } from './lib/api';
import type { Farmer, PageId, SystemHealth } from './types';
import { Sidebar } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { ChatPage } from './pages/ChatPage';
import { FarmersPage } from './pages/FarmersPage';
import { CropAdvisoryPage } from './pages/CropAdvisoryPage';
import { WeatherPage } from './pages/WeatherPage';
import { SoilAnalysisPage } from './pages/SoilAnalysisPage';
import { MarketPricesPage } from './pages/MarketPricesPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [activeFarmerId, setActiveFarmerId] = useState<string | null>(null);

  const loadHealthAndFarmers = useCallback(async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
      if (h.database.connected) {
        const res = await api.listFarmers();
        setFarmers(res.farmers);
        setActiveFarmerId((prev) =>
          prev && res.farmers.some((f) => f.id === prev)
            ? prev
            : res.farmers[0]?.id ?? null
        );
      } else {
        setFarmers([]);
      }
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    loadHealthAndFarmers();
  }, [loadHealthAndFarmers]);

  const activeFarmer = farmers.find((f) => f.id === activeFarmerId) ?? null;

  return (
    <div className="flex min-h-screen bg-[#f6faf7]">
      <Sidebar
        activePage={activePage}
        onSelect={setActivePage}
        health={health}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-emerald-100 bg-white/90 backdrop-blur-md px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-emerald-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Sprout className="h-5 w-5 text-emerald-600" />
              <span className="font-bold text-sm text-emerald-950">SmartKrishi AI</span>
            </div>
            <span className="hidden lg:inline-block text-xs font-medium text-slate-500">
              Intelligent Multi-Agent Agriculture Assistant
            </span>
          </div>

          <div className="flex items-center gap-3">
            {farmers.length > 0 && (
              <select
                value={activeFarmerId ?? ''}
                onChange={(e) => setActiveFarmerId(e.target.value || null)}
                className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-1.5 text-xs font-semibold text-emerald-950 outline-none max-w-[210px]"
                title="Active farmer context for AI Assistant"
              >
                <option value="">All Farmers (No Context)</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name} · {f.district}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              health={health}
              farmers={farmers}
              activeFarmer={activeFarmer}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'chat' && (
            <ChatPage health={health} activeFarmer={activeFarmer} />
          )}
          {activePage === 'farmers' && (
            <FarmersPage
              health={health}
              farmers={farmers}
              onRefresh={loadHealthAndFarmers}
              activeFarmerId={activeFarmerId}
              onSelectActive={(f) => setActiveFarmerId(f.id)}
            />
          )}
          {activePage === 'crops' && <CropAdvisoryPage health={health} />}
          {activePage === 'weather' && <WeatherPage activeFarmer={activeFarmer} />}
          {activePage === 'soil' && (
            <SoilAnalysisPage
              health={health}
              farmers={farmers}
              activeFarmer={activeFarmer}
            />
          )}
          {activePage === 'market' && <MarketPricesPage />}
          {activePage === 'recommendations' && (
            <RecommendationsPage health={health} activeFarmer={activeFarmer} />
          )}
          {activePage === 'settings' && (
            <SettingsPage onHealthChange={loadHealthAndFarmers} />
          )}
        </main>
      </div>
    </div>
  );
}
