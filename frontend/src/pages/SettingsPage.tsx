import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { SettingsStatus } from '../types';

export function SettingsPage({ onHealthChange }: { onHealthChange: () => void }) {
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  async function load() {
    const res = await api.getSettingsStatus();
    setStatus(res);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function handleReconnectMcp() {
    setReconnecting(true);
    try {
      await api.reconnectMcp();
      await load();
      onHealthChange();
    } finally {
      setReconnecting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings & Integration Status</h1>
        <p className="text-sm text-slate-500">
          API keys are stored exclusively on the backend in <code className="font-mono">.env</code> and never exposed to the browser.
        </p>
      </div>

      {status && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'OpenAI API',
                ok: status.config.openAiConfigured,
                detail: status.config.openAiConfigured
                  ? `Model: ${status.config.openAiModel}`
                  : 'Set OPENAI_API_KEY in .env',
              },
              {
                title: 'PostgreSQL Database',
                ok: status.database.connected,
                detail: status.database.message,
              },
              {
                title: 'Weather Provider',
                ok: true,
                detail: status.config.openWeatherConfigured
                  ? 'OpenWeatherMap (API key set)'
                  : 'Open-Meteo (free live API active)',
              },
              {
                title: 'Market Price Source',
                ok: status.config.dataGovConfigured || status.database.connected,
                detail: status.config.marketProvider,
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl bg-white border border-emerald-100 p-5 flex items-start gap-3 shadow-xs"
              >
                {card.ok ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{card.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Setup Checklist */}
          {status.setupInstructions.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-2">
              <h2 className="text-sm font-bold text-amber-950">Recommended Setup Steps</h2>
              <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900">
                {status.setupInstructions.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Live MCP Tool Registry */}
          <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-emerald-600" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    MCP Server & Discovered Tools
                  </h2>
                  <p className="text-xs text-slate-500">
                    {status.mcp.serverName} · Transport: {status.mcp.transport} ·{' '}
                    {status.mcp.connected ? 'Connected' : 'Disconnected'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleReconnectMcp}
                disabled={reconnecting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${reconnecting ? 'animate-spin' : ''}`} />
                Reconnect MCP
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {status.mcp.tools.map((tool) => (
                <div
                  key={tool.name}
                  className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5"
                >
                  <code className="font-mono text-xs font-bold text-emerald-800">
                    {tool.name}
                  </code>
                  <p className="text-xs text-slate-600 mt-1">{tool.description}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
