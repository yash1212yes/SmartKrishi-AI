import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';

interface StatusBannerProps {
  title: string;
  message: string;
  tone?: 'warning' | 'error' | 'info' | 'success';
  actionLabel?: string;
  onAction?: () => void;
}

const STYLES = {
  warning: 'bg-amber-50 border-amber-200 text-amber-900',
  error: 'bg-rose-50 border-rose-200 text-rose-900',
  info: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
};

export function StatusBanner({
  title,
  message,
  tone = 'warning',
  actionLabel,
  onAction,
}: StatusBannerProps) {
  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'info' ? Wrench : AlertTriangle;

  return (
    <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${STYLES[tone]}`}>
      <Icon className="h-5 w-5 shrink-0" />
      <div className="flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 opacity-90">{message}</p>
      </div>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold shadow-xs border border-current/15 hover:opacity-90 transition-opacity"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
