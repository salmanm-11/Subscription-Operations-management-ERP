import React from 'react';
import { Calendar, Clock, MessageSquare, Building2 } from 'lucide-react';
import { Customer } from '../../types';
import { formatAED } from '../../utils/currency';
import { getCustomerDueDateInfo, sendWhatsAppReminder } from '../../utils/reminderService';

interface UpcomingPaymentsTableProps {
  customers: Customer[];
  onViewAll: () => void;
  onSelectCustomer?: (customer: Customer) => void;
}

export const UpcomingPaymentsTable: React.FC<UpcomingPaymentsTableProps> = ({
  customers,
  onViewAll,
  onSelectCustomer,
}) => {
  return (
    <div className="bg-[#0e1017] border border-white/[0.08] rounded-2xl p-6 shadow-[0_18px_40px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(255,255,255,0.05)] flex flex-col h-full font-sans">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-300" />
          <h3 className="text-lg font-medium text-white tracking-tight">
            Upcoming <span className="text-[#7c8499]">Payments</span>
          </h3>
        </div>
        <button
          onClick={onViewAll}
          className="px-3 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-indigo-300 hover:text-indigo-200 text-xs font-medium border border-white/[0.08] transition-colors"
        >
          View All &gt;
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="text-[#788095] border-b border-white/[0.07] text-[11px] uppercase tracking-wider font-medium">
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">Due Date (This Date)</th>
              <th className="py-2.5 px-3 text-center">Countdown</th>
              <th className="py-2.5 px-3 text-right">Amount</th>
              <th className="py-2.5 px-2 text-right">Reminder</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  No upcoming payment due dates found in the active reminder window.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const info = getCustomerDueDateInfo(c);
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCustomer && onSelectCustomer(c)}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    title="Click to view details or pay bill"
                  >
                    <td className="py-3 px-3 min-w-[140px]">
                      <div className="font-semibold text-white text-xs sm:text-sm tracking-tight group-hover:text-indigo-300 transition-colors">
                        {c.full_name}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span className="truncate">{c.building_name_cache || 'Belrasheed'}</span>
                      </div>
                    </td>

                    {/* Exact Due Date */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-mono text-xs font-medium text-slate-200 bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.08]">
                        <Calendar className="w-3 h-3 text-indigo-300 shrink-0" />
                        <span>{info.targetDueDateDisplay}</span>
                      </div>
                    </td>

                    {/* Countdown / Due In Badge */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${info.badgeStyle.bg} ${info.badgeStyle.text} ${info.badgeStyle.border}`}
                      >
                        {info.statusLabel}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-3 text-right font-black whitespace-nowrap font-mono text-white text-xs sm:text-sm">
                      {formatAED(info.amountDue)}
                    </td>

                    {/* WhatsApp Action */}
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
                        className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition-all shadow-sm"
                        title="Send WhatsApp Payment Reminder"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
