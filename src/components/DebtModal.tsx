import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Landmark,
  Users,
  Wallet,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import type { Debt, DebtType } from '../types/debt';

interface DebtModalProps {
  isOpen: boolean;
  editingDebt: Debt | null;
  currencySymbol?: string;
  onClose: () => void;
  onSave: (
    debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => Promise<boolean>;
}

const DEBT_TYPES: {
  id: DebtType;
  label: string;
  description: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'credit_card',
    label: 'Credit card',
    description: 'Credit card balance',
    icon: CreditCard,
  },
  {
    id: 'personal_loan',
    label: 'Personal loan',
    description: 'Bank or financial loan',
    icon: Landmark,
  },
  {
    id: 'borrowed',
    label: 'Borrowed money',
    description: 'Friends or family',
    icon: Users,
  },
  {
    id: 'other',
    label: 'Other',
    description: 'Other outstanding debt',
    icon: Wallet,
  },
];

export function DebtModal({
  isOpen,
  editingDebt,
  currencySymbol = '',
  onClose,
  onSave,
}: DebtModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<DebtType>('credit_card');
  const [originalAmount, setOriginalAmount] = useState('');
  const [outstandingBalance, setOutstandingBalance] = useState('');
  const [interestRate, setInterestRate] = useState('0');
  const [minimumPayment, setMinimumPayment] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isEditing = Boolean(editingDebt);

  useEffect(() => {
    if (!isOpen) return;

    if (editingDebt) {
      setName(editingDebt.name);
      setType(editingDebt.type);
      setOriginalAmount(String(editingDebt.original_amount));
      setOutstandingBalance(String(editingDebt.outstanding_balance));
      setInterestRate(String(editingDebt.interest_rate));
      setMinimumPayment(String(editingDebt.minimum_payment));
      setDueDate(editingDebt.due_date ?? '');
      setNotes(editingDebt.notes ?? '');
    } else {
      setName('');
      setType('credit_card');
      setOriginalAmount('');
      setOutstandingBalance('');
      setInterestRate('0');
      setMinimumPayment('0');
      setDueDate('');
      setNotes('');
    }

    setError('');
    setSaving(false);
  }, [isOpen, editingDebt]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, saving, onClose]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const original = Number(originalAmount);
    const balance = Number(outstandingBalance);
    const interest = Number(interestRate);
    const minimum = Number(minimumPayment);

    if (!name.trim()) {
      setError('Please enter a debt name.');
      return;
    }

    if (!Number.isFinite(original) || original <= 0) {
      setError('Please enter a valid original amount.');
      return;
    }

    if (
      !Number.isFinite(balance) ||
      balance < 0 ||
      balance > original
    ) {
      setError('Outstanding balance must be between zero and the original amount.');
      return;
    }

    if (!Number.isFinite(interest) || interest < 0) {
      setError('Please enter a valid interest rate.');
      return;
    }

    if (!Number.isFinite(minimum) || minimum < 0) {
      setError('Please enter a valid minimum payment.');
      return;
    }

    setSaving(true);

    try {
      const success = await onSave({
        name: name.trim(),
        type,
        original_amount: original,
        outstanding_balance: balance,
        interest_rate: interest,
        minimum_payment: minimum,
        due_date: dueDate || null,
        notes: notes.trim(),
      });

      if (success) {
        onClose();
      } else {
        setError('Could not save this debt. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#29252B]/35 px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-[calc(env(safe-area-inset-bottom,0px)+12px)] backdrop-blur-[6px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="w-full max-w-107.5 min-h-0 flex flex-col rounded-4xl glass-transaction-modal text-[#29252B] dark:text-[#F5F2F8] overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 px-5 pt-3 pb-4">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#D8D2DA] dark:bg-white/20" />

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">
                    {isEditing ? 'Edit debt' : 'Add a debt'}
                  </h2>
                  <p className="mt-1 text-sm text-[#918995] dark:text-[#A9A2AE]">
                    Keep track of what you owe.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.045] transition hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:hover:bg-white/[0.14]"
                  aria-label="Close"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSave}
              className="transaction-modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y"
            >
              <div className="space-y-6 px-5 pb-6">
                {/* Debt name */}
                <section>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Debt name
                  </label>

                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Visa card, Personal loan"
                    maxLength={60}
                    className="w-full rounded-2xl border border-black/[0.06] bg-white/55 px-4 py-3.5 text-sm outline-none transition focus:border-[#A58BD6] dark:border-white/[0.08] dark:bg-white/[0.06]"
                  />
                </section>

                {/* Debt type */}
                <section>
                  <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Debt type
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    {DEBT_TYPES.map((item) => {
                      const Icon = item.icon;
                      const selected = type === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setType(item.id)}
                          className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                            selected
                              ? 'border-[#A58BD6] bg-[#A58BD6]/10'
                              : 'border-black/[0.06] bg-white/40 hover:bg-white/70 dark:border-white/[0.08] dark:bg-white/[0.04]'
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              selected
                                ? 'bg-[#A58BD6]/20 text-[#8465B8]'
                                : 'bg-black/[0.04] text-[#958C99] dark:bg-white/[0.08]'
                            }`}
                          >
                            <Icon size={17} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-semibold">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#958C99]">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Amounts */}
                <section>
                  <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Amount details
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-2 block text-xs text-[#958C99]">
                        Original amount
                      </label>
                      <div className="flex items-center rounded-2xl border border-black/[0.06] bg-white/55 px-3 dark:border-white/[0.08] dark:bg-white/[0.06]">
                        {currencySymbol && (
                          <span className="mr-1 text-sm text-[#958C99]">
                            {currencySymbol}
                          </span>
                        )}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={originalAmount}
                          onChange={(e) => setOriginalAmount(e.target.value)}
                          placeholder="0"
                          className="min-w-0 w-full bg-transparent py-3.5 text-sm outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-[#958C99]">
                        Remaining balance
                      </label>
                      <div className="flex items-center rounded-2xl border border-black/[0.06] bg-white/55 px-3 dark:border-white/[0.08] dark:bg-white/[0.06]">
                        {currencySymbol && (
                          <span className="mr-1 text-sm text-[#958C99]">
                            {currencySymbol}
                          </span>
                        )}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={outstandingBalance}
                          onChange={(e) => setOutstandingBalance(e.target.value)}
                          placeholder="0"
                          className="min-w-0 w-full bg-transparent py-3.5 text-sm outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Interest and minimum payment */}
                <section>
                  <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Repayment details
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-2 block text-xs text-[#958C99]">
                        Interest rate (% yearly)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={interestRate}
                        onChange={(e) => setInterestRate(e.target.value)}
                        placeholder="0"
                        className="w-full rounded-2xl border border-black/[0.06] bg-white/55 px-3 py-3.5 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.06]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-[#958C99]">
                        Minimum payment
                      </label>
                      <div className="flex items-center rounded-2xl border border-black/[0.06] bg-white/55 px-3 dark:border-white/[0.08] dark:bg-white/[0.06]">
                        {currencySymbol && (
                          <span className="mr-1 text-sm text-[#958C99]">
                            {currencySymbol}
                          </span>
                        )}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={minimumPayment}
                          onChange={(e) => setMinimumPayment(e.target.value)}
                          placeholder="0"
                          className="min-w-0 w-full bg-transparent py-3.5 text-sm outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Due date */}
                <section>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Payment due date
                  </label>

                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-2xl border border-black/[0.06] bg-white/55 px-4 py-3.5 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.06]"
                  />
                  <p className="mt-2 text-[11px] text-[#958C99]">
                    Optional. You can leave this empty.
                  </p>
                </section>

                {/* Notes */}
                <section>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#958C99]">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any additional details..."
                    rows={3}
                    maxLength={500}
                    className="w-full resize-none rounded-2xl border border-black/[0.06] bg-white/55 px-4 py-3.5 text-sm outline-none transition focus:border-[#A58BD6] dark:border-white/[0.08] dark:bg-white/[0.06]"
                  />
                </section>

                {/* Error */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-start gap-2 rounded-2xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400"
                    >
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Fixed footer */}
              <div className="transaction-modal-footer sticky bottom-0 border-t border-black/[0.05] bg-white/75 px-5 py-4 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#24212A]/85">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#A58BD6] to-[#8E9FD8] py-4 text-sm font-semibold text-white shadow-lg shadow-[#A58BD6]/20 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      {isEditing ? 'Save changes' : 'Add debt'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}