import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  ArrowLeft,
  ChevronRight,
  TrendingDown,
  CalendarDays,
  Calculator,
  Trash2,
  Pencil,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import type { Debt, DebtPayment } from '../types/debt';
import { DebtCard } from './DebtCard';
import { DebtModal } from './DebtModal';
import { calculateCombinedDebtPlan } from '../utils/debtCalculator';

interface DebtsScreenProps {
  debts: Debt[];
  payments: DebtPayment[];
  currencySymbol?: string;
  loading?: boolean;
  loadError?: string | null;
  onRetry?: () => void | Promise<void>;
  onBack: () => void;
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
  onBack,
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

  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [showPlanner, setShowPlanner] = useState(false);
  const [actionError, setActionError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [sortBy, setSortBy] = useState<'interest' | 'balance' | 'due'>('interest');

  useEffect(() => {
    onOverlayOpenChange?.(showDebtModal || Boolean(selectedDebt));
  }, [showDebtModal, selectedDebt, onOverlayOpenChange]);

  const activeDebts = debts.filter(
    (debt) => Number(debt.outstanding_balance) > 0
  );

  const sortedDebts = useMemo(() => {
    const copy = [...debts];
    if (sortBy === 'interest') {
      return copy.sort((a, b) => (Number(b.interest_rate) || 0) - (Number(a.interest_rate) || 0));
    }
    if (sortBy === 'balance') {
      return copy.sort((a, b) => (Number(b.outstanding_balance) || 0) - (Number(a.outstanding_balance) || 0));
    }
    return copy.sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
  }, [debts, sortBy]);

  const highestInterestDebtId = useMemo(() => {
    const candidates = activeDebts.filter((debt) => Number(debt.interest_rate) > 0);
    return candidates.sort((a, b) => Number(b.interest_rate) - Number(a.interest_rate))[0]?.id ?? null;
  }, [activeDebts]);

  const formatMoney = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 2,
    }).format(value)}`;

  const repaymentPlan = useMemo(() => {
    if (!monthlyBudget || Number(monthlyBudget) <= 0) return null;

    return calculateCombinedDebtPlan(debts, Number(monthlyBudget));
  }, [debts, monthlyBudget]);

  const payoffProjection = useMemo(() => {
    const active = debts
      .filter((debt) => Number(debt.outstanding_balance) > 0)
      .map((debt) => ({
        debt,
        balance: Math.max(0, Number(debt.outstanding_balance) || 0),
        annualRate: Math.max(0, Number(debt.interest_rate) || 0),
        payment: Number(debt.minimum_payment) > 0 ? Number(debt.minimum_payment) : Number(monthlyBudget) || 0,
        usedDefault: !(Number(debt.minimum_payment) > 0),
      }));
    const excluded: string[] = [];
    const included = active.filter((item) => {
      if (!Number.isFinite(item.payment) || item.payment <= 0) {
        excluded.push(`${item.debt.name} — no minimum payment set`);
        return false;
      }
      const monthlyInterest = item.balance * (item.annualRate / 100 / 12);
      if (item.payment <= monthlyInterest) {
        excluded.push(`${item.debt.name} — payment does not cover monthly interest`);
        return false;
      }
      return true;
    });

    const initialBalance = included.reduce((sum, item) => sum + item.balance, 0);
    if (!included.length) {
      return { payoffDate: null as Date | null, points: [] as number[], excluded, initialBalance, defaultCount: 0, months: 0 };
    }

    const balances = included.map((item) => ({ ...item }));
    const points = [initialBalance];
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
      included.forEach((item) => excluded.push(`${item.debt.name} — payoff exceeds the 100-year estimate`));
      return { payoffDate: null as Date | null, points: [], excluded, initialBalance, defaultCount: included.filter((item) => item.usedDefault).length, months };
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
    };
  }, [debts, monthlyBudget]);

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

  const openEditDebt = () => {
    if (!selectedDebt) return;

    setEditingDebt(selectedDebt);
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
    <div className="min-h-full space-y-5 text-slate-900 ">
      <header className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full glass-surface text-[#514B55] focus-visible:outline-2 focus-visible:outline-[#C9B9E8] "
        >
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Debts</h1>
          <p className="mt-0.5 text-xs text-slate-500 ">Track balances and repayments</p>
        </div>
      </header>

      {loadError && (
        <section
          role="alert"
          className="glass-surface flex flex-col gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/60 p-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">Could not load debt records</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">Check your connection and try again. Your debt records have not been changed.</p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={() => void onRetry()}
              disabled={loading}
              className="btn-tactile inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-rose-200 bg-white/80 px-4 text-sm font-semibold text-rose-700 transition hover:bg-white disabled:opacity-60"
            >
              {loading ? 'Retrying…' : 'Try again'}
            </button>
          )}
        </section>
      )}

      {/* Debt-free planner */}
      <section className="glass-panel overflow-hidden rounded-3xl p-5">
        <button
          type="button"
          onClick={() => setShowPlanner((current) => !current)}
          aria-expanded={showPlanner}
          aria-controls="debt-planner-content"
          className="flex min-h-11 w-full items-center justify-between rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8D78BA]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E9DDFB] text-[#8065AE]  ">
              <Calculator size={19} />
            </div>

            <div>
              <h2 className="text-sm font-semibold">
                Debt-free planner
              </h2>
              <p className="mt-1 text-xs text-slate-500 ">
                Estimate your repayment timeline
              </p>
            </div>
          </div>

          <ChevronRight
            size={19}
            className={`shrink-0 text-slate-500 transition-transform ${showPlanner ? 'rotate-90' : ''}`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {showPlanner && (
            <motion.div
              id="debt-planner-content"
              role="region"
              aria-label="Debt-free planner inputs"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-5 border-t border-black/[0.06] pt-5 ">
                <label className="mb-2 block text-xs font-medium text-slate-500 ">
                  Default monthly amount per debt without a minimum payment
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.06] bg-white/70 px-4  ">
                  {currencySymbol && (
                    <span className="mr-2 text-sm text-slate-500">
                      {currencySymbol}
                    </span>
                  )}

                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                    placeholder="Enter monthly amount"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                </div>

                {monthlyBudget && Number(monthlyBudget) > 0 && (
                  repaymentPlan ? (
                    <div className="mt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-2xl bg-[#F4EFFA] p-3 ">
                          <p className="text-[11px] text-slate-500">
                            Estimated time
                          </p>
                          <p className="mt-1 text-lg font-semibold">
                            {repaymentPlan.estimated_months} months
                          </p>
                        </div>

                        <div className="rounded-2xl bg-[#F4EFFA] p-3 ">
                          <p className="text-[11px] text-slate-500">
                            Total interest
                          </p>
                          <p className="mt-1 truncate text-lg font-semibold tabular-nums">
                            {formatMoney(repaymentPlan.total_interest)}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#E9F1FF] p-3 ">
                        <p className="text-xs text-[#6E7EA9] ">
                          Estimated debt-free date
                        </p>

                        <p className="mt-1 text-base font-semibold text-[#566A9C] ">
                          {new Date(
                            `${repaymentPlan.estimated_payoff_date}T00:00:00`
                          ).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'long',
                          })}
                        </p>
                      </div>

                      <p className="text-[11px] leading-relaxed text-slate-500 ">
                        This is an estimate using a weighted average
                        interest rate across your debts. Actual results
                        may differ.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-700 ">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      Your monthly payment may be too low to cover the
                      estimated interest. Try a higher amount.
                    </div>
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Debt payoff projection based on each minimum payment */}
      <section className="glass-panel rounded-3xl p-4 space-y-3" aria-label="Debt payoff projection">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Payoff projection</h2>
            <p className="mt-1 text-xs text-slate-500">Estimated from minimum payments and your default amount</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9DDFB] text-[#8065AE]"><TrendingDown size={17} aria-hidden="true" /></div>
        </div>
        {activeDebts.length === 0 ? (
          <p className="rounded-2xl bg-white/55 px-3 py-4 text-xs text-slate-600">Add an active debt to see your estimated payoff timeline.</p>
        ) : payoffProjection.payoffDate ? (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-[#EEE9FA]/90 to-[#E5F0FC]/85 p-4">
              <p className="text-[11px] font-medium text-slate-600">{payoffProjection.excluded.length > 0 ? 'Included debts debt-free by' : 'Debt-free by'}</p>
              <p className="mt-1 text-[25px] font-semibold tracking-tight text-[#514178]">
                {payoffProjection.payoffDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                {payoffProjection.months} {payoffProjection.months === 1 ? 'month' : 'months'} · starting balance {formatMoney(payoffProjection.initialBalance)}
              </p>
            </div>
            <svg viewBox="0 0 320 116" role="img" aria-label="Projected total debt balance declining to zero" className="block w-full overflow-visible">
              {[0, 0.5, 1].map((fraction) => <line key={fraction} x1="10" x2="310" y1={12 + fraction * 80} y2={12 + fraction * 80} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 5" />)}
              <polyline
                fill="none"
                stroke="#9B83D5"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={payoffProjection.points.map((balance, index) => {
                  const x = 10 + (index / Math.max(1, payoffProjection.points.length - 1)) * 300;
                  const y = 12 + (1 - balance / Math.max(1, payoffProjection.initialBalance)) * 80;
                  return `${x},${y}`;
                }).filter((_, index) => index === 0 || index === payoffProjection.points.length - 1 || index % Math.max(1, Math.floor(payoffProjection.points.length / 12)) === 0).join(' ')}
              />
              <text x="10" y="108" fill="currentColor" opacity="0.62" fontSize="10">Today</text>
              <text x="310" y="108" textAnchor="end" fill="currentColor" opacity="0.62" fontSize="10">Debt-free</text>
            </svg>
            {payoffProjection.defaultCount > 0 && <p className="text-[11px] text-slate-600">Default monthly amount applied separately to {payoffProjection.defaultCount} debt{payoffProjection.defaultCount === 1 ? '' : 's'} without a minimum payment.</p>}
          </>
        ) : (
          <div className="rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-800">
            Set a default monthly amount in Debt-free planner, or add minimum payments to your debts, to calculate a payoff date.
          </div>
        )}
        {payoffProjection.excluded.length > 0 && (
          <div className="space-y-1 border-t border-black/[0.06] pt-2">
            {payoffProjection.excluded.map((note) => <p key={note} className="text-[11px] leading-relaxed text-slate-600">{note}</p>)}
          </div>
        )}
      </section>

      {/* Debt list */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Your debts</h2>
            <p className="mt-1 text-xs text-slate-500 ">
              {debts.length} {debts.length === 1 ? 'record' : 'records'}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddDebt}
            aria-label="Add debt"
            className="mino-primary-action flex min-h-11 min-w-11 items-center justify-center rounded-xl transition active:scale-95"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#F0ECF5] p-1 " role="group" aria-label="Sort debts">
          {([
            ['interest', 'Interest'],
            ['balance', 'Balance'],
            ['due', 'Due date'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSortBy(value)}
              aria-pressed={sortBy === value}
              className={`min-h-11 rounded-lg px-2 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                sortBy === value
                  ? 'border-2 border-[#C9B9E8] bg-white text-[#4B3B78] shadow-sm  '
                  : 'text-slate-600 '
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3" role="status" aria-live="polite" aria-label="Loading debts">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-52 animate-pulse rounded-3xl bg-black/[0.04] "
              />
            ))}
          </div>
        ) : debts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8D0E0] bg-white/40 px-5 py-10 text-center  ">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9DDFB] text-[#8065AE]  ">
              <Plus size={24} />
            </div>

            <h3 className="mt-4 text-sm font-semibold">
              No debts added yet
            </h3>

            <p className="mx-auto mt-2 max-w-55 text-xs leading-relaxed text-slate-500 ">
              Add your credit cards, loans, or borrowed money to start
              tracking your repayment progress.
            </p>

            <button
              type="button"
              onClick={openAddDebt}
              className="mino-primary-action mt-5 rounded-2xl px-5 py-3 text-xs font-semibold"
            >
              Add your first debt
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedDebts.map((debt) => (
              <DebtCard
                key={debt.id}
                debt={debt}
                currencySymbol={currencySymbol}
                highestInterest={sortBy === 'interest' && debt.id === highestInterestDebtId}
                onClick={(item) => {
                  setEditingDebt(item);
                  setShowDebtModal(true);
                }}
                onLogPayment={(item) => {
                  setSelectedDebt(item);
                  setShowPaymentForm(true);
                  setPaymentAmount('');
                  setPaymentError('');
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Debt detail modal */}
      <AnimatePresence>
        {selectedDebt && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-[#29252B]/35 px-0 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-[5px] sm:items-center sm:px-4"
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
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#D8D2DA]  sm:hidden" />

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

              <div className="mt-5 rounded-3xl bg-gradient-to-br from-[#A58BD6] to-[#8E9FD8] p-5 text-white">
                <p className="text-xs text-white/75">
                  Remaining balance
                </p>

                <p className="mt-2 text-3xl font-semibold tabular-nums">
                  {formatMoney(Number(selectedDebt.outstanding_balance))}
                </p>

                <p className="mt-3 text-xs text-white/75 tabular-nums">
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
                    <p className="text-xs text-red-500">
                      {paymentError}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPaymentForm(false)}
                      className="flex-1 rounded-2xl bg-black/[0.05] py-3 text-sm font-medium "
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={savingPayment}
                      className="mino-primary-action flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold disabled:opacity-50"
                    >
                      <Check size={16} />
                      {savingPayment ? 'Saving...' : 'Save payment'}
                    </button>
                  </div>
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

                            <p className="text-sm font-semibold text-emerald-600 tabular-nums">
                              −{formatMoney(Number(payment.amount))}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {actionError && (
                    <p className="mt-3 text-xs text-red-500">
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
                      className="flex items-center justify-center gap-2 rounded-2xl bg-red-500/10 py-3 text-xs font-semibold text-red-500 disabled:opacity-50"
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