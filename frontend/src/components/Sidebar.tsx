import {
  Bot,
  CloudSun,
  FlaskConical,
  History,
  LayoutDashboard,
  Settings,
  Sprout,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { PageId, SystemHealth } from '../types';

interface SidebarProps {
  activePage: PageId;
  onSelect: (page: PageId) => void;
  health: SystemHealth | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'chat', label: 'AI Assistant', icon: Bot },
  { id: 'farmers', label: 'Farmers', icon: Users },
  { id: 'crops', label: 'Crop Advisory', icon: Sprout },
  { id: 'weather', label: 'Weather', icon: CloudSun },
  { id: 'soil', label: 'Soil Analysis', icon: FlaskConical },
  { id: 'market', label: 'Market Prices', icon: TrendingUp },
  { id: 'recommendations', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onSelect,
  health,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-white border-r border-emerald-100">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-emerald-100/80">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-emerald-950">
              SmartKrishi AI
            </p>
            <p className="text-[11px] font-medium text-emerald-700/80">
              Multi-Agent MCP Suite
            </p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              onClick={() => {
                onSelect(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                  : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-emerald-600/80'}`} />
              <span>{label}</span>
              {id === 'chat' && !isActive && (
                <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  MCP
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Live Infrastructure Status Footer */}
      <div className="border-t border-emerald-100 p-4 space-y-2 bg-emerald-50/40">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-900/60">
          System Status
        </p>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600">MCP Server</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.mcp.connected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {health?.mcp.connected ? `${health.mcp.toolCount} tools` : 'Offline'}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600">PostgreSQL</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.database.connected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {health?.database.connected ? 'Connected' : 'Setup needed'}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600">OpenAI API</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.openai.configured ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {health?.openai.configured ? 'Ready' : 'Key missing'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <aside className="relative z-10 w-64 h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
