import React, { useState, useMemo } from 'react';
import { Utensils, Building2 } from 'lucide-react';
import { Customer } from '../../types';
import { formatDateDDMMMYYYY } from '../../utils/dateFormatter';

interface RecentCustomersTableProps {
  customers: Customer[];
  allCustomers?: Customer[];
  onViewAll: () => void;
  onSelectCustomer?: (customer: Customer) => void;
}

export const RecentCustomersTable: React.FC<RecentCustomersTableProps> = ({
  customers,
  allCustomers,
  onViewAll,
  onSelectCustomer,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'leaving'>('all');

  const fullList = allCustomers && allCustomers.length > 0 ? allCustomers : customers;

  const sortedNewest = useMemo(() => {
    return [...fullList].sort((a, b) => {
      const dateA = new Date(a.created_at || a.joining_date || a.billing_start_date || 0).getTime();
      const dateB = new Date(b.created_at || b.joining_date || b.billing_start_date || 0).getTime();
      return dateB - dateA;
    });
  }, [fullList]);

  const activeCount = useMemo(
    () => fullList.filter((c) => c.status === 'active').length,
    [fullList]
  );

  const leavingCount = useMemo(
    () => fullList.filter((c) => c.status === 'cancelling_soon').length,
    [fullList]
  );

  const displayedCustomers = useMemo(() => {
    if (filterTab === 'active') {
      return sortedNewest.filter((c) => c.status === 'active').slice(0, 8);
    }
    if (filterTab === 'leaving') {
      return sortedNewest.filter((c) => c.status === 'cancelling_soon').slice(0, 8);
    }
    return sortedNewest.slice(0, 8);
  }, [filterTab, sortedNewest]);

  const formatStatusLabel = (status?: string) => {
    if (status === 'cancelling_soon') return 'Leaving soon';
    if (status === 'left' || status === 'cancelled') return 'Stopped';
    if (!status) return 'Inactive';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-5 flex flex-col h-full font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-sm font-semibold text-zinc-100">Recent customers</h3>

          {fullList.length > 0 && (
            <div className="flex items-center gap-1 bg-[#111113] p-1 rounded-lg border border-zinc-800">
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filterTab === 'all'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All ({fullList.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('active')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filterTab === 'active'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Active ({activeCount})
              </button>
              {leavingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterTab('leaving')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    filterTab === 'leaving'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Leaving soon ({leavingCount})
                </button>
              )}
            </div>
          )}
        </div>

        <button
          onClick={onViewAll}
          className="px-2.5 py-1 rounded-lg bg-[#111113] hover:bg-zinc-800 text-blue-400 hover:text-blue-300 text-xs font-medium border border-zinc-800 transition-colors self-start sm:self-auto cursor-pointer"
        >
          View all &gt;
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        {displayedCustomers.length === 0 ? (
          <div className="py-12 rounded-lg border border-dashed border-zinc-800 bg-[#141417] text-center px-4">
            <p className="text-sm font-medium text-zinc-300">No customers found</p>
            <p className="text-xs text-zinc-500 mt-1">
              {filterTab !== 'all'
                ? 'Try switching to "All" to view other registered customers.'
                : 'Newly registered mess customers will appear here.'}
            </p>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="text-zinc-500 border-b border-zinc-800 text-[11px] uppercase tracking-wider font-medium">
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Building &amp; Apt</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Meals / Notes</th>
                <th className="py-2.5 px-3">Start Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 text-xs sm:text-sm">
              {displayedCustomers.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => onSelectCustomer && onSelectCustomer(c)}
                  className="hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-3 font-medium text-zinc-100 group-hover:text-blue-400 transition-colors">
                    <div>{c.full_name}</div>
                    {c.company_name && (
                      <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-zinc-500 shrink-0" />
                        <span className="truncate max-w-[160px]">{c.company_name}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-zinc-300">
                    <div className="font-medium text-xs sm:text-sm">
                      {c.building_name_cache || c.building?.name || '—'}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Apt {c.apartment_cache || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                        c.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : c.status === 'cancelling_soon'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : c.status === 'left' || c.status === 'cancelled'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {formatStatusLabel(c.status)}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-zinc-300 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate max-w-[180px]">
                        {c.dietary_preferences ||
                          ([
                            c.has_breakfast ? 'BF' : null,
                            c.has_lunch ? 'LN' : null,
                            c.has_dinner ? 'DN' : null,
                          ]
                            .filter(Boolean)
                            .join(' + ') || '—')}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-400 text-xs font-mono">
                    {c.joining_date || c.billing_start_date
                      ? formatDateDDMMMYYYY(c.joining_date || c.billing_start_date)
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
