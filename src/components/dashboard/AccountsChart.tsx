import React, { useState, useMemo } from 'react';
import { Payment } from '../../types';
import { formatAED } from '../../utils/currency';
import { computeMessDashboardSummary, MessDashboardSummary, RevenueBucket } from '../../utils/messDashboardMetrics';

interface AccountsChartProps {
  payments?: Payment[];
  summary?: MessDashboardSummary;
}

function getNiceMaxScale(maxValue: number): number {
  if (maxValue <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  let nice = 1;
  if (normalized <= 1) nice = 1;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

function formatAxisTick(value: number): string {
  if (value === 0) return '0';
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.round(value));
}

export const AccountsChart: React.FC<AccountsChartProps> = ({
  payments = [],
  summary: providedSummary,
}) => {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (providedSummary) return providedSummary;
    return computeMessDashboardSummary([], [], payments);
  }, [providedSummary, payments]);

  const series: RevenueBucket[] =
    period === 'week' ? summary.revenue.weeklySeries : summary.revenue.monthlySeries;

  const periodTotal =
    period === 'week' ? summary.revenue.thisWeekTotal : summary.revenue.thisMonthTotal;

  const changePct =
    period === 'week' ? summary.revenue.weeklyChangePct : summary.revenue.monthlyChangePct;

  const comparisonLabel = period === 'week' ? 'vs previous 7 days' : 'vs last month';

  const maxRaw = Math.max(0, ...series.map((b) => b.amount));
  const yMax = getNiceMaxScale(maxRaw);
  const yTicks = [yMax, yMax * 0.75, yMax * 0.5, yMax * 0.25, 0];

  const activeKey = hoveredKey || selectedKey;
  const activeBucket = activeKey ? series.find((b) => b.key === activeKey) || null : null;

  return (
    <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between h-full font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Revenue collected</h3>
          <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
            <span className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
              {formatAED(periodTotal)}
            </span>
            {changePct !== null && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                  changePct >= 0
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}
              >
                {changePct >= 0 ? `+${changePct}%` : `${changePct}%`} {comparisonLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            {activeBucket
              ? `${activeBucket.fullLabel}: ${formatAED(activeBucket.amount)} (${activeBucket.paymentCount} payment${activeBucket.paymentCount === 1 ? '' : 's'})`
              : period === 'week'
              ? 'Real payments recorded over the last 7 days'
              : 'Real payments recorded in the current month'}
          </p>
        </div>

        {/* Period Switcher */}
        <div className="inline-flex items-center gap-1 bg-[#111113] p-1 rounded-lg border border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPeriod('week');
              setSelectedKey(null);
              setHoveredKey(null);
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              period === 'week'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => {
              setPeriod('month');
              setSelectedKey(null);
              setHoveredKey(null);
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              period === 'month'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            This month
          </button>
        </div>
      </div>

      {/* Chart Area or Empty State */}
      {periodTotal === 0 ? (
        <div className="mt-6 h-52 rounded-lg border border-dashed border-zinc-800 bg-[#141417] flex flex-col items-center justify-center text-center px-4">
          <p className="text-sm font-medium text-zinc-300">
            No payments recorded {period === 'week' ? 'in the last 7 days' : 'this month'}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Payments recorded against customer accounts will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="mt-6 pt-2">
          <div className="flex gap-3">
            {/* Y-axis AED scale */}
            <div className="flex flex-col justify-between items-end h-48 pb-6 text-[10px] font-mono text-zinc-500 shrink-0 select-none">
              <span className="text-zinc-400 font-medium">AED</span>
              {yTicks.map((tick, idx) => (
                <span key={idx}>{formatAxisTick(tick)}</span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="relative h-44 border-b border-l border-zinc-800">
                {/* Horizontal gridlines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  {[0, 1, 2, 3, 4].map((lineIdx) => (
                    <div
                      key={lineIdx}
                      className={`w-full border-t ${lineIdx === 4 ? 'border-transparent' : 'border-zinc-800/70'}`}
                    />
                  ))}
                </div>

                {/* Bars */}
                <div className="relative z-10 h-full flex items-end justify-between gap-2 sm:gap-3 px-2 sm:px-4">
                  {series.map((bucket) => {
                    const heightPct = yMax > 0 ? Math.max(bucket.amount > 0 ? 4 : 0, (bucket.amount / yMax) * 100) : 0;
                    const isFocused = activeKey === bucket.key;

                    return (
                      <div
                        key={bucket.key}
                        onMouseEnter={() => setHoveredKey(bucket.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onClick={() => setSelectedKey((prev) => (prev === bucket.key ? null : bucket.key))}
                        className="flex-1 h-full flex flex-col items-center justify-end cursor-pointer group relative"
                      >
                        {/* Real value tooltip on hover or selection */}
                        {isFocused && (
                          <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-30 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-700 text-zinc-100 text-[11px] font-mono whitespace-nowrap pointer-events-none">
                            {formatAED(bucket.amount)}
                          </div>
                        )}

                        <div
                          className={`w-full max-w-[38px] rounded-t-md transition-colors duration-150 ${
                            isFocused
                              ? 'bg-blue-500'
                              : bucket.amount > 0
                              ? 'bg-zinc-600 group-hover:bg-blue-500/80'
                              : 'bg-zinc-800/60'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-axis labels */}
              <div className="flex items-center justify-between gap-2 sm:gap-3 px-2 sm:px-4 pt-2">
                {series.map((bucket) => {
                  const isFocused = activeKey === bucket.key;
                  return (
                    <div
                      key={bucket.key}
                      className={`flex-1 text-center text-[11px] truncate ${
                        isFocused ? 'text-zinc-100 font-medium' : 'text-zinc-500'
                      }`}
                    >
                      {bucket.label}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
