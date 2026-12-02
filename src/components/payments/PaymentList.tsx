import React, { useState, useMemo } from 'react';
import { CreditCard, Plus, Search, Printer, X, FileSpreadsheet, Building2, Phone, CheckCircle2, RotateCcw, Receipt, Trash2, AlertTriangle, MessageSquare, Percent, Hash, Calendar, CalendarCheck, Wallet, Sparkles } from 'lucide-react';
import { Payment, Customer, Invoice, PaymentMethod } from '../../types';
import { formatAED } from '../../utils/currency';
import { getMonthlySubscriptionRate } from '../../utils/billingCycleService';
import { formatDateDDMMMYYYY } from '../../utils/dateFormatter';

interface PaymentListProps {
  payments: Payment[];
  customers: Customer[];
  invoices: Invoice[];
  isReadOnly?: boolean;
  onRecordPayment: (payment: Partial<Payment>) => void;
  onDeletePayment?: (paymentId: string) => void | Promise<void>;
}

export const PaymentList: React.FC<PaymentListProps> = ({
  payments,
  customers,
  invoices,
  isReadOnly = false,
  onRecordPayment,
  onDeletePayment,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);
  const [justRecordedPayment, setJustRecordedPayment] = useState<Payment | null>(null);
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('all');

  // Form states
  const [customerId, setCustomerId] = useState('');
  const [baseAmount, setBaseAmount] = useState<number>(380);
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [advanceApplied, setAdvanceApplied] = useState<number>(0);
  const [useAdvanceCredit, setUseAdvanceCredit] = useState<boolean>(true);
  const [amount, setAmount] = useState<number>(380);
  const [coveredUntilDate, setCoveredUntilDate] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');

  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === customerId);
  }, [customers, customerId]);

  // Calculate discount and net payable dynamically
  const calculatedDiscountAmount = useMemo(() => {
    if (!discountValue || discountValue <= 0) return 0;
    if (discountType === 'percentage') {
      return Number(((baseAmount * discountValue) / 100).toFixed(2));
    }
    return Math.min(Number(discountValue), baseAmount);
  }, [baseAmount, discountType, discountValue]);

  // Recalculate amount whenever baseAmount or discount changes
  const updateDiscount = (newType: 'fixed' | 'percentage', newVal: number, newBase: number = baseAmount) => {
    setDiscountType(newType);
    setDiscountValue(newVal);
    let disc = 0;
    if (newVal > 0) {
      if (newType === 'percentage') {
        disc = Number(((newBase * newVal) / 100).toFixed(2));
      } else {
        disc = Math.min(newVal, newBase);
      }
    }
    const afterDisc = Math.max(0, newBase - disc);
    const adv = useAdvanceCredit ? Math.min(selectedCustomer?.advance_balance || 0, afterDisc) : 0;
    setAdvanceApplied(adv);
    setAmount(Math.max(0, Number((afterDisc - adv).toFixed(2))));
  };

  // Map of customers by ID for fast and accurate lookups
  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach((c) => {
      map.set(c.id, c);
      if (c.customer_code) map.set(c.customer_code, c);
    });
    return map;
  }, [customers]);

  // Resolver for accurate customer details on every payment
  const getCustomerInfo = (p: Payment) => {
    const isDailyLedger =
      p.reference_number?.startsWith('DAILY-COLLECTION') ||
      p.payment_number?.startsWith('REC-LEDGER');

    if (isDailyLedger) {
      return {
        name: 'Daily Mess Counter Collection',
        sub: 'Walk-in & Daily Collections (Karama Central)',
        badge: 'Counter Cash',
        isLedger: true,
      };
    }

    const cust = p.customer || (p.customer_id ? customerMap.get(p.customer_id) : undefined);
    if (cust) {
      const bld = cust.building_name_cache || (cust.building?.name ? cust.building.name : '');
      const apt = cust.apartment_cache ? `Apt ${cust.apartment_cache}` : '';
      const bldApt = [bld, apt].filter(Boolean).join(' - ');
      return {
        name: cust.full_name,
        sub: bldApt || cust.phone || 'Resident Customer',
        badge: cust.customer_code,
        phone: cust.phone,
        isLedger: false,
      };
    }

    if (p.customer_id === 'c-thahir-corp' || p.notes?.toLowerCase().includes('thahir')) {
      return {
        name: 'Thahir Group Corporate Account',
        sub: 'Star of Karama / Dhe Fish - 11 Staff Accounts',
        badge: 'CORP-THAHIR',
        phone: '+971 50 999 8877',
        isLedger: false,
      };
    }

    return {
      name: 'Karama Mess Customer',
      sub: p.reference_number || 'Cash Collection',
      badge: undefined,
      phone: undefined,
      isLedger: false,
    };
  };

  // Filtered payments by search query and method
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const info = getCustomerInfo(p);
      const term = searchTerm.toLowerCase().trim();

      const matchesSearch =
        !term ||
        p.payment_number.toLowerCase().includes(term) ||
        info.name.toLowerCase().includes(term) ||
        info.sub.toLowerCase().includes(term) ||
        (info.phone && info.phone.toLowerCase().includes(term)) ||
        (p.reference_number && p.reference_number.toLowerCase().includes(term)) ||
        (p.notes && p.notes.toLowerCase().includes(term)) ||
        p.amount.toString().includes(term) ||
        p.payment_date.includes(term);

      const matchesMethod = methodFilter === 'all' || p.payment_method === methodFilter;

      return matchesSearch && matchesMethod;
    });
  }, [payments, searchTerm, methodFilter, customerMap]);

  // Aggregate stats
  const totalCollections = useMemo(() => {
    return filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [filteredPayments]);

  const cashCollections = useMemo(() => {
    return filteredPayments
      .filter((p) => p.payment_method === 'cash')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [filteredPayments]);

  const bankCollections = useMemo(() => {
    return filteredPayments
      .filter((p) => p.payment_method === 'bank_transfer' || p.payment_method === 'card')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [filteredPayments]);

  // WhatsApp Receipt Dispatcher
  const handleSendWhatsAppReceipt = (p: Payment) => {
    const info = getCustomerInfo(p);
    const cust = p.customer || (p.customer_id ? customerMap.get(p.customer_id) : undefined);
    const name = info.name || 'Valued Customer';
    const amountStr = formatAED(p.amount);
    const recNo = p.payment_number || 'N/A';
    const dateStr = formatDateDDMMMYYYY(p.payment_date || new Date());
    const rawExpiry = p.covered_until_date || cust?.payment_made_up_to_date || cust?.billed_up_to_date;
    const expiryDateStr = rawExpiry ? formatDateDDMMMYYYY(rawExpiry) : 'Active Cycle';
    const isZeroDue = cust ? (cust.total_overdue || 0) === 0 : false;
    const dueStatus = cust
      ? isZeroDue
        ? 'All mess dues cleared in full (AED 0.00)'
        : `Remaining Due Balance: ${formatAED(cust.total_overdue)}`
      : 'Payment Received & Recorded';

    let discountDetails = '';
    if (p.discount_amount && p.discount_amount > 0) {
      const origAmt = p.original_amount || (p.amount + p.discount_amount);
      const discPercent = p.discount_type === 'percentage' ? ` (${p.discount_value}%)` : '';
      discountDetails = 
        `• *Original Fee:* ${formatAED(origAmt)}\n` +
        `• *Discount Applied:* -${formatAED(p.discount_amount)}${discPercent}\n`;
    }

    let advanceDetails = '';
    if (p.advance_applied && p.advance_applied > 0) {
      advanceDetails += `• *Advance Credit Debited:* -${formatAED(p.advance_applied)}\n`;
    }
    if (p.advance_credited && p.advance_credited > 0) {
      advanceDetails += `• *Advance Credit Added:* +${formatAED(p.advance_credited)} (Carried to next bill)\n`;
    }

    const text =
      `*Karama Homely Mess - Payment Receipt*\n\n` +
      `Dear *${name}*,\n` +
      `We have received your payment with thanks!\n\n` +
      `• *Receipt No:* ${recNo}\n` +
      discountDetails +
      advanceDetails +
      `• *Amount Paid:* *${amountStr}*\n` +
      `• *Payment Date:* ${dateStr}\n` +
      `• *Subscription Valid Until (Expiry Date):* *${expiryDateStr}*\n` +
      `• *Method:* ${(p.payment_method || 'Cash').toUpperCase().replace('_', ' ')}\n` +
      (p.reference_number ? `• *Reference:* ${p.reference_number}\n` : '') +
      `• *Status:* ${dueStatus}\n\n` +
      `Thank you for dining with Karama Homely Mess!\n*Karama Homely Mess, Dubai*`;

    let phone = (cust?.phone || info.phone || '').replace(/[^0-9]/g, '');
    if (phone.startsWith('05')) phone = '971' + phone.substring(1);
    else if (phone.length === 9) phone = '971' + phone;

    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleSelectCustomer = (cId: string) => {
    setCustomerId(cId);
    const selected = customers.find((c) => c.id === cId);
    if (selected) {
      const defaultAmt = selected.total_overdue || getMonthlySubscriptionRate(selected).effectiveRate || 380;
      const advCredit = Math.max(0, selected.advance_balance || 0);
      setBaseAmount(defaultAmt);
      setDiscountType('fixed');
      setDiscountValue(0);
      if (advCredit > 0) {
        const toDeduct = Math.min(advCredit, defaultAmt);
        setAdvanceApplied(toDeduct);
        setUseAdvanceCredit(true);
        setAmount(Math.max(0, Number((defaultAmt - toDeduct).toFixed(2))));
      } else {
        setAdvanceApplied(0);
        setUseAdvanceCredit(false);
        setAmount(defaultAmt);
      }
      const targetExp = selected.billed_up_to_date || selected.payment_made_up_to_date || '2026-11-30';
      setCoveredUntilDate(targetExp);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || amount < 0) return;
    const cust = customers.find((c) => c.id === customerId);

    const paidAmt = Number(amount);
    const appliedAdv = useAdvanceCredit ? advanceApplied : 0;
    const afterDisc = Math.max(0, Number(baseAmount) - calculatedDiscountAmount);
    const targetPayable = Math.max(0, afterDisc - appliedAdv);
    const excessCredit = Math.max(0, paidAmt - targetPayable);

    const paymentPayload: Partial<Payment> = {
      customer_id: customerId,
      customer: cust,
      amount: paidAmt,
      original_amount: Number(baseAmount),
      discount_amount: calculatedDiscountAmount > 0 ? calculatedDiscountAmount : undefined,
      discount_type: calculatedDiscountAmount > 0 ? discountType : undefined,
      discount_value: calculatedDiscountAmount > 0 ? discountValue : undefined,
      advance_applied: appliedAdv > 0 ? appliedAdv : undefined,
      advance_credited: excessCredit > 0 ? excessCredit : undefined,
      covered_until_date: coveredUntilDate || undefined,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      reference_number: referenceNumber.trim(),
      notes: notes.trim(),
    };

    onRecordPayment(paymentPayload);

    // Optimistic payment object for immediate receipt confirmation with WhatsApp option
    const recordedReceiptData: Payment = {
      id: 'pay-' + Date.now(),
      business_id: 'b0000000-0000-0000-0000-000000000001',
      payment_number: 'REC-' + Math.floor(100000 + Math.random() * 900000),
      customer_id: customerId,
      customer: cust,
      amount: Number(amount),
      original_amount: Number(baseAmount),
      discount_amount: calculatedDiscountAmount > 0 ? calculatedDiscountAmount : undefined,
      discount_type: calculatedDiscountAmount > 0 ? discountType : undefined,
      discount_value: calculatedDiscountAmount > 0 ? discountValue : undefined,
      covered_until_date: coveredUntilDate || undefined,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      reference_number: referenceNumber.trim(),
      notes: notes.trim(),
      is_reversed: false,
      created_at: new Date().toISOString(),
    };

    setIsModalOpen(false);
    setReferenceNumber('');
    setNotes('');
    setJustRecordedPayment(recordedReceiptData);
  };

  return (
    <div className="space-y-4 max-w-full min-w-0">
      {/* Header and Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">Payment Receipts</h2>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">
            Record, verify, and search all cash, bank transfer, and card collections in AED
          </p>
        </div>

        {!isReadOnly && (
          <button
            onClick={() => {
              if (customers.length > 0) {
                handleSelectCustomer(customers[0].id);
              }
              setIsModalOpen(true);
            }}
            className="shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold shadow-md shadow-emerald-500/20 transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 text-slate-950 stroke-[2.5]" />
            <span>Record Payment</span>
          </button>
        )}
      </div>

      {/* Top Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
        <div className="bg-[#0e1017] border border-emerald-500/30 rounded-xl p-3.5 shadow-md shadow-black/20 min-w-0">
          <div className="text-[10px] uppercase font-extrabold text-emerald-400 tracking-wider">Total Filtered Collections</div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono mt-0.5 truncate">
            {formatAED(totalCollections)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
            {filteredPayments.length} Receipts Logged
          </div>
        </div>

        <div className="bg-[#0e1017] border border-indigo-400/30 rounded-xl p-3.5 shadow-md shadow-black/20 min-w-0">
          <div className="text-[10px] uppercase font-extrabold text-indigo-300 tracking-wider">Cash Collections</div>
          <div className="text-xl sm:text-2xl font-black text-indigo-300 font-mono mt-0.5 truncate">
            {formatAED(cashCollections)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-medium truncate">Direct Cash &amp; Counter Dues</div>
        </div>

        <div className="bg-[#0e1017] border border-sky-500/30 rounded-xl p-3.5 shadow-md shadow-black/20 min-w-0">
          <div className="text-[10px] uppercase font-extrabold text-sky-400 tracking-wider">Bank &amp; Card Transfers</div>
          <div className="text-xl sm:text-2xl font-black text-sky-400 font-mono mt-0.5 truncate">
            {formatAED(bankCollections)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-medium truncate">Online &amp; Card Settlements</div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0e1017] border border-white/[0.08] rounded-xl p-3 shadow-md shadow-black/20">
        <div className="relative flex-1 min-w-[200px] cursor-text">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer name, receipt #, building, phone, notes, cheque #..."
            className="w-full pl-10 pr-9 py-2 bg-slate-900/90 border border-slate-700/70 rounded-xl text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400/60 transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="bg-slate-900/90 border border-slate-700/70 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-400/60"
          >
            <option value="all">All Payment Methods</option>
            <option value="cash">Cash Only</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="card">Card Payment</option>
            <option value="cheque">Cheque</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-[#0e1017] border border-white/[0.08] rounded-2xl overflow-hidden shadow-xl shadow-black/30">
        <div className="overflow-x-auto w-full custom-scrollbar">
          <table className="w-full text-left min-w-[1280px]">
            <thead>
              <tr className="bg-[#0a0c12] text-slate-300 border-b border-slate-700/80 text-xs uppercase tracking-wider font-bold">
                <th className="py-3 px-3.5 whitespace-nowrap">Receipt #</th>
                <th className="py-3 px-3 whitespace-nowrap">Date</th>
                <th className="py-3 px-3.5 min-w-[220px]">Customer Name &amp; Details</th>
                <th className="py-3 px-2.5 text-center whitespace-nowrap">Method</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Ref / Cheque #</th>
                <th className="py-3 px-3.5 min-w-[200px]">Notes</th>
                <th className="py-3 px-3 text-right whitespace-nowrap min-w-[120px]">Discount</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Amount (AED)</th>
                <th className="py-3 px-3 text-center whitespace-nowrap min-w-[130px]">Covered Until</th>
                <th className="py-3 px-3.5 text-center min-w-[110px] whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap min-w-[190px]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400 text-xs sm:text-sm">
                    No payment receipts matched your search or filters.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const info = getCustomerInfo(p);
                  const cust = p.customer || (p.customer_id ? customerMap.get(p.customer_id) : undefined);
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition-colors group">
                      {/* Receipt Number */}
                      <td className="py-3 px-3.5 font-mono font-bold text-indigo-300 whitespace-nowrap">
                        {p.payment_number}
                      </td>

                      {/* Payment Date */}
                      <td className="py-3 px-3 text-slate-300 font-semibold whitespace-nowrap text-xs font-mono">
                        {formatDateDDMMMYYYY(p.payment_date)}
                      </td>

                      {/* Customer Name and Info */}
                      <td className="py-3 px-3.5 min-w-[220px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className="font-bold text-white text-sm sm:text-base tracking-tight">
                            {info.name}
                          </div>
                          {info.badge && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-200 border border-indigo-400/30 whitespace-nowrap">
                              {info.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span>{info.sub}</span>
                          {info.phone && (
                            <span className="text-slate-500 font-normal">({info.phone})</span>
                          )}
                        </div>
                      </td>

                      {/* Method */}
                      <td className="py-3 px-2.5 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-800 border border-slate-700 text-slate-300 shadow-sm">
                          {p.payment_method.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Ref / Cheque */}
                      <td className="py-3 px-2.5 font-mono text-slate-300 text-xs whitespace-nowrap">
                        {p.reference_number || '-'}
                      </td>

                      {/* Notes (Fully visible, wrapping cleanly without truncation) */}
                      <td className="py-3 px-3.5 text-slate-200 text-xs font-medium leading-relaxed min-w-[200px] max-w-[340px] whitespace-pre-line break-words">
                        {p.notes || '-'}
                      </td>

                      {/* Discount column */}
                      <td className="py-3 px-3 text-right whitespace-nowrap min-w-[120px]">
                        {p.discount_amount && p.discount_amount > 0 ? (
                          <div className="flex flex-col items-end">
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-400/20">
                              -{formatAED(p.discount_amount)}
                            </span>
                            {p.discount_type === 'percentage' && p.discount_value && (
                              <span className="text-[10px] text-indigo-200/80 font-mono mt-0.5 font-semibold">
                                ({p.discount_value}%)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-600 font-mono text-xs">-</span>
                        )}
                      </td>

                      {/* Amount in AED */}
                      <td className="py-3 px-3 text-right font-black text-emerald-400 whitespace-nowrap text-sm sm:text-base font-mono drop-shadow-sm">
                        {formatAED(p.amount)}
                      </td>

                      {/* Covered Until (Expiry Date) */}
                      <td className="py-3 px-3 text-center whitespace-nowrap min-w-[130px]">
                        {p.covered_until_date || cust?.payment_made_up_to_date ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-sky-300 bg-sky-500/15 px-2.5 py-0.5 rounded border border-sky-500/30">
                            <CalendarCheck className="w-3 h-3 text-sky-400" />
                            <span>{formatDateDDMMMYYYY(p.covered_until_date || cust?.payment_made_up_to_date)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-600 text-xs">-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap min-w-[120px]">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border shadow-sm ${
                            p.is_reversed
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {p.is_reversed ? 'Reversed' : 'Settled'}
                        </span>
                      </td>

                      {/* Action View / Print & Delete (Clean layout & never clipped or overlapping) */}
                      <td className="py-3 px-4 text-right whitespace-nowrap min-w-[190px]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleSendWhatsAppReceipt(p)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-400 hover:text-emerald-300 rounded-lg font-bold text-xs border border-emerald-500/30 shadow-sm transition-colors cursor-pointer"
                            title="Message Receipt on WhatsApp"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="hidden sm:inline">WhatsApp</span>
                          </button>
                          <button
                            onClick={() => setSelectedReceipt(p)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-lg font-bold text-xs border border-slate-700 shadow-sm transition-colors cursor-pointer"
                            title="View / Print Receipt"
                          >
                            <Receipt className="w-3.5 h-3.5 text-indigo-300" />
                            <span>Receipt</span>
                          </button>
                          {!isReadOnly && onDeletePayment && (
                            <button
                              onClick={() => setPaymentToDelete(p)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300 border border-rose-500/20 hover:border-rose-500/40 transition-colors shadow-sm cursor-pointer"
                              title="Delete Payment Receipt"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Printable Receipt Preview Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e1017] border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl text-white flex flex-col max-h-[92vh] overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 shrink-0 bg-[#0e1017]">
              <div>
                <h3 className="text-lg font-black text-white">Official Payment Receipt</h3>
                <p className="text-xs text-indigo-300 font-bold uppercase tracking-wider mt-0.5">Karama Homely Mess - Dubai, UAE</p>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4 custom-scrollbar flex-1">
              {(() => {
                const info = getCustomerInfo(selectedReceipt);
                return (
                  <div className="space-y-3.5 bg-slate-900/80 p-4 sm:p-5 rounded-xl border border-slate-800">
                    <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                      <span className="text-xs text-slate-400 font-bold uppercase">Receipt Number</span>
                      <span className="font-mono text-base font-black text-indigo-300">{selectedReceipt.payment_number}</span>
                    </div>

                    <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                      <span className="text-xs text-slate-400 font-bold uppercase">Payment Date</span>
                      <span className="text-sm font-bold text-slate-200 font-mono">{formatDateDDMMMYYYY(selectedReceipt.payment_date)}</span>
                    </div>

                    <div className="pb-2.5 border-b border-slate-800">
                      <span className="text-xs text-slate-400 font-bold uppercase block mb-1">Received From</span>
                      <div className="text-base font-black text-white">{info.name}</div>
                      <div className="text-xs text-slate-300 font-semibold">{info.sub}</div>
                    </div>

                    <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                      <span className="text-xs text-slate-400 font-bold uppercase">Payment Method</span>
                      <span className="text-xs font-black uppercase px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-700">
                        {selectedReceipt.payment_method.replace('_', ' ')}
                      </span>
                    </div>

                    {selectedReceipt.reference_number && (
                      <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                        <span className="text-xs text-slate-400 font-bold uppercase">Reference / Cheque</span>
                        <span className="font-mono text-xs font-bold text-slate-200">{selectedReceipt.reference_number}</span>
                      </div>
                    )}

                    {selectedReceipt.notes && (
                      <div className="pb-2.5 border-b border-slate-800">
                        <span className="text-xs text-slate-400 font-bold uppercase block mb-1">Notes</span>
                        <div className="text-xs text-slate-300 font-medium">{selectedReceipt.notes}</div>
                      </div>
                    )}

                    {selectedReceipt.discount_amount && selectedReceipt.discount_amount > 0 && (
                      <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                        <span className="text-xs text-slate-400 font-bold uppercase">Discount Applied</span>
                        <span className="font-mono text-xs font-bold text-indigo-300">
                          -{formatAED(selectedReceipt.discount_amount)}
                          {selectedReceipt.discount_type === 'percentage' && selectedReceipt.discount_value ? ` (${selectedReceipt.discount_value}%)` : ''}
                        </span>
                      </div>
                    )}

                    {selectedReceipt.covered_until_date && (
                      <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                        <span className="text-xs text-slate-400 font-bold uppercase">Valid Until (Expiry)</span>
                        <span className="font-mono text-xs font-bold text-sky-400">
                          {formatDateDDMMMYYYY(selectedReceipt.covered_until_date)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-1.5">
                      <span className="text-sm text-slate-300 font-black uppercase">Amount Received</span>
                      <span className="font-mono text-2xl font-black text-emerald-400">
                        {formatAED(selectedReceipt.amount)}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-800 bg-[#0a0c12] shrink-0">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleSendWhatsAppReceipt(selectedReceipt)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                title="Send Receipt to Customer on WhatsApp"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message on WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#4f46e5] hover:from-[#818cf8] hover:to-[#6366f1] text-white border border-indigo-400/25 font-black text-xs shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Payment Success Modal with Instant WhatsApp Receipt Option */}
      {justRecordedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e1017] border border-emerald-500/50 rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-2xl text-white space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Payment Recorded Successfully!</h3>
                <p className="text-xs text-slate-300">
                  Official receipt created for {getCustomerInfo(justRecordedPayment).name}
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span>Receipt Number:</span>
                <span className="font-mono text-indigo-300 font-bold">{justRecordedPayment.payment_number}</span>
              </div>
              {justRecordedPayment.discount_amount && justRecordedPayment.discount_amount > 0 && (
                <div className="flex justify-between items-center text-slate-400">
                  <span>Discount Applied:</span>
                  <span className="font-mono text-indigo-300 font-bold">
                    -{formatAED(justRecordedPayment.discount_amount)}
                    {justRecordedPayment.discount_type === 'percentage' && justRecordedPayment.discount_value ? ` (${justRecordedPayment.discount_value}%)` : ''}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-slate-400">
                <span>Amount Paid:</span>
                <span className="font-mono text-emerald-400 font-black text-base">{formatAED(justRecordedPayment.amount)}</span>
              </div>
              {justRecordedPayment.covered_until_date && (
                <div className="flex justify-between items-center text-slate-400">
                  <span>Valid Until (Expiry):</span>
                  <span className="font-mono text-sky-400 font-bold">{formatDateDDMMMYYYY(justRecordedPayment.covered_until_date)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-slate-400">
                <span>Payment Method:</span>
                <span className="font-bold text-white uppercase">{justRecordedPayment.payment_method.replace('_', ' ')}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleSendWhatsAppReceipt(justRecordedPayment);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 fill-current" />
                <span>Message Receipt on WhatsApp</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const pay = justRecordedPayment;
                    setJustRecordedPayment(null);
                    setSelectedReceipt(pay);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-colors cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 text-indigo-300" />
                  <span>View / Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setJustRecordedPayment(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-white font-bold text-xs border border-slate-700 transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e1017] border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] overflow-hidden my-auto">
            {/* Modal Header (Fixed at top) */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#0e1017] shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white">Record Customer Payment</h3>
                <p className="text-[11px] text-slate-400">Issue official receipt, apply discount & update subscription</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form with Scrollable Body and Sticky Footer */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs sm:text-sm">
              {/* Scrollable Fields */}
              <div className="overflow-y-auto px-5 py-4 space-y-3.5 custom-scrollbar flex-1">
                <div>
                  <label className="block text-slate-200 font-bold mb-1">Customer Name *</label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-medium focus:outline-none focus:border-indigo-400/60 text-xs sm:text-sm"
                  >
                    <option value="">Select customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name} ({c.building_name_cache || 'Building'} Apt {c.apartment_cache || 'N/A'})
                        {c.company_name ? ` [${c.company_name}]` : ''}
                        {c.total_overdue ? ` - Overdue: ${formatAED(c.total_overdue)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Available Advance Credit Alert Banner */}
                {selectedCustomer && (selectedCustomer.advance_balance || 0) > 0 && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-emerald-300">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="text-xs">
                        <span className="font-bold">Available Advance Credit:</span>{' '}
                        <span className="font-mono text-sm font-black ml-1 text-emerald-400">
                          {formatAED(selectedCustomer.advance_balance || 0)}
                        </span>
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useAdvanceCredit}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setUseAdvanceCredit(checked);
                          const afterDisc = Math.max(0, baseAmount - calculatedDiscountAmount);
                          const adv = checked ? Math.min(selectedCustomer.advance_balance || 0, afterDisc) : 0;
                          setAdvanceApplied(adv);
                          setAmount(Math.max(0, Number((afterDisc - adv).toFixed(2))));
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-0 w-4 h-4"
                      />
                      <span className="text-xs font-bold text-emerald-300">
                        Debit Advance ({formatAED(advanceApplied)})
                      </span>
                    </label>
                  </div>
                )}

                {/* Standard Due / Fee */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-200 font-bold">Standard Fee / Original Due (AED)</label>
                    <span className="text-[10px] text-slate-400 font-mono">Original Billing Amount</span>
                  </div>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={baseAmount}
                    onChange={(e) => {
                      const newBase = parseFloat(e.target.value) || 0;
                      setBaseAmount(newBase);
                      updateDiscount(discountType, discountValue, newBase);
                    }}
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono font-bold text-xs sm:text-sm focus:outline-none focus:border-indigo-400/60"
                  />
                </div>

                {/* Discount Section with Toggle (Number only on open, click for %) */}
                <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Apply Discount</span>
                    </label>

                    {/* Toggle: Number (AED) vs Percentage (%) */}
                    <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => updateDiscount('fixed', discountValue)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                          discountType === 'fixed'
                            ? 'bg-[#25283d] text-indigo-200 border border-indigo-400/30 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="Flat AED amount discount"
                      >
                        <Hash className="w-3 h-3" />
                        <span>Number (AED)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDiscount('percentage', discountValue)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                          discountType === 'percentage'
                            ? 'bg-[#25283d] text-indigo-200 border border-indigo-400/30 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="Percentage (%) discount"
                      >
                        <Percent className="w-3 h-3" />
                        <span>Percentage (%)</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">
                        {discountType === 'fixed' ? 'AED' : '%'}
                      </span>
                      <input
                        type="number"
                        step={discountType === 'percentage' ? '1' : '0.5'}
                        min="0"
                        max={discountType === 'percentage' ? '100' : baseAmount}
                        value={discountValue || ''}
                        onChange={(e) => updateDiscount(discountType, parseFloat(e.target.value) || 0)}
                        placeholder={discountType === 'fixed' ? '0.00' : '0'}
                        className="w-full pl-12 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-xs sm:text-sm focus:outline-none focus:border-indigo-400/60"
                      />
                    </div>
                    <div className="text-right">
                      {calculatedDiscountAmount > 0 ? (
                        <div className="text-xs">
                          <span className="text-slate-400">Discount: </span>
                          <span className="font-mono font-black text-indigo-300">
                            -AED {calculatedDiscountAmount.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500 italic">No discount applied</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Net Amount Paid */}
                <div>
                  <label className="block text-slate-200 font-bold mb-1 flex items-center justify-between">
                    <span>Net Amount Paid (AED) *</span>
                    {calculatedDiscountAmount > 0 && (
                      <span className="text-[11px] text-emerald-400 font-mono font-bold">
                        After Discount
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono font-black text-base focus:outline-none focus:border-emerald-500"
                  />
                  {(() => {
                    const afterDisc = Math.max(0, baseAmount - calculatedDiscountAmount);
                    const adv = useAdvanceCredit ? advanceApplied : 0;
                    const targetPayable = Math.max(0, afterDisc - adv);
                    const excess = Math.max(0, amount - targetPayable);
                    if (excess > 0) {
                      return (
                        <div className="mt-1.5 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>+AED {excess.toFixed(2)} extra will be saved as Advance Credit for next month!</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>

                {/* Covered Until / Subscription Expiry Date */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-200 font-bold flex items-center gap-1.5">
                      <CalendarCheck className="w-3.5 h-3.5 text-sky-400" />
                      <span>Subscription Valid Until (Expiry Date)</span>
                    </label>
                    {coveredUntilDate && (
                      <span className="font-mono text-xs font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                        {formatDateDDMMMYYYY(coveredUntilDate)}
                      </span>
                    )}
                  </div>
                  <input
                    type="date"
                    value={coveredUntilDate}
                    onChange={(e) => setCoveredUntilDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs sm:text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-200 font-bold">Payment Date</label>
                      {paymentDate && (
                        <span className="font-mono text-[11px] font-bold text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-400/20">
                          {formatDateDDMMMYYYY(paymentDate)}
                        </span>
                      )}
                    </div>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-medium focus:outline-none focus:border-indigo-400/60 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-200 font-bold mb-1">Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-400/60 uppercase font-bold text-xs sm:text-sm"
                    >
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="card">Card</option>
                      <option value="cheque">Cheque</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-200 font-bold mb-1">Transaction Ref / Cheque No.</label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g. TXN-998822 / Cash hand collection"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-indigo-400/60 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-slate-200 font-bold mb-1">Payment Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. October monthly mess dues settled in full"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-400/60 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Modal Footer (Sticky at bottom, ALWAYS visible!) */}
              <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0a0c12] flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 transition-all active:scale-[0.98] cursor-pointer"
                >
                  Confirm &amp; Record Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Payment Confirmation Modal */}
      {paymentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e1017] border border-rose-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Payment Receipt?</h3>
                <p className="text-xs text-rose-300/80 font-mono mt-0.5">{paymentToDelete.payment_number}</p>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Customer:</span>
                <span className="font-bold text-white">{getCustomerInfo(paymentToDelete).name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount:</span>
                <span className="font-mono font-bold text-emerald-400">{formatAED(paymentToDelete.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="font-mono text-slate-300">{paymentToDelete.payment_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Method:</span>
                <span className="uppercase font-bold text-slate-300">{paymentToDelete.payment_method.replace('_', ' ')}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-indigo-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-indigo-300 mt-0.5" />
              <span>
                Deleting this receipt will remove it permanently and restore <strong>{formatAED(paymentToDelete.amount)}</strong> back to the customer's overdue balance.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPaymentToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer border border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (onDeletePayment && paymentToDelete) {
                    await onDeletePayment(paymentToDelete.id);
                  }
                  setPaymentToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow-lg shadow-rose-500/20 cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
