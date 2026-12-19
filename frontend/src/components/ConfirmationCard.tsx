import { Check, ShieldAlert, X } from 'lucide-react';
import type { PendingConfirmationAction } from '../types';

interface ConfirmationCardProps {
  action: PendingConfirmationAction;
  state: 'pending' | 'confirmed' | 'cancelled';
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationCard({
  action,
  state,
  busy,
  onConfirm,
  onCancel,
}: ConfirmationCardProps) {
  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 p-3.5">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-amber-950">
            Confirmation Required: {action.title}
          </p>
          <p className="text-xs text-amber-800/90 mt-0.5">
            Tool <code className="font-mono font-semibold">{action.toolName}</code> requested by {action.requestedByAgent}. Review the parameters before writing to PostgreSQL:
          </p>
          <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-white/90 border border-amber-200/80 p-2 text-[11px] text-slate-700 font-mono">
            {JSON.stringify(action.arguments, null, 2)}
          </pre>

          {state === 'pending' ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                disabled={busy}
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {busy ? 'Executing…' : 'Confirm & Execute'}
              </button>
              <button
                disabled={busy}
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          ) : (
            <p
              className={`mt-2 text-xs font-semibold ${
                state === 'confirmed' ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {state === 'confirmed'
                ? 'Confirmed and executed via MCP.'
                : 'Cancelled — no database changes were made.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
