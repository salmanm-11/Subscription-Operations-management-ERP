import { describe, it, expect } from 'vitest';
import { computeMessDashboardSummary } from '../src/utils/messDashboardMetrics';
import { OfflineStorage } from '../src/api/offlineStorage';
import { Customer, MealAttendance, Payment } from '../src/types';

describe('Mess Dashboard Single-Source Metrics & Consistency', () => {
  const refDate = new Date(2026, 11, 2); // 2026-12-02

  it('returns clean empty state values with null trend badges when no data exists', () => {
    const summary = computeMessDashboardSummary([], [], [], [], refDate);

    expect(summary.totalCustomers).toBe(0);
    expect(summary.activeCustomersCount).toBe(0);
    expect(summary.leavingSoonCount).toBe(0);
    expect(summary.expectedMealsToday.total).toBe(0);
    expect(summary.attendanceToday.hasMarkedRecords).toBe(false);
    expect(summary.pendingDues.totalAmount).toBe(0);
    expect(summary.pendingDues.customerCount).toBe(0);
    expect(summary.upcomingDueNext7Days.count).toBe(0);
    expect(summary.statusSplit).toEqual([]);
    expect(summary.revenue.thisWeekTotal).toBe(0);
    expect(summary.revenue.thisMonthTotal).toBe(0);
    expect(summary.revenue.weeklyChangePct).toBeNull();
    expect(summary.revenue.monthlyChangePct).toBeNull();
  });

  it('computes active customers, meals served vs expected, pending dues, and status split consistently', () => {
    const customers: Customer[] = [
      {
        id: 'c1',
        business_id: 'b1',
        customer_code: 'C001',
        full_name: 'Arun',
        has_breakfast: true,
        has_lunch: true,
        has_dinner: true,
        monthly_rate: 380,
        status: 'active',
        joining_date: '2026-11-01',
        billing_start_date: '2026-11-01',
        total_overdue: 120,
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-01T00:00:00Z',
      },
      {
        id: 'c2',
        business_id: 'b1',
        customer_code: 'C002',
        full_name: 'Bilal',
        has_breakfast: false,
        has_lunch: true,
        has_dinner: true,
        monthly_rate: 300,
        status: 'cancelling_soon',
        cancellation_date: '2026-12-05',
        joining_date: '2026-11-05',
        billing_start_date: '2026-11-05',
        total_overdue: 80,
        created_at: '2026-11-05T00:00:00Z',
        updated_at: '2026-11-05T00:00:00Z',
      },
      {
        id: 'c3',
        business_id: 'b1',
        customer_code: 'C003',
        full_name: 'David',
        has_breakfast: false,
        has_lunch: true,
        has_dinner: false,
        monthly_rate: 180,
        status: 'left',
        joining_date: '2026-10-01',
        billing_start_date: '2026-10-01',
        total_overdue: 0,
        created_at: '2026-10-01T00:00:00Z',
        updated_at: '2026-10-01T00:00:00Z',
      },
    ];

    const attendance: MealAttendance[] = [
      {
        id: 'a1',
        business_id: 'b1',
        customer_id: 'c1',
        attendance_date: '2026-12-02',
        meal_type: 'breakfast',
        status: 'present',
        created_at: '2026-12-02T07:00:00Z',
      },
      {
        id: 'a2',
        business_id: 'b1',
        customer_id: 'c1',
        attendance_date: '2026-12-02',
        meal_type: 'lunch',
        status: 'present',
        created_at: '2026-12-02T12:00:00Z',
      },
      {
        id: 'a3',
        business_id: 'b1',
        customer_id: 'c2',
        attendance_date: '2026-12-02',
        meal_type: 'lunch',
        status: 'absent',
        created_at: '2026-12-02T12:00:00Z',
      },
    ];

    const summary = computeMessDashboardSummary(customers, [], [], attendance, refDate);

    expect(summary.totalCustomers).toBe(3);
    expect(summary.activeCustomersCount).toBe(1);
    expect(summary.leavingSoonCount).toBe(1);
    // Expected today: c1 (BF+LN+DN) + c2 (LN+DN) = BF 1, LN 2, DN 2 = 5
    expect(summary.expectedMealsToday).toEqual({ breakfast: 1, lunch: 2, dinner: 2, total: 5 });
    expect(summary.attendanceToday.hasMarkedRecords).toBe(true);
    expect(summary.attendanceToday.served).toEqual({ breakfast: 1, lunch: 1, dinner: 0, total: 2 });
    expect(summary.attendanceToday.absentTotal).toBe(1);
    // Pending dues: 120 + 80 = 200 across 2 customers
    expect(summary.pendingDues).toEqual({ totalAmount: 200, customerCount: 2 });
    // Status split includes only actual statuses present (Active, Leaving soon, Left / Stopped) — no Trial/Paused zeros
    expect(summary.statusSplit.map((s) => s.label)).toEqual(['Active', 'Leaving soon', 'Left / Stopped']);
    expect(summary.statusSplit.reduce((acc, s) => acc + s.count, 0)).toBe(3);
  });

  it('computes real revenue from non-reversed payments and omits delta badge when prior period is zero', () => {
    const payments: Payment[] = [
      {
        id: 'p1',
        business_id: 'b1',
        payment_number: 'PAY-1',
        customer_id: 'c1',
        amount: 380,
        payment_date: '2026-12-02',
        payment_method: 'cash',
        is_reversed: false,
        created_at: '2026-12-02T10:00:00Z',
      },
      {
        id: 'p2',
        business_id: 'b1',
        payment_number: 'PAY-2',
        customer_id: 'c2',
        amount: 300,
        payment_date: '2026-11-30',
        payment_method: 'cash',
        is_reversed: false,
        created_at: '2026-11-30T10:00:00Z',
      },
      {
        id: 'p3',
        business_id: 'b1',
        payment_number: 'PAY-3',
        customer_id: 'c3',
        amount: 500,
        payment_date: '2026-12-02',
        payment_method: 'cash',
        is_reversed: true,
        created_at: '2026-12-02T11:00:00Z',
      },
    ];

    const summary = computeMessDashboardSummary([], [], payments, [], refDate);
    // Dec 2 + Nov 30 are both within trailing 7 days (Nov 26 - Dec 2), reversed p3 is excluded
    expect(summary.revenue.thisWeekTotal).toBe(680);
    // Dec 2 only is in Dec 2026
    expect(summary.revenue.thisMonthTotal).toBe(380);
    // Prior week total = 0 -> weeklyChangePct must be null (no fake growth badges!)
    expect(summary.revenue.weeklyChangePct).toBeNull();
    // Prior month has Nov 30 (300) -> monthlyChangePct = ((380 - 300) / 300) * 100 = 26.67
    expect(summary.revenue.monthlyChangePct).toBe(26.67);
  });

  it('safely handles legacy non-array attendance storage objects without throwing filter TypeError', () => {
    const store: Record<string, string> = {
      karama_attendance: '{}',
      karama_meal_attendance: '{}',
    };
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] || null,
      setItem: (k: string, v: string) => { store[k] = v; },
      removeItem: (k: string) => { delete store[k]; },
      clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
    };

    expect(() => OfflineStorage.getMealAttendance('2026-12-02')).not.toThrow();
    expect(OfflineStorage.getMealAttendance('2026-12-02')).toEqual([]);

    const summary = computeMessDashboardSummary([] as Customer[], [] as any, [] as any, {} as any, refDate);
    expect(summary.attendanceToday.hasMarkedRecords).toBe(false);
    expect(summary.attendanceToday.served.total).toBe(0);
  });
});
