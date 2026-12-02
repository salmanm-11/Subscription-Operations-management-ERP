import React, { useMemo } from 'react';
import { Users, Utensils, CalendarX } from 'lucide-react';
import { Customer, DashboardMetrics, MealAttendance } from '../../types';
import { computeMessDashboardSummary, MessDashboardSummary } from '../../utils/messDashboardMetrics';

interface StatusOverviewCardProps {
  metrics: DashboardMetrics;
  customers: Customer[];
  attendance?: MealAttendance[];
  summary?: MessDashboardSummary;
  onViewAll?: () => void;
  onOpenAttendance?: () => void;
}

export const StatusOverviewCard: React.FC<StatusOverviewCardProps> = ({
  customers,
  attendance = [],
  summary: providedSummary,
  onViewAll,
  onOpenAttendance,
}) => {
  const summary = useMemo(() => {
    if (providedSummary) return providedSummary;
    return computeMessDashboardSummary(customers, [], [], attendance);
  }, [providedSummary, customers, attendance]);

  const { totalCustomers, statusSplit, leavingSoonCount, expectedMealsToday, attendanceToday } = summary;

  return (
    <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between h-full font-sans">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">Customer status split</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Actual status distribution across registered customers
            </p>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111113] border border-zinc-800 text-xs font-medium text-zinc-300 shrink-0">
            <Users className="w-3.5 h-3.5 text-zinc-400" />
            <span>{totalCustomers} Total</span>
          </div>
        </div>

        {/* Empty State or Status Split */}
        {totalCustomers === 0 ? (
          <div className="py-10 rounded-lg border border-dashed border-zinc-800 bg-[#141417] text-center px-4">
            <p className="text-sm font-medium text-zinc-300">No customers registered yet</p>
            <p className="text-xs text-zinc-500 mt-1">
              Add customers or import a sheet to see status counts and daily meal expectations.
            </p>
          </div>
        ) : (
          <>
            {/* Status Tiles (Only actual statuses present) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
              {statusSplit.map((item) => (
                <div
                  key={item.status}
                  className="p-3 rounded-lg bg-[#111113] border border-zinc-800"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`w-2 h-2 rounded-full ${item.dotClass}`} />
                    <span className="text-xs font-medium text-zinc-400 truncate">{item.label}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-semibold text-zinc-100 tabular-nums">{item.count}</span>
                    <span className="text-[11px] font-mono text-zinc-500">{item.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Horizontal Status Split Bar */}
            <div className="space-y-1.5 mb-5">
              <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden flex">
                {statusSplit.map((item) =>
                  item.percentage > 0 ? (
                    <div
                      key={item.status}
                      style={{ width: `${item.percentage}%` }}
                      className={`${item.barClass} h-full transition-all duration-300`}
                      title={`${item.label}: ${item.count} (${item.percentage}%)`}
                    />
                  ) : null
                )}
              </div>
            </div>

            {/* Leaving Soon Notice (Real Data) */}
            {leavingSoonCount > 0 && (
              <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CalendarX className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs text-zinc-200 truncate">
                    <strong className="font-semibold text-amber-300">{leavingSoonCount}</strong> customer{leavingSoonCount === 1 ? '' : 's'} leaving soon
                  </span>
                </div>
                {onViewAll && (
                  <button
                    type="button"
                    onClick={onViewAll}
                    className="text-xs font-medium text-blue-400 hover:text-blue-300 shrink-0 cursor-pointer"
                  >
                    Review
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Row: Today's Attendance vs Expected */}
      <div className="pt-3.5 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-zinc-300 font-medium">
            <Utensils className="w-3.5 h-3.5 text-zinc-400" />
            <span>Today&apos;s meals:</span>
          </div>
          {expectedMealsToday.total === 0 ? (
            <span className="text-zinc-500">No meals scheduled today</span>
          ) : attendanceToday.hasMarkedRecords ? (
            <div className="flex items-center gap-2 text-zinc-400 font-mono">
              <span>BF {attendanceToday.served.breakfast}/{expectedMealsToday.breakfast}</span>
              <span>•</span>
              <span>LN {attendanceToday.served.lunch}/{expectedMealsToday.lunch}</span>
              <span>•</span>
              <span>DN {attendanceToday.served.dinner}/{expectedMealsToday.dinner}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-zinc-400 font-mono">
              <span>Expected BF {expectedMealsToday.breakfast}</span>
              <span>•</span>
              <span>LN {expectedMealsToday.lunch}</span>
              <span>•</span>
              <span>DN {expectedMealsToday.dinner}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {onOpenAttendance && expectedMealsToday.total > 0 && (
            <button
              type="button"
              onClick={onOpenAttendance}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
            >
              Mark attendance
            </button>
          )}
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs text-zinc-400 hover:text-zinc-200 font-medium cursor-pointer"
            >
              View customers &gt;
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
