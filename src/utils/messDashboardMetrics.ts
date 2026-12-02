import { Customer, Invoice, MealAttendance, Payment } from '../types';
import { addCurrency, roundCurrency } from './currency';
import { getApproachingReminders, CustomerDueDateInfo, parseFlexibleDate } from './reminderService';
import { getApproachingCancellations, ApproachingCancellation } from './cancellationService';

export interface MealCountBreakdown {
  breakfast: number;
  lunch: number;
  dinner: number;
  total: number;
}

export interface RevenueBucket {
  key: string;
  label: string;
  fullLabel: string;
  amount: number;
  paymentCount: number;
}

export interface StatusSplitItem {
  status: string;
  label: string;
  count: number;
  percentage: number;
  barClass: string;
  dotClass: string;
}

export interface MessDashboardSummary {
  todayStr: string;
  totalCustomers: number;
  activeCustomersCount: number;
  leavingSoonCount: number;
  leavingSoonItems: ApproachingCancellation[];
  expectedMealsToday: MealCountBreakdown;
  attendanceToday: {
    hasMarkedRecords: boolean;
    markedCount: number;
    served: MealCountBreakdown;
    absentTotal: number;
    skippedTotal: number;
  };
  pendingDues: {
    totalAmount: number;
    customerCount: number;
  };
  upcomingDueNext7Days: {
    count: number;
    items: CustomerDueDateInfo[];
  };
  statusSplit: StatusSplitItem[];
  revenue: {
    thisWeekTotal: number;
    prevWeekTotal: number;
    weeklyChangePct: number | null;
    thisMonthTotal: number;
    prevMonthTotal: number;
    monthlyChangePct: number | null;
    weeklySeries: RevenueBucket[];
    monthlySeries: RevenueBucket[];
  };
  recentCustomers: Customer[];
}

function toISODateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, delta: number): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeMessDashboardSummary(
  customersInput: Customer[],
  invoicesInput: Invoice[],
  paymentsInput: Payment[],
  attendanceInput: MealAttendance[] = [],
  referenceDate: Date = new Date()
): MessDashboardSummary {
  const customers = Array.isArray(customersInput) ? customersInput : [];
  const invoices = Array.isArray(invoicesInput) ? invoicesInput : [];
  const payments = Array.isArray(paymentsInput) ? paymentsInput : [];
  const attendance = Array.isArray(attendanceInput) ? attendanceInput : [];

  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const todayStr = toISODateLocal(today);

  // 1. Customer counts & status split
  const activeCustomersCount = customers.filter((c) => c.status === 'active').length;
  const leavingSoonItems = getApproachingCancellations(customers, 15);
  const leavingSoonCount = leavingSoonItems.length;

  // 2. Expected meals today (active or leaving-soon customers whose final meal date has not passed)
  let expBF = 0;
  let expLN = 0;
  let expDN = 0;
  for (const c of customers) {
    if (c.status !== 'active' && c.status !== 'cancelling_soon') continue;
    if (c.cancellation_date && c.cancellation_date < todayStr) continue;
    if (c.has_breakfast) expBF++;
    if (c.has_lunch) expLN++;
    if (c.has_dinner) expDN++;
  }
  const expectedMealsToday: MealCountBreakdown = {
    breakfast: expBF,
    lunch: expLN,
    dinner: expDN,
    total: expBF + expLN + expDN,
  };

  // 3. Today's attendance (from meal_attendance records for todayStr)
  const todayAttendance = attendance.filter((a) => a.attendance_date === todayStr);
  let servedBF = 0;
  let servedLN = 0;
  let servedDN = 0;
  let absentTotal = 0;
  let skippedTotal = 0;

  for (const rec of todayAttendance) {
    if (rec.status === 'present') {
      if (rec.meal_type === 'breakfast') servedBF++;
      else if (rec.meal_type === 'lunch') servedLN++;
      else if (rec.meal_type === 'dinner') servedDN++;
    } else if (rec.status === 'absent') {
      absentTotal++;
    } else if (rec.status === 'cancelled') {
      skippedTotal++;
    }
  }

  // 4. Pending dues (total AED + customer count)
  let pendingTotalAmount = 0;
  let pendingCustomerCount = 0;
  for (const c of customers) {
    const overdue = Number(c.total_overdue || 0);
    if (overdue > 0) {
      pendingTotalAmount = addCurrency(pendingTotalAmount, overdue);
      pendingCustomerCount++;
    }
  }

  // 5. Upcoming due dates in the next 7 days (using shared reminder helper)
  const dueNext7Items = getApproachingReminders(customers, invoices, 7);

  // 6. Status split using ONLY actual statuses in customer data
  const totalCustomers = customers.length;
  const statusMap: Record<string, number> = {};
  for (const c of customers) {
    const key = c.status === 'left' || c.status === 'cancelled' ? 'cancelled' : (c.status || 'inactive');
    statusMap[key] = (statusMap[key] || 0) + 1;
  }

  const statusMeta: Array<{ key: string; label: string; barClass: string; dotClass: string; alwaysIfHasData?: boolean }> = [
    { key: 'active', label: 'Active', barClass: 'bg-emerald-500', dotClass: 'bg-emerald-500', alwaysIfHasData: true },
    { key: 'cancelling_soon', label: 'Leaving soon', barClass: 'bg-amber-500', dotClass: 'bg-amber-500' },
    { key: 'paused', label: 'Paused', barClass: 'bg-zinc-500', dotClass: 'bg-zinc-400' },
    { key: 'trial', label: 'Trial', barClass: 'bg-blue-500', dotClass: 'bg-blue-500' },
    { key: 'inactive', label: 'Inactive', barClass: 'bg-zinc-600', dotClass: 'bg-zinc-500' },
    { key: 'cancelled', label: 'Left / Stopped', barClass: 'bg-rose-500', dotClass: 'bg-rose-500' },
  ];

  const statusSplit: StatusSplitItem[] = [];
  if (totalCustomers > 0) {
    for (const meta of statusMeta) {
      const count = statusMap[meta.key] || 0;
      if (count > 0 || meta.alwaysIfHasData) {
        statusSplit.push({
          status: meta.key,
          label: meta.label,
          count,
          percentage: Math.round((count / totalCustomers) * 100),
          barClass: meta.barClass,
          dotClass: meta.dotClass,
        });
      }
    }
  }

  // 7. Revenue collected from real non-reversed payments
  const validPayments = payments.filter((p) => !p.is_reversed && Number(p.amount) > 0 && p.payment_date);

  // Trailing 7 days (including today) & prior 7 days for comparison
  const weeklySeries: RevenueBucket[] = [];
  const weekDatesSet = new Set<string>();
  for (let offset = -6; offset <= 0; offset++) {
    const d = addDays(today, offset);
    const dStr = toISODateLocal(d);
    weekDatesSet.add(dStr);
    const shortDate = `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
    weeklySeries.push({
      key: dStr,
      label: `${WEEKDAY_SHORT[d.getDay()]} ${d.getDate()}`,
      fullLabel: `${WEEKDAY_SHORT[d.getDay()]}, ${shortDate} ${d.getFullYear()}`,
      amount: 0,
      paymentCount: 0,
    });
  }

  const prevWeekStart = addDays(today, -13);
  const prevWeekEnd = addDays(today, -7);
  const prevWeekStartStr = toISODateLocal(prevWeekStart);
  const prevWeekEndStr = toISODateLocal(prevWeekEnd);

  let thisWeekTotal = 0;
  let prevWeekTotal = 0;

  // Current month vs previous month
  const currentMonthPrefix = todayStr.slice(0, 7);
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthPrefix = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const monthLabel = `${MONTH_SHORT[today.getMonth()]} ${today.getFullYear()}`;

  const monthlySeries: RevenueBucket[] = [
    { key: 'w1', label: '1–7', fullLabel: `1–7 ${monthLabel}`, amount: 0, paymentCount: 0 },
    { key: 'w2', label: '8–14', fullLabel: `8–14 ${monthLabel}`, amount: 0, paymentCount: 0 },
    { key: 'w3', label: '15–21', fullLabel: `15–21 ${monthLabel}`, amount: 0, paymentCount: 0 },
    { key: 'w4', label: '22–28', fullLabel: `22–28 ${monthLabel}`, amount: 0, paymentCount: 0 },
  ];
  if (daysInMonth > 28) {
    monthlySeries.push({
      key: 'w5',
      label: `29–${daysInMonth}`,
      fullLabel: `29–${daysInMonth} ${monthLabel}`,
      amount: 0,
      paymentCount: 0,
    });
  }

  let thisMonthTotal = 0;
  let prevMonthTotal = 0;

  for (const p of validPayments) {
    const parsedDate = parseFlexibleDate(p.payment_date);
    if (!parsedDate) continue;
    const pDateStr = toISODateLocal(parsedDate);
    const amt = Number(p.amount) || 0;

    // Weekly buckets
    if (weekDatesSet.has(pDateStr)) {
      const bucket = weeklySeries.find((b) => b.key === pDateStr);
      if (bucket) {
        bucket.amount = addCurrency(bucket.amount, amt);
        bucket.paymentCount += 1;
      }
      thisWeekTotal = addCurrency(thisWeekTotal, amt);
    } else if (pDateStr >= prevWeekStartStr && pDateStr <= prevWeekEndStr) {
      prevWeekTotal = addCurrency(prevWeekTotal, amt);
    }

    // Monthly buckets
    if (pDateStr.startsWith(currentMonthPrefix)) {
      thisMonthTotal = addCurrency(thisMonthTotal, amt);
      const dayOfMonth = parsedDate.getDate();
      const idx = Math.min(monthlySeries.length - 1, Math.floor((dayOfMonth - 1) / 7));
      monthlySeries[idx].amount = addCurrency(monthlySeries[idx].amount, amt);
      monthlySeries[idx].paymentCount += 1;
    } else if (pDateStr.startsWith(prevMonthPrefix)) {
      prevMonthTotal = addCurrency(prevMonthTotal, amt);
    }
  }

  const weeklyChangePct =
    prevWeekTotal > 0 ? roundCurrency(((thisWeekTotal - prevWeekTotal) / prevWeekTotal) * 100) : null;
  const monthlyChangePct =
    prevMonthTotal > 0 ? roundCurrency(((thisMonthTotal - prevMonthTotal) / prevMonthTotal) * 100) : null;

  // 8. Recent customers sorted newest first
  const recentCustomers = [...customers]
    .sort((a, b) => {
      const dateA = new Date(a.created_at || a.joining_date || a.billing_start_date || 0).getTime();
      const dateB = new Date(b.created_at || b.joining_date || b.billing_start_date || 0).getTime();
      return dateB - dateA;
    })
    .slice(0, 8);

  return {
    todayStr,
    totalCustomers,
    activeCustomersCount,
    leavingSoonCount,
    leavingSoonItems,
    expectedMealsToday,
    attendanceToday: {
      hasMarkedRecords: todayAttendance.length > 0,
      markedCount: todayAttendance.length,
      served: {
        breakfast: servedBF,
        lunch: servedLN,
        dinner: servedDN,
        total: servedBF + servedLN + servedDN,
      },
      absentTotal,
      skippedTotal,
    },
    pendingDues: {
      totalAmount: roundCurrency(pendingTotalAmount),
      customerCount: pendingCustomerCount,
    },
    upcomingDueNext7Days: {
      count: dueNext7Items.length,
      items: dueNext7Items,
    },
    statusSplit,
    revenue: {
      thisWeekTotal: roundCurrency(thisWeekTotal),
      prevWeekTotal: roundCurrency(prevWeekTotal),
      weeklyChangePct,
      thisMonthTotal: roundCurrency(thisMonthTotal),
      prevMonthTotal: roundCurrency(prevMonthTotal),
      monthlyChangePct,
      weeklySeries,
      monthlySeries,
    },
    recentCustomers,
  };
}
