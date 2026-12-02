import React, { useMemo } from 'react';
import { Calendar, MessageSquare, Building2 } from 'lucide-react';
import { Customer, Invoice } from '../../types';
import { formatAED } from '../../utils/currency';
import { getApproachingReminders, CustomerDueDateInfo, sendWhatsAppReminder } from '../../utils/reminderService';

interface UpcomingPaymentsTableProps {
  customers: Customer[];
  invoices?: Invoice[];
  dueItems?: CustomerDueDateInfo[];
  onViewAll: () => void;
  onSelectCustomer?: (customer: Customer) => void;
}

export const UpcomingPaymentsTable: React.FC<UpcomingPaymentsTableProps> = ({
  customers,
  invoices = [],
  dueItems,
  onViewAll,
  onSelectCustomer,
}) => {
  const items = useMemo(() => {
    if (dueItems) return dueItems;
    return getApproachingReminders(customers, invoices, 7);
  }, [dueItems, customers, invoices]);

  return (
    <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-5 flex flex-col h-full font-sans">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">
            Upcoming due dates
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">Customers due within the next 7 days</p>
        </div>
        <button
          onClick={onViewAll}
          className="px-2.5 py-1 rounded-lg bg-[#111113] hover:bg-zinc-800 text-blue-400 hover:text-blue-300 text-xs font-medium border border-zinc-800 transition-colors cursor-pointer"
        >
          View all &gt;
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        {items.length === 0 ? (
          <div className="py-12 rounded-lg border border-dashed border-zinc-800 bg-[#141417] text-center px-4">
            <p className="text-sm font-medium text-zinc-300">No upcoming due dates in the next 7 days</p>
            <p className="text-xs text-zinc-500 mt-1">
              Accounts approaching renewal or payment deadlines will appear here automatically.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="text-zinc-500 border-b border-zinc-800 text-[11px] uppercase tracking-wider font-medium">
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-center">Window</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-2 text-right">Remind</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {items.slice(0, 8).map((info) => {
                const c = info.customer;
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCustomer && onSelectCustomer(c)}
                    className="hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                    title="Click to view details or record payment"
                  >
                    <td className="py-3 px-3 min-w-[140px]">
                      <div className="font-medium text-zinc-100 text-xs sm:text-sm group-hover:text-blue-400 transition-colors">
                        {c.full_name}
                      </div>
                      <div className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3 text-zinc-500 shrink-0" />
                        <span className="truncate">{c.building_name_cache || '—'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-mono text-xs text-zinc-200 bg-[#111113] px-2 py-0.5 rounded border border-zinc-800">
                        <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>{info.targetDueDateDisplay}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-medium border ${info.badgeStyle.bg} ${info.badgeStyle.text} ${info.badgeStyle.border}`}
                      >
                        {info.statusLabel}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-medium whitespace-nowrap font-mono text-zinc-100 text-xs sm:text-sm">
                      {formatAED(info.amountDue)}
                    </td>

                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          sendWhatsAppReminder(
                            c,
                            info.targetDueDateDisplay,
                            info.daysRemaining,
                            info.amountDue
                          );
                        }}
                        className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors cursor-pointer"
                        title="Send WhatsApp Payment Reminder"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
