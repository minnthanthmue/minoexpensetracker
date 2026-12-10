import React, { useMemo, useState } from 'react';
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
  onBack: () => void;
  onAddDebt: (
    debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => Promise<boolean>;
  onUpdateDebt: (id: string, updates: Partial<Debt>) => Promise<boolean>;
  onDeleteDebt: (id: string) => Promise<boolean>;
  onAddPayment: (
    payment: Omit<DebtPayment, 'id' | 'user_id' | 'created_at'>
  ) => Promise<boolean>;
}

export function DebtsScreen({
  debts,
  payments,
  currencySymbol = '',
  loading = false,
  onBack,
  onAddDebt,
  onUpdateDebt,
  onDeleteDebt,
  onAddPayment,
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
    <div className="min-h-full space-y-6 pb-28 text-[#302A36] dark:text-[#F5F2F8]">
      <header className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full glass-surface text-[#514B55] focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:text-[#E5DFEA]"
        >
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Debts</h1>
          <p className="mt-0.5 text-xs text-[#89838D] dark:text-[#A9A2AE]">Track balances and repayments</p>
        </div>
      </header>

      {/* Debt-free planner */}
      <section className="overflow-hidden rounded-3xl border border-white/70 bg-white/65 p-5 shadow-[0_8px_30px_rgba(65,48,85,0.05)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-white/[0.055]">
        <button
          type="button"
          onClick={() => setShowPlanner(!showPlanner)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E9DDFB] text-[#8065AE] dark:bg-[#A58BD6]/20 dark:text-[#C8B5F0]">
              <Calculator size={19} />
            </div>

            <div>
              <h2 className="text-sm font-semibold">
                Debt-free planner
              </h2>
              <p className="mt-1 text-xs text-[#968D9A] dark:text-[#A9A2AE]">
                Estimate your repayment timeline
              </p>
            </div>
          </div>

          <ChevronRight
            size={19}
            className={`shrink-0 text-[#968D9A] transition-transform ${showPlanner ? 'rotate-90' : ''}`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {showPlanner && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-5 border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
                <label className="mb-2 block text-xs font-medium text-[#968D9A] dark:text-[#A9A2AE]">
                  How much can you pay every month?
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.06] bg-white/70 px-4 dark:border-white/[0.08] dark:bg-white/[0.06]">
                  {currencySymbol && (
                    <span className="mr-2 text-sm text-[#968D9A]">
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
                        <div className="rounded-2xl bg-[#F4EFFA] p-3 dark:bg-white/[0.05]">
                          <p className="text-[10px] text-[#968D9A]">
                            Estimated time
                          </p>
                          <p className="mt-1 text-lg font-semibold">
                            {repaymentPlan.estimated_months} months
                          </p>
                        </div>

                        <div className="rounded-2xl bg-[#F4EFFA] p-3 dark:bg-white/[0.05]">
                          <p className="text-[10px] text-[#968D9A]">
                            Total interest
                          </p>
                          <p className="mt-1 truncate text-lg font-semibold">
                            {formatMoney(repaymentPlan.total_interest)}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#E9F1FF] p-3 dark:bg-[#8E9FD8]/10">
                        <p className="text-xs text-[#6E7EA9] dark:text-[#B7C6F2]">
                          Estimated debt-free date
                        </p>

                        <p className="mt-1 text-base font-semibold text-[#566A9C] dark:text-[#D0D9F8]">
                          {new Date(
                            `${repaymentPlan.estimated_payoff_date}T00:00:00`
                          ).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'long',
                          })}
                        </p>
                      </div>

                      <p className="text-[10px] leading-relaxed text-[#968D9A] dark:text-[#A9A2AE]">
                        This is an estimate using a weighted average
                        interest rate across your debts. Actual results
                        may differ.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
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

      {/* Debt list */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Your debts</h2>
            <p className="mt-1 text-xs text-[#968D9A] dark:text-[#A9A2AE]">
              {debts.length} {debts.length === 1 ? 'record' : 'records'}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddDebt}
            aria-label="Add debt"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#A58BD6] to-[#8E9FD8] text-white shadow-md transition active:scale-95"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#F0ECF5] p-1 dark:bg-white/[0.06]" role="group" aria-label="Sort debts">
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
              className={`min-h-10 rounded-lg px-2 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                sortBy === value
                  ? 'border-2 border-[#C9B9E8] bg-white text-[#4B3B78] shadow-sm dark:bg-[#302B38] dark:text-[#D5C7F2]'
                  : 'text-[#716978] dark:text-[#B8B2BF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-52 animate-pulse rounded-3xl bg-black/[0.04] dark:bg-white/[0.05]"
              />
            ))}
          </div>
        ) : debts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8D0E0] bg-white/40 px-5 py-10 text-center dark:border-white/15 dark:bg-white/[0.025]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9DDFB] text-[#8065AE] dark:bg-[#A58BD6]/20 dark:text-[#C8B5F0]">
              <Plus size={24} />
            </div>

            <h3 className="mt-4 text-sm font-semibold">
              No debts added yet
            </h3>

            <p className="mx-auto mt-2 max-w-55 text-xs leading-relaxed text-[#968D9A] dark:text-[#A9A2AE]">
              Add your credit cards, loans, or borrowed money to start
              tracking your repayment progress.
            </p>

            <button
              type="button"
              onClick={openAddDebt}
              className="mt-5 rounded-2xl bg-gradient-to-r from-[#A58BD6] to-[#8E9FD8] px-5 py-3 text-xs font-semibold text-white"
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
            className="fixed inset-0 z-40 flex items-end justify-center bg-[#29252B]/35 px-0 backdrop-blur-[5px] sm:items-center sm:px-4"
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
              className="max-h-[88dvh] w-full max-w-107.5 overflow-y-auto rounded-t-4xl bg-[#FFFAF8] p-5 text-[#302A36] shadow-2xl dark:bg-[#24212A] dark:text-[#F5F2F8] sm:rounded-4xl"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#D8D2DA] dark:bg-white/20 sm:hidden" />

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    {selectedDebt.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#968D9A]">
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
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] dark:bg-white/[0.08]"
                  aria-label="Close details"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-5 rounded-3xl bg-gradient-to-br from-[#A58BD6] to-[#8E9FD8] p-5 text-white">
                <p className="text-xs text-white/75">
                  Remaining balance
                </p>

                <p className="mt-2 text-3xl font-semibold">
                  {formatMoney(Number(selectedDebt.outstanding_balance))}
                </p>

                <p className="mt-3 text-xs text-white/75">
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
                    <label className="mb-2 block text-xs text-[#968D9A]">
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
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.06]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-[#968D9A]">
                      Payment date
                    </label>

                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.06]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-[#968D9A]">
                      Notes
                    </label>

                    <input
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Optional note"
                      className="w-full rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.06]"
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
                      className="flex-1 rounded-2xl bg-black/[0.05] py-3 text-sm font-medium dark:bg-white/[0.08]"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={savingPayment}
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#A58BD6] to-[#8E9FD8] py-3 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      <Check size={16} />
                      {savingPayment ? 'Saving...' : 'Save payment'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-black/[0.035] p-3 dark:bg-white/[0.05]">
                      <p className="text-[10px] text-[#968D9A]">
                        Interest rate
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedDebt.interest_rate}%
                      </p>
                    </div>

                    <div className="rounded-2xl bg-black/[0.035] p-3 dark:bg-white/[0.05]">
                      <p className="text-[10px] text-[#968D9A]">
                        Minimum payment
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatMoney(Number(selectedDebt.minimum_payment))}
                      </p>
                    </div>
                  </div>

                  {selectedDebt.due_date && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-[#968D9A]">
                      <CalendarDays size={15} />
                      Due {selectedDebt.due_date}
                    </div>
                  )}

                  {selectedDebt.notes && (
                    <div className="mt-4 rounded-2xl bg-black/[0.035] p-3 text-sm dark:bg-white/[0.05]">
                      <p className="mb-1 text-[10px] text-[#968D9A]">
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
                      <p className="mt-3 text-xs text-[#968D9A]">
                        No repayments recorded yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {debtPayments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between rounded-2xl bg-black/[0.035] p-3 dark:bg-white/[0.05]"
                          >
                            <div>
                              <p className="text-xs font-medium">
                                Repayment
                              </p>
                              <p className="mt-1 text-[10px] text-[#968D9A]">
                                {payment.payment_date}
                              </p>
                            </div>

                            <p className="text-sm font-semibold text-[#789B83]">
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
                      className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#A58BD6] to-[#8E9FD8] py-3.5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      <TrendingDown size={17} />
                      Record repayment
                    </button>

                    <button
                      type="button"
                      onClick={openEditDebt}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-black/[0.05] py-3 text-xs font-semibold dark:bg-white/[0.08]"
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