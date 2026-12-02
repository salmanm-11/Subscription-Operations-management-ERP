import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  accent?: 'neutral' | 'blue' | 'green' | 'amber' | 'red';
  trendPct?: number | null;
  trendLabel?: string;
  progress?: {
    current: number;
    expected: number;
  };
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'neutral',
  trendPct,
  trendLabel,
  progress,
  onClick,
}) => {
  const iconClass =
    accent === 'red'
      ? 'text-rose-400 bg-rose-500/10 border-rose-500/20'
      : accent === 'green'
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      : accent === 'amber'
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      : accent === 'blue'
      ? 'text-blue-400 bg-blue-500/10 border-blue-500/20'
      : 'text-zinc-300 bg-zinc-800 border-zinc-700';

  const progressPct =
    progress && progress.expected > 0
      ? Math.min(100, Math.round((progress.current / progress.expected) * 100))
      : null;

  return (
    <div
      onClick={onClick}
      className={`bg-[#18181b] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between transition-colors ${
        onClick ? 'cursor-pointer hover:border-zinc-700' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-zinc-400">{title}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconClass}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
          {value}
        </div>

        {subtitle && (
          <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{subtitle}</p>
        )}

        {progress && progress.expected > 0 && progressPct !== null && (
          <div className="mt-3 space-y-1">
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {trendPct !== undefined && trendPct !== null && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <span
              className={`px-2 py-0.5 rounded-md font-medium ${
                trendPct >= 0
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}
            >
              {trendPct >= 0 ? `+${trendPct}%` : `${trendPct}%`}
            </span>
            {trendLabel && <span className="text-zinc-500">{trendLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
};
