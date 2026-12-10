import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  ChevronRight,
  TrendingDown,
  CalendarDays,
  Trash2,
  Pencil,
  Check,
  X,
  AlertCircle,
  CreditCard,
  Landmark,
  Users,
  Wallet,
  ChevronDown,
  CircleCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import type { Debt, DebtPayment } from '../types/debt';
import { DebtModal } from './DebtModal';


const DEBT_TYPE_INFO = {
  credit_card: { label: 'Credit card', icon: CreditCard },
  personal_loan: { label: 'Personal loan', icon: Landmark },
  borrowed: { label: 'Borrowed money', icon: Users },
  other: { label: 'Other', icon: Wallet },
} as const;

type PayoffOrder = 'avalanche' | 'snowball';

const PAYOFF_ORDER_KEY = 'mino_debt_payoff_order_v1';
const MANUAL_FOCUS_KEY = 'mino_debt_manual_focus_v1';

interface DebtsScreenProps {
  debts: Debt[];
  payments: DebtPayment[];
  currencySymbol?: string;
  loading?: boolean;
  loadError?: string | null;
  onRetry?: () => void | Promise<void>;
  onAddDebt: (
    debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => Promise<boolean>;
  onUpdateDebt: (id: string, updates: Partial<Debt>) => Promise<boolean>;
  onDeleteDebt: (id: string) => Promise<boolean>;
  onAddPayment: (
    payment: Omit<DebtPayment, 'id' | 'user_id' | 'created_at'>
  ) => Promise<boolean>;
  onOverlayOpenChange?: (open: boolean) => void;
}

export function DebtsScreen({
  debts,
  payments,
  currencySymbol = '',
  loading = false,
  loadError = null,
  onRetry,
  onAddDebt,
  onUpdateDebt,
  onDeleteDebt,
  onAddPayment,
  onOverlayOpenChange,
}: DebtsScreenProps) {
  const [showDebtModal, setShowDebtModal] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(
    new Date().toLocaleDateString('en-CA')
  );
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  const [actionError, setActionError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [payoffOrder, setPayoffOrder] = useState<PayoffOrder>(() => {
    if (typeof window === 'undefined') return 'avalanche';
    return window.localStorage.getItem(PAYOFF_ORDER_KEY) === 'snowball' ? 'snowball' : 'avalanche';
  });
  const [manualFocusDebtId, setManualFocusDebtId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(MANUAL_FOCUS_KEY);
  });
  const [expandedQueueDebtId, setExpandedQueueDebtId] = useState<string | null>(null);
  const [paidOffExpanded, setPaidOffExpanded] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(PAYOFF_ORDER_KEY, payoffOrder);
  }, [payoffOrder]);

  useEffect(() => {
    if (manualFocusDebtId) window.localStorage.setItem(MANUAL_FOCUS_KEY, manualFocusDebtId);
    else window.localStorage.removeItem(MANUAL_FOCUS_KEY);
  }, [manualFocusDebtId]);

  useEffect(() => {
    onOverlayOpenChange?.(showDebtModal || Boolean(selectedDebt));
  }, [showDebtModal, selectedDebt, onOverlayOpenChange]);

  const activeDebts = useMemo(
    () => debts.filter((debt) => Number(debt.outstanding_balance) > 0),
    [debts]
  );
  const paidOffDebts = useMemo(
    () => debts.filter((debt) => Number(debt.original_amount) > 0 && Number(debt.outstanding_balance) <= 0),
    [debts]
  );

  useEffect(() => {
    if (!loading && manualFocusDebtId && !activeDebts.some((debt) => debt.id === manualFocusDebtId)) {
      setManualFocusDebtId(null);
    }
  }, [activeDebts, loading, manualFocusDebtId]);

  const sortedDebts = useMemo(() => {
    const copy = [...activeDebts];
    if (payoffOrder === 'avalanche') {
      copy.sort((a, b) =>
        (Number(b.interest_rate) || 0) - (Number(a.interest_rate) || 0) ||
        (Number(b.outstanding_balance) || 0) - (Number(a.outstanding_balance) || 0)
      );
    } else {
      copy.sort((a, b) =>
        (Number(a.outstanding_balance) || 0) - (Number(b.outstanding_balance) || 0) ||
        (Number(b.interest_rate) || 0) - (Number(a.interest_rate) || 0)
      );
    }

    if (manualFocusDebtId) {
      const manualIndex = copy.findIndex((debt) => debt.id === manualFocusDebtId);
      if (manualIndex > 0) {
        const [manualDebt] = copy.splice(manualIndex, 1);
        copy.unshift(manualDebt);
      }
    }
    return copy;
  }, [activeDebts, payoffOrder, manualFocusDebtId]);

  const focusDebt = sortedDebts[0] ?? null;
  const queueDebts = sortedDebts.slice(1);

  const formatMoney = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 2,
    }).format(value)}`;

  const totalRemaining = activeDebts.reduce(
    (sum, debt) => sum + Math.max(0, Number(debt.outstanding_balance) || 0),
    0
  );
  const paidSoFar = debts.reduce((sum, debt) => {
    const original = Math.max(0, Number(debt.original_amount) || 0);
    const remaining = Math.max(0, Number(debt.outstanding_balance) || 0);
    return sum + Math.max(0, original - remaining);
  }, 0);
  const totalOriginal = debts.reduce(
    (sum, debt) => sum + Math.max(0, Number(debt.original_amount) || 0),
    0
  );
  const overallProgress = totalOriginal > 0
    ? Math.min(100, Math.max(0, (paidSoFar / totalOriginal) * 100))
    : 0;

  const payoffProjection = useMemo(() => {
    const active = activeDebts.map((debt) => ({
      debt,
      balance: Math.max(0, Number(debt.outstanding_balance) || 0),
      annualRate: Math.max(0, Number(debt.interest_rate) || 0),
      payment: Number(debt.minimum_payment) || 0,
      usedDefault: false,
    }));

    const excluded: { debt: Debt; reason: string }[] = [];
    const included = active.filter((item) => {
      if (!Number.isFinite(item.payment) || item.payment <= 0) {
        excluded.push({ debt: item.debt, reason: 'No minimum payment set — tap to set' });
        return false;
      }
      const monthlyInterest = item.balance * (item.annualRate / 100 / 12);
      if (item.payment <= monthlyInterest) {
        excluded.push({ debt: item.debt, reason: 'Payment does not cover monthly interest — tap to update' });
        return false;
      }
      return true;
    });

    const initialBalance = included.reduce((sum, item) => sum + item.balance, 0);
    if (!included.length) {
      return {
        payoffDate: null as Date | null,
        points: [] as number[],
        excluded,
        initialBalance,
        defaultCount: 0,
        months: 0,
        monthlyPaymentTotal: 0,
        allExcluded: active.length > 0,
      };
    }

    const balances = included.map((item) => ({ ...item }));
    const points = [initialBalance];
    const monthlyPaymentTotal = included.reduce((sum, item) => sum + item.payment, 0);
    let months = 0;

    while (balances.some((item) => item.balance > 0.01) && months < 1200) {
      for (const item of balances) {
        if (item.balance <= 0.01) continue;
        const interest = item.balance * (item.annualRate / 100 / 12);
        item.balance = Math.max(0, item.balance + interest - item.payment);
      }
      months += 1;
      points.push(balances.reduce((sum, item) => sum + item.balance, 0));
    }

    if (balances.some((item) => item.balance > 0.01)) {
      included.forEach((item) => excluded.push({
        debt: item.debt,
        reason: 'Payment is too low for the 100-year estimate — tap to update',
      }));
      return {
        payoffDate: null as Date | null,
        points: [] as number[],
        excluded,
        initialBalance,
        defaultCount: included.filter((item) => item.usedDefault).length,
        months,
        monthlyPaymentTotal,
        allExcluded: false,
      };
    }

    const payoffDate = new Date();
    payoffDate.setDate(1);
    payoffDate.setMonth(payoffDate.getMonth() + months);
    return {
      payoffDate,
      points,
      excluded,
      initialBalance,
      defaultCount: included.filter((item) => item.usedDefault).length,
      months,
      monthlyPaymentTotal,
      allExcluded: false,
    };
  }, [activeDebts]);

  const openEditDebtItem = (debt: Debt) => {
    setSelectedDebt(null);
    setShowPaymentForm(false);
    setEditingDebt(debt);
    setShowDebtModal(true);
  };

  const handleSaveDebt = async (
    data: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => {
    if (editingDebt) {
      return onUpdateDebt(editingDebt.id, data);
    }

    return onAddDebt(data);
  };

  const openAddDebt = () => {
    setEditingDebt(null);
    setShowDebtModal(true);
  };

  const startPayment = (debt: Debt) => {
    setSelectedDebt(debt);
    setShowPaymentForm(true);
    setPaymentAmount('');
    setPaymentError('');
    setActionError('');
  };

  const openDebtDetails = (debt: Debt) => {
    setSelectedDebt(debt);
    setShowPaymentForm(false);
    setActionError('');
  };

  const getDebtProgress = (debt: Debt) => {
    const original = Math.max(0, Number(debt.original_amount) || 0);
    const balance = Math.max(0, Number(debt.outstanding_balance) || 0);
    const paid = Math.max(0, original - balance);
    return original > 0 ? Math.min(100, Math.max(0, (paid / original) * 100)) : 0;
  };

  const openEditDebt = () => {
    if (!selectedDebt) return;

    setEditingDebt(selectedDebt);
    setSelectedDebt(null);
    setShowPaymentForm(false);
    setShowDebtModal(true);
  };

  const handleDeleteDebt = async () => {
    if (!selectedDebt || savingAction) return;

    const confirmed = window.confirm(
      `Delete "${selectedDebt.name}" and its repayment history?`
    );

    if (!confirmed) return;

    setSavingAction(true);
    setActionError('');

    const success = await onDeleteDebt(selectedDebt.id);

    setSavingAction(false);

    if (success) {
      setSelectedDebt(null);
    } else {
      setActionError('Could not delete this debt. Please try again.');
    }
  };

  const handleAddPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    setPaymentError('');

    if (!selectedDebt) return;

    const amount = Number(paymentAmount);
    const balance = Number(selectedDebt.outstanding_balance);

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Enter a valid repayment amount.');
      return;
    }

    if (amount > balance) {
      setPaymentError('Repayment cannot exceed the remaining balance.');
      return;
    }

    setSavingPayment(true);

    const success = await onAddPayment({
      debt_id: selectedDebt.id,
      amount,
      payment_date: paymentDate,
      notes: paymentNotes.trim(),
    });

    setSavingPayment(false);

    if (success) {
      setShowPaymentForm(false);
      setPaymentAmount('');
      setPaymentNotes('');
      setSelectedDebt(null);
    } else {
      setPaymentError('Could not record repayment. Please try again.');
    }
  };

  const debtPayments = selectedDebt
    ? payments.filter((payment) => payment.debt_id === selectedDebt.id)
    : [];

  return (
    <div data-screen="debts" className="mino-screen min-h-full text-[var(--mino-ink)]">
      <header className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold tracking-[-.02em] text-[var(--mino-ink)]">Debts</h1>
        </div>
        <button type="button" onClick={openAddDebt} aria-label="Add debt" className="mino-primary-action mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition active:scale-95">
          <Plus size={19} aria-hidden="true" />
        </button>
      </header>

      {/* Portfolio overview */}
      <section className="glass-hero relative overflow-hidden rounded-[26px] p-5" aria-label="Debt portfolio overview">
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[var(--mino-muted)]">Total outstanding</p>

          </div>
          <p className="mt-2 text-[34px] font-bold leading-none tracking-[-.045em] tabular-nums text-[var(--mino-ink)]">{formatMoney(totalRemaining)}</p>
          <div className="mt-5 flex items-center justify-between gap-2 text-[10px] font-semibold text-[var(--mino-secondary)]">
            <span>Overall progress</span><span className="tabular-nums text-[var(--mino-accent)]">{overallProgress.toFixed(0)}% cleared</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/90 shadow-inner" role="progressbar" aria-label="Overall debt progress" aria-valuenow={Math.round(overallProgress)} aria-valuemin={0} aria-valuemax={100}>
            <div className="mino-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--mino-accent)] to-[var(--mino-accent)]" style={{ width: `${overallProgress}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] tabular-nums text-[var(--mino-muted)]">
            <span>{formatMoney(paidSoFar)} paid so far</span><span>of {formatMoney(totalOriginal)}</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <div className="px-0 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-[var(--mino-muted)]">Active debts</p>
              <p className="mt-1 text-[20px] font-bold tabular-nums text-[var(--mino-ink)]">{activeDebts.length}</p>
            </div>
            <div className="px-0 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-[var(--mino-muted)]">Monthly minimums</p>
              <p className="mt-1 truncate text-[16px] font-bold tabular-nums text-[var(--mino-ink)]">{formatMoney(activeDebts.reduce((sum, debt) => sum + Math.max(0, Number(debt.minimum_payment) || 0), 0))}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {activeDebts.length === 0 && debts.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mino-subtle)] px-3 py-1.5 text-[10px] font-semibold text-[var(--mino-income)]"><Check size={12} /> Debt-free</span>
            ) : payoffProjection.payoffDate ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mino-subtle)] px-3 py-1.5 text-[10px] font-semibold text-[var(--mino-accent)]"><CalendarDays size={12} /> Est. clear {payoffProjection.payoffDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
            ) : activeDebts.length > 0 ? (
              <span className="rounded-full bg-white/75 px-3 py-1.5 text-[10px] font-semibold text-[var(--mino-secondary)]">Add minimums for a payoff estimate</span>
            ) : null}
            {payoffProjection.excluded.length > 0 && <span className="text-[9px] text-[var(--mino-muted)]">{payoffProjection.excluded.length} {payoffProjection.excluded.length === 1 ? 'balance' : 'balances'} excluded from estimate</span>}
          </div>
        </div>
      </section>

      {loadError && (
        <section role="alert" className="glass-surface flex flex-col gap-3 rounded-2xl border border-[var(--mino-border)] bg-white p-4">
          <div className="flex items-start gap-2.5"><AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--mino-expense)]" aria-hidden="true" /><div className="min-w-0"><p className="text-sm font-semibold text-slate-900">Could not load debt records</p><p className="mt-1 text-xs leading-relaxed text-slate-600">Check your connection and try again. Your debt records have not been changed.</p></div></div>
          {onRetry && <button type="button" onClick={() => void onRetry()} disabled={loading} className="btn-tactile inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--mino-border)] bg-white px-4 text-sm font-semibold text-[var(--mino-secondary)] disabled:opacity-60">{loading ? 'Retrying…' : 'Try again'}</button>}
        </section>
      )}

      {loading && debts.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading debts"><div className="mino-skeleton h-52 rounded-[24px]" /><div className="mino-skeleton h-36 rounded-[22px]" /><div className="mino-skeleton h-24 rounded-[20px]" /></div>
      ) : debts.length === 0 ? (
        <section className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <h2 className="text-[15px] font-semibold text-[var(--mino-ink)]">No debts tracked yet</h2>
          <p className="mt-1 text-[12px] text-[var(--mino-secondary)]">Add a debt to start tracking repayment.</p>
          <button type="button" onClick={openAddDebt} className="mino-primary-action mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-[12px] font-semibold"><Plus size={14} /> Add debt</button>
        </section>
      ) : (
        <>
          {activeDebts.length > 1 && (
            <section className="space-y-2" aria-label="Payoff strategy">
              <div className="flex items-center justify-between px-1"><p className="mino-section-label">PAYOFF STRATEGY</p><span className="text-[10px] text-[var(--mino-muted)]">Choose your priority</span></div>
              <div className="grid grid-cols-2 gap-1 rounded-[16px] border border-[var(--mino-border)] bg-white p-1.5 shadow-[0_2px_9px_rgba(35,40,56,.035)]">
                <button type="button" aria-pressed={payoffOrder === 'avalanche'} onClick={() => { setPayoffOrder('avalanche'); setManualFocusDebtId(null); setExpandedQueueDebtId(null); }} className={`btn-tactile min-h-11 rounded-[12px] px-2 text-center ${payoffOrder === 'avalanche' ? 'bg-[var(--mino-subtle)] text-[var(--mino-accent)]' : 'text-[var(--mino-secondary)]'}`}><span className="block text-[11px] font-bold">Avalanche</span><span className="mt-0.5 block text-[9px] opacity-80">Highest interest first</span></button>
                <button type="button" aria-pressed={payoffOrder === 'snowball'} onClick={() => { setPayoffOrder('snowball'); setManualFocusDebtId(null); setExpandedQueueDebtId(null); }} className={`btn-tactile min-h-11 rounded-[12px] px-2 text-center ${payoffOrder === 'snowball' ? 'bg-[var(--mino-subtle)] text-[var(--mino-accent)]' : 'text-[var(--mino-secondary)]'}`}><span className="block text-[11px] font-bold">Snowball</span><span className="mt-0.5 block text-[9px] opacity-80">Smallest balance first</span></button>
              </div>
            </section>
          )}

          {focusDebt ? (() => {
            const TypeIcon = DEBT_TYPE_INFO[focusDebt.type]?.icon ?? Wallet;
            const progress = getDebtProgress(focusDebt);
            const balance = Math.max(0, Number(focusDebt.outstanding_balance) || 0);
            const original = Math.max(0, Number(focusDebt.original_amount) || 0);
            const interest = Number(focusDebt.interest_rate) || 0;
            const minimum = Number(focusDebt.minimum_payment) || 0;
            return <section className="space-y-2.5" aria-label="Priority debt">
              <div className="flex items-center justify-between px-1"><p className="mino-section-label">NEXT TO CLEAR</p><span className="rounded-full bg-[var(--mino-subtle)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.09em] text-[var(--mino-accent)]">Priority 01</span></div>
              <article className="overflow-hidden rounded-[24px] border border-[var(--mino-border)] bg-white p-5 shadow-[0_2px_6px_rgba(45,40,75,.04),0_14px_30px_rgba(95,83,135,.065)]">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[linear-gradient(145deg,var(--mino-subtle),var(--mino-subtle))] text-[var(--mino-accent)]"><TypeIcon size={20} /></span>
                  <div className="min-w-0 flex-1"><h2 className="truncate text-[16px] font-bold tracking-[-.02em] text-[var(--mino-ink)]">{focusDebt.name}</h2><p className="mt-0.5 text-[11px] text-[var(--mino-secondary)]">{DEBT_TYPE_INFO[focusDebt.type]?.label ?? 'Other'} · {interest > 0 ? `${interest}% APR` : 'Rate not added'}</p></div>
                  <button type="button" onClick={() => openDebtDetails(focusDebt)} aria-label={`View ${focusDebt.name} details`} className="btn-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--mino-subtle)] text-[var(--mino-secondary)]"><ChevronRight size={16} /></button>
                </div>
                <div className="mt-5 flex items-end justify-between gap-3">
                  <div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[var(--mino-muted)]">Remaining balance</p><p className="mt-1 text-[30px] font-bold leading-none tracking-[-.04em] tabular-nums text-[var(--mino-ink)]">{formatMoney(balance)}</p></div>
                  <div className="text-right"><p className="text-[9px] font-semibold uppercase tracking-[.1em] text-[var(--mino-muted)]">Original</p><p className="mt-1 text-[12px] font-semibold tabular-nums text-[var(--mino-secondary)]">{formatMoney(original)}</p></div>
                </div>
                <div className="mt-5"><div className="flex items-center justify-between text-[10px] font-semibold tabular-nums"><span className="text-[var(--mino-secondary)]">{progress.toFixed(0)}% cleared</span><span className="text-[var(--mino-muted)]">{formatMoney(Math.max(0, original - balance))} paid</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--mino-border)]"><div className="mino-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--mino-accent)] to-[var(--mino-accent)]" style={{ width: `${progress}%` }} /></div></div>
                <div className="mt-5 grid grid-cols-3 divide-x divide-[var(--mino-border)] border-t border-[var(--mino-border)] pt-4">
                  <div className="min-w-0 px-2 first:pl-0"><p className="text-[8px] font-bold uppercase tracking-[.12em] text-[var(--mino-muted)]">Interest</p>{interest > 0 ? <p className="mt-1 truncate text-[11px] font-bold text-[var(--mino-ink)]">{interest}%</p> : <button type="button" onClick={() => openEditDebtItem(focusDebt)} className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--mino-accent)]"><Plus size={10} /> Set</button>}</div>
                  <div className="min-w-0 px-2"><p className="text-[8px] font-bold uppercase tracking-[.12em] text-[var(--mino-muted)]">Monthly min.</p>{minimum > 0 ? <p className="mt-1 truncate text-[11px] font-bold tabular-nums text-[var(--mino-ink)]">{formatMoney(minimum)}</p> : <button type="button" onClick={() => openEditDebtItem(focusDebt)} className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--mino-accent)]"><Plus size={10} /> Set</button>}</div>
                  <div className="min-w-0 px-2 pr-0"><p className="text-[8px] font-bold uppercase tracking-[.12em] text-[var(--mino-muted)]">Due date</p>{focusDebt.due_date ? <p className="mt-1 truncate text-[10px] font-bold text-[var(--mino-ink)]">{focusDebt.due_date}</p> : <button type="button" onClick={() => openEditDebtItem(focusDebt)} className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--mino-accent)]"><Plus size={10} /> Set</button>}</div>
                </div>
                <div className="mt-5 grid grid-cols-[1fr_auto] items-center gap-2">
                  <button type="button" onClick={() => startPayment(focusDebt)} disabled={balance <= 0} className="mino-primary-action flex min-h-12 items-center justify-center gap-2 rounded-[14px] text-[12px] font-bold disabled:opacity-50"><TrendingDown size={16} /> Log payment</button>
                  <button type="button" onClick={() => openDebtDetails(focusDebt)} className="btn-tactile flex min-h-12 items-center gap-1.5 rounded-[14px] border border-[var(--mino-border)] bg-[var(--mino-bg)] px-3 text-[10px] font-semibold text-[var(--mino-secondary)]">Details <ChevronRight size={13} /></button>
                </div>
              </article>
            </section>;
          })() : (
            <section className="flex items-center gap-3 rounded-[20px] border border-[var(--mino-border)] bg-[var(--mino-subtle)] p-4"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[var(--mino-income)]"><CircleCheck size={21} /></span><div><p className="text-[13px] font-bold text-[var(--mino-secondary)]">All clear</p><p className="mt-0.5 text-[11px] text-[var(--mino-muted)]">Every tracked balance has been paid off.</p></div></section>
          )}

          {queueDebts.length > 0 && (
            <section className="space-y-2.5" aria-label="Remaining debt balances">
              <div className="flex items-end justify-between px-1"><div><p className="mino-section-label">YOUR BALANCES</p><h2 className="mt-0.5 text-[16px] font-semibold text-[var(--mino-ink)]">Up next</h2></div><span className="text-[10px] font-medium text-[var(--mino-muted)]">{queueDebts.length} remaining</span></div>
              <div className="overflow-hidden rounded-[22px] border border-[var(--mino-border)] bg-white shadow-[0_2px_8px_rgba(35,40,56,.035),0_12px_28px_rgba(90,82,122,.045)]">
                {queueDebts.map((debt, index) => {
                  const expanded = expandedQueueDebtId === debt.id;
                  const progress = getDebtProgress(debt);
                  const balance = Math.max(0, Number(debt.outstanding_balance) || 0);
                  const TypeIcon = DEBT_TYPE_INFO[debt.type]?.icon ?? Wallet;
                  return <div key={debt.id} className={index > 0 ? 'border-t border-[var(--mino-border)]' : ''}>
                    <button type="button" aria-expanded={expanded} onClick={() => setExpandedQueueDebtId(expanded ? null : debt.id)} className="btn-tactile flex min-h-[88px] w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-[var(--mino-bg)]">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--mino-subtle)] text-[var(--mino-secondary)]"><TypeIcon size={17} /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-bold text-[var(--mino-ink)]">{debt.name}</span><span className="mt-0.5 block text-[10px] text-[var(--mino-muted)]">{DEBT_TYPE_INFO[debt.type]?.label ?? 'Other'}</span><span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--mino-border)]"><span className="block h-full rounded-full bg-gradient-to-r from-[var(--mino-accent)] to-[var(--mino-accent)]" style={{ width: `${progress}%` }} /></span><span className="mt-1 block truncate text-[9px] text-[var(--mino-muted)]">{progress.toFixed(0)}% repaid · {Number(debt.interest_rate) || 0}% interest · min {Number(debt.minimum_payment) > 0 ? formatMoney(Number(debt.minimum_payment)) : 'Add minimum'}</span></span>
                      <span className="flex shrink-0 flex-col items-end gap-1"><span className="text-[13px] font-bold tabular-nums text-[var(--mino-ink)]">{formatMoney(balance)}</span><ChevronDown size={14} className={`text-[var(--mino-muted)] transition-transform ${expanded ? 'rotate-180' : ''}`} /></span>
                    </button>
                    <AnimatePresence initial={false}>{expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="flex flex-wrap items-center gap-2 border-t border-[var(--mino-border)] bg-[var(--mino-bg)] px-4 py-3"><button type="button" onClick={() => startPayment(debt)} className="btn-tactile rounded-xl border border-[var(--mino-border)] bg-white px-3 py-2 text-[10px] font-bold text-[var(--mino-accent)]">Log payment</button><button type="button" onClick={() => openDebtDetails(debt)} className="btn-tactile rounded-xl border border-[var(--mino-border)] bg-white px-3 py-2 text-[10px] font-bold text-[var(--mino-secondary)]">Details / Edit</button><button type="button" onClick={() => { setManualFocusDebtId(debt.id); setExpandedQueueDebtId(null); }} className="ml-auto px-2 py-2 text-[10px] font-bold text-[var(--mino-accent)]">Make priority</button></div></motion.div>}</AnimatePresence>
                  </div>;
                })}
              </div>
            </section>
          )}

          {paidOffDebts.length > 0 && (
            <section className="overflow-hidden rounded-[20px] border border-[var(--mino-border)] bg-white shadow-[0_2px_8px_rgba(35,40,56,.025)]" aria-label="Paid off debts">
              <button type="button" aria-expanded={paidOffExpanded} onClick={() => setPaidOffExpanded((open) => !open)} className="btn-tactile flex min-h-[58px] w-full items-center gap-3 px-4 py-3 text-left">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--mino-subtle)] text-[var(--mino-income)]"><Check size={15} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-[var(--mino-ink)]">Paid off</span><span className="mt-0.5 block text-[9px] text-[var(--mino-muted)]">{paidOffDebts.length} {paidOffDebts.length === 1 ? 'debt cleared' : 'debts cleared'}</span></span>
                <ChevronDown size={15} className={`text-[var(--mino-muted)] transition-transform ${paidOffExpanded ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>{paidOffExpanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="divide-y divide-[var(--mino-border)] border-t border-[var(--mino-border)] px-4">{paidOffDebts.map((debt) => <button key={debt.id} type="button" onClick={() => openDebtDetails(debt)} className="flex min-h-[52px] w-full items-center gap-2.5 text-left"><Check size={14} className="shrink-0 text-[var(--mino-income)]" /><span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[var(--mino-ink)]">{debt.name}</span><span className="text-[10px] font-semibold tabular-nums text-[var(--mino-secondary)]">{formatMoney(Number(debt.original_amount) || 0)} cleared</span><ChevronRight size={13} className="text-[#A1A1AA]" /></button>)}</div></motion.div>}</AnimatePresence>
            </section>
          )}
        </>
      )}

      {/* Debt detail modal */}
      <AnimatePresence>
        {selectedDebt && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-[#111111]/35 px-0 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-[5px] sm:items-center sm:px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedDebt(null);
                setShowPaymentForm(false);
                setActionError('');
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass-modal max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-12px)] w-full max-w-107.5 overflow-y-auto overscroll-contain rounded-t-4xl px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-5 text-slate-900 sm:rounded-4xl"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--mino-border)]  sm:hidden" />

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    {selectedDebt.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Debt details
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedDebt(null);
                    setShowPaymentForm(false);
                    setActionError('');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] "
                  aria-label="Close details"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="glass-surface mt-5 rounded-[20px] p-5 text-[var(--mino-ink)]">
                <p className="text-xs text-[var(--mino-secondary)]">
                  Remaining balance
                </p>

                <p className="mt-2 text-3xl font-semibold tabular-nums text-[var(--mino-ink)]">
                  {formatMoney(Number(selectedDebt.outstanding_balance))}
                </p>

                <p className="mt-3 text-xs text-[var(--mino-secondary)] tabular-nums">
                  Original: {formatMoney(Number(selectedDebt.original_amount))}
                </p>
              </div>

              {/* Payment form */}
              {showPaymentForm ? (
                <form onSubmit={handleAddPayment} className="mt-5 space-y-4">
                  <h3 className="text-sm font-semibold">
                    Record repayment
                  </h3>

                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Payment amount
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      max={selectedDebt.outstanding_balance}
                      step="any"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="Enter amount"
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none  "
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Payment date
                    </label>

                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none  "
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Notes
                    </label>

                    <input
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Optional note"
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none  "
                    />
                  </div>

                  {paymentError && (
                    <p className="text-xs text-[var(--mino-expense)]">
                      {paymentError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="mino-primary-action flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold disabled:opacity-50"
                  >
                    <Check size={16} />
                    {savingPayment ? 'Saving...' : 'Save payment'}
                  </button>
                </form>
              ) : (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-black/[0.035] p-3 ">
                      <p className="text-[11px] text-slate-500">
                        Interest rate
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedDebt.interest_rate}%
                      </p>
                    </div>

                    <div className="rounded-2xl bg-black/[0.035] p-3 ">
                      <p className="text-[11px] text-slate-500">
                        Minimum payment
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">
                        {formatMoney(Number(selectedDebt.minimum_payment))}
                      </p>
                    </div>
                  </div>

                  {selectedDebt.due_date && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={15} />
                      Due {selectedDebt.due_date}
                    </div>
                  )}

                  {selectedDebt.notes && (
                    <div className="mt-4 rounded-2xl bg-black/[0.035] p-3 text-sm ">
                      <p className="mb-1 text-[11px] text-slate-500">
                        Notes
                      </p>
                      {selectedDebt.notes}
                    </div>
                  )}

                  <div className="mt-5">
                    <h3 className="text-sm font-semibold">
                      Repayment history
                    </h3>

                    {debtPayments.length === 0 ? (
                      <p className="mt-3 text-xs text-slate-500">
                        No repayments recorded yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {debtPayments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between rounded-2xl bg-black/[0.035] p-3 "
                          >
                            <div>
                              <p className="text-xs font-medium">
                                Repayment
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                {payment.payment_date}
                              </p>
                            </div>

                            <p className="text-sm font-semibold text-[var(--mino-income)] tabular-nums">
                              −{formatMoney(Number(payment.amount))}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {actionError && (
                    <p className="mt-3 text-xs text-[var(--mino-expense)]">
                      {actionError}
                    </p>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPaymentForm(true);
                        setPaymentError('');
                      }}
                      disabled={Number(selectedDebt.outstanding_balance) <= 0}
                      className="mino-primary-action col-span-2 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-50"
                    >
                      <TrendingDown size={17} />
                      Record repayment
                    </button>

                    <button
                      type="button"
                      onClick={openEditDebt}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-black/[0.05] py-3 text-xs font-semibold "
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteDebt}
                      disabled={savingAction}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--mino-subtle)]0/10 py-3 text-xs font-semibold text-[var(--mino-expense)] disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit modal */}
      <DebtModal
        isOpen={showDebtModal}
        editingDebt={editingDebt}
        currencySymbol={currencySymbol}
        onClose={() => {
          setShowDebtModal(false);
          setEditingDebt(null);
        }}
        onSave={handleSaveDebt}
      />
    </div>
  );
}