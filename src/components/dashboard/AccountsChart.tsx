import React, { useState } from 'react';
import { Clock, ChevronDown, TrendingUp } from 'lucide-react';

interface AccountsChartProps {
  totalCustomers: number;
  runningAccounts: number;
  overdueAccounts: number;
}

export const AccountsChart: React.FC<AccountsChartProps> = ({
  totalCustomers,
  runningAccounts,
  overdueAccounts,
}) => {
  const [activeDay, setActiveDay] = useState<string>('Thu');

  const days = [
    { label: 'Mon', value: 4200, height: 45 },
    { label: 'Tue', value: 7100, height: 72 },
    { label: 'Wed', value: 5800, height: 58 },
    { label: 'Thu', value: 9340, height: 92, isPeak: true },
    { label: 'Fri', value: 6400, height: 64 },
    { label: 'Sat', value: 4900, height: 48 },
    { label: 'Sun', value: 3600, height: 38 },
  ];

  const selectedDayObj = days.find((d) => d.label === activeDay) || days[3];
  const currentRevenue = 10985.56;

  return (
    <div className="bg-[#0e1017] bg-[radial-gradient(ellipse_90%_60%_at_50%_0%,rgba(108,120,224,0.09)_0%,transparent_70%)] border border-white/[0.08] rounded-2xl p-6 shadow-[0_18px_40px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(255,255,255,0.05)] flex flex-col justify-between h-full font-sans">
      
      {/* Quantix Top Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#7a8298] font-normal mb-1">
            <Clock className="w-3.5 h-3.5 text-[#7a8298]" />
            <span>Live Updates</span>
          </div>
          <h3 className="text-xl font-medium tracking-tight text-white">
            Revenue <span className="text-[#7c8499]">Overview</span>
          </h3>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-normal text-white tracking-tight tabular-nums">
              AED {Math.floor(currentRevenue).toLocaleString('en-US')}
              <span className="text-[#6d758a]">.56</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 inline-flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +4.2%
            </span>
          </div>
        </div>

        <button
          type="button"
          className="px-3 py-1.5 rounded-xl bg-[#1c2033] text-indigo-200 border border-indigo-400/25 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#232840] transition-colors cursor-pointer shrink-0"
        >
          <span>Weekly</span>
          <ChevronDown className="w-3.5 h-3.5 text-indigo-300" />
        </button>
      </div>

      {/* Main Interactive Bar Chart with Quantix Frosted Indigo-Slate Glow */}
      <div className="mt-8 pt-6 relative border-t border-white/[0.06]">
        {/* Horizontal Dashed Guide Line */}
        <div className="absolute top-11 left-0 right-0 border-b border-dashed border-white/[0.08] z-0 pointer-events-none" />

        {/* Floating Tooltip Pill */}
        <div className="absolute top-3 right-3 z-20 pointer-events-none">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#12141e] border border-white/[0.12] text-white text-[11px] font-medium shadow-xl font-mono">
            <span className="w-2 h-2 rounded-full bg-indigo-400 ring-4 ring-indigo-500/20 shadow-[0_0_8px_#818cf8]" />
            <span>{selectedDayObj.label}: AED {selectedDayObj.value.toLocaleString('en-US')}</span>
          </div>
        </div>

        {/* Bars Container */}
        <div className="h-44 sm:h-48 flex items-end justify-between gap-2 sm:gap-4 px-2 relative z-10">
          {days.map((d) => {
            const isSelected = activeDay === d.label;

            return (
              <div 
                key={d.label}
                onClick={() => setActiveDay(d.label)}
                className="flex-1 flex flex-col items-center h-full justify-end cursor-pointer group"
              >
                {/* Bar */}
                <div 
                  className={`w-full max-w-[40px] rounded-t-xl transition-all duration-300 relative ${
                    isSelected
                      ? 'bg-gradient-to-t from-[#3b3f8c] via-[#6366f1] to-[#c7d2fe] shadow-[0_0_26px_rgba(99,102,241,0.45)] border-t border-white/60'
                      : 'bg-gradient-to-t from-[#12141e] to-[#202436] hover:from-[#191c2b] hover:to-[#2b3047] border-t border-white/[0.08]'
                  }`}
                  style={{ height: `${d.height}%` }}
                />

                {/* Day Label */}
                <span className={`text-xs mt-3 font-medium transition-colors ${
                  isSelected ? 'text-white' : 'text-[#6c7488] group-hover:text-slate-300'
                }`}>
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Summary Strip */}
      <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#80889d]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[#a8b0c4] font-medium">Portfolio Health:</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 text-[11px] font-medium">
            {runningAccounts} Active
          </span>
          <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/20 text-[11px] font-medium">
            {overdueAccounts} Overdue
          </span>
          <span className="text-[#6d7588] font-mono text-[11px]">
            ({totalCustomers} Total)
          </span>
        </div>
      </div>
    </div>
  );
};
