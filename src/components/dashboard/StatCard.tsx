import React, { useId } from 'react';
import { LucideIcon, TrendingUp, TrendingDown, MoreVertical } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  badgeText?: string;
  badgeColor?: 'blue' | 'green' | 'red' | 'yellow';
  icon?: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  trendText?: string;
  isPositive?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  badgeText,
  badgeColor = 'green',
  icon: Icon,
  trendText,
  isPositive = true,
}) => {
  const gradId = useId().replace(/:/g, '');
  const isNegative = badgeColor === 'red' || !isPositive;
  const displayTrend = trendText || (isNegative ? 'Attention Needed' : '+5 vs last month');

  // Split value at decimal point for Quantix two-tone display (e.g. "AED 1,250" + ".00")
  const rawStr = String(value);
  const dotIdx = rawStr.lastIndexOf('.');
  const hasDecimal = dotIdx !== -1 && rawStr.length - dotIdx <= 4;
  const mainPart = hasDecimal ? rawStr.slice(0, dotIdx) : rawStr;
  const decimalPart = hasDecimal ? rawStr.slice(dotIdx) : '';

  // Distinct smooth SVG wave paths per badgeColor so all 4 cards feel dynamic
  const sparkPath =
    badgeColor === 'red'
      ? 'M0,38 C18,34 26,42 42,26 C58,10 72,30 90,22 C108,14 126,34 148,24 C168,15 186,28 210,19'
      : badgeColor === 'blue'
      ? 'M0,40 C22,36 38,24 58,28 C78,32 94,16 116,20 C138,24 156,10 178,16 C192,20 202,12 210,10'
      : 'M0,42 C20,38 34,30 52,33 C70,36 86,20 106,24 C126,28 142,10 162,14 C180,18 194,28 210,12';

  const sparkArea = `${sparkPath} L210,50 L0,50 Z`;
  const strokeColor = isNegative ? '#f87171' : '#818cf8';
  const fillStart = isNegative ? 'rgba(248,113,113,0.22)' : 'rgba(129,140,248,0.24)';
  const nodeCx = badgeColor === 'red' ? 90 : badgeColor === 'blue' ? 156 : 142;
  const nodeCy = badgeColor === 'red' ? 22 : badgeColor === 'blue' ? 14 : 15;

  const iconTintClass =
    badgeColor === 'red'
      ? 'bg-rose-500/15 border-rose-400/25 text-rose-300'
      : badgeColor === 'blue'
      ? 'bg-indigo-500/15 border-indigo-400/25 text-indigo-300'
      : badgeColor === 'yellow'
      ? 'bg-indigo-500/15 border-amber-400/25 text-indigo-200'
      : 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300';

  return (
    <div className="bg-[#0e1017] bg-[radial-gradient(ellipse_90%_65%_at_50%_100%,rgba(108,120,224,0.12)_0%,transparent_72%)] border border-white/[0.08] rounded-2xl p-5 relative overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-white/[0.16] transition-all group font-sans flex flex-col justify-between">
      {/* Top Row: Icon + Title + Action Dots */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconTintClass}`}>
            {Icon ? <Icon className="w-4 h-4 stroke-[1.9]" /> : <TrendingUp className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            {badgeText && (
              <span className="block font-mono text-[10px] font-medium text-[#798298] uppercase tracking-wider leading-none mb-1">
                {badgeText}
              </span>
            )}
            <p className="text-[13px] font-medium text-white truncate leading-tight">
              {title}
            </p>
          </div>
        </div>

        <div className="w-7 h-7 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-center justify-center text-[#778096] group-hover:text-white/80 transition-colors shrink-0">
          <MoreVertical className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Middle Value + Trend Pill */}
      <div className="mt-5">
        <span className="text-[11px] font-normal text-[#788095] block mb-1">
          Current Metric
        </span>
        <div className="flex items-baseline tracking-tight tabular-nums">
          <h3 className="text-[26px] sm:text-[28px] font-normal text-white leading-none font-sans">
            {mainPart}
            {decimalPart && <span className="text-[#6d758a]">{decimalPart}</span>}
          </h3>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border ${
              isNegative
                ? 'bg-rose-500/15 border-rose-500/25 text-rose-400'
                : 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
            }`}
          >
            {isNegative ? (
              <TrendingDown className="w-3 h-3" />
            ) : (
              <TrendingUp className="w-3 h-3" />
            )}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
              isNegative
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/20'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20'
            }`}
          >
            {displayTrend}
          </span>
        </div>
      </div>

      {/* Bottom Quantix SVG Sparkline Wave */}
      <div className="mt-4 -mx-2 -mb-2 relative h-12 select-none pointer-events-none">
        <svg viewBox="0 0 210 50" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={`spark-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={fillStart} />
              <stop offset="100%" stopColor="rgba(14,16,23,0)" />
            </linearGradient>
          </defs>
          <path d={sparkArea} fill={`url(#spark-${gradId})`} />
          <path
            d={sparkPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            className="opacity-75 group-hover:opacity-100 transition-opacity"
          />
          <circle
            cx={nodeCx}
            cy={nodeCy}
            r="3"
            fill="#ffffff"
            stroke={strokeColor}
            strokeWidth="2"
            className="opacity-90"
          />
        </svg>
      </div>
    </div>
  );
};
