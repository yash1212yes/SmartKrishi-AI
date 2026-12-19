import { CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type { ToolTraceEntry } from '../types';

interface AgentTracePanelProps {
  agentsUsed?: string[];
  toolTrace?: ToolTraceEntry[];
}

export function AgentTracePanel({ agentsUsed, toolTrace }: AgentTracePanelProps) {
  if ((!agentsUsed || agentsUsed.length === 0) && (!toolTrace || toolTrace.length === 0)) {
    return null;
  }

  return (
    <div className="mt-3 rounded-xl bg-emerald-50/70 border border-emerald-100 p-3 space-y-2">
      {agentsUsed && agentsUsed.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-emerald-900/70 mr-1">
            Agents:
          </span>
          {agentsUsed.map((agent) => (
            <span
              key={agent}
              className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 border border-emerald-200"
            >
              {agent}
            </span>
          ))}
        </div>
      )}

      {toolTrace && toolTrace.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-emerald-900/70 block">
            MCP Tool Calls:
          </span>
          {toolTrace.map((trace, idx) => (
            <div
              key={`${trace.toolName}-${idx}`}
              className="flex items-start gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-emerald-100 text-xs"
            >
              {trace.interceptedForConfirmation ? (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
              ) : trace.isError ? (
                <XCircle className="h-3.5 w-3.5 text-rose-500 mt-0.5 shrink-0" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <code className="font-mono text-[11px] font-semibold text-emerald-800">
                    {trace.toolName}
                  </code>
                  <span className="text-[10px] text-slate-400">
                    via {trace.agent}
                  </span>
                  {trace.durationMs > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 ml-auto">
                      <Clock className="h-2.5 w-2.5" />
                      {trace.durationMs}ms
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 break-words mt-0.5">
                  {trace.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
