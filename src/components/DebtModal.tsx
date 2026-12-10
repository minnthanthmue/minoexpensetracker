import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, AlertCircle, Check } from 'lucide-react';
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

const DEBT_TYPES: { value: DebtType; label: string }[] = [
  { value: 'credit_card', label: 'Credit card' },
  { value: 'personal_loan', label: 'Personal loan' },
  { value: 'borrowed', label: 'Borrowed money' },
  { value: 'other', label: 'Other' },
];

const formatNumberInput = (value: string) => {
  if (!value) return '';
  const [whole, decimal] = value.split('.');
  const formattedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal !== undefined ? `${formattedWhole}.${decimal}` : formattedWhole;
};

const cleanNumberInput = (value: string, allowDecimal = false) => {
  const cleaned = value.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');
  if (!allowDecimal) return cleaned;
  const [whole, ...rest] = cleaned.split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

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
  const [interestRate, setInterestRate] = useState('');
  const [minimumPayment, setMinimumPayment] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingDebt) {
      setName(editingDebt.name ?? '');
      setType(editingDebt.type);
      setOriginalAmount(String(editingDebt.original_amount ?? ''));
      setOutstandingBalance(
        String(editingDebt.outstanding_balance ?? '')
      );
      setInterestRate(editingDebt.interest_rate ? String(editingDebt.interest_rate) : '');
      setMinimumPayment(editingDebt.minimum_payment ? String(editingDebt.minimum_payment) : '');
      setDueDate(editingDebt.due_date ?? '');
      setNotes(editingDebt.notes ?? '');
    } else {
      setName('');
      setType('credit_card');
      setOriginalAmount('');
      setOutstandingBalance('');
      setInterestRate('');
      setMinimumPayment('');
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

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, saving, onClose]);

  const formatCurrency = (value: string) => {
    if (!value) return '';

    return `${currencySymbol}${value}`;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setError('');

    const cleanName = name.trim();
    const original = Number(originalAmount.replace(/,/g, ''));
    const balance = Number(outstandingBalance.replace(/,/g, ''));
    const interest = Number(interestRate.replace(/,/g, ''));
    const minimum = Number(minimumPayment.replace(/,/g, ''));

    if (!cleanName) {
      setError('Please enter a debt name.');
      return;
    }

    if (!Number.isFinite(original) || original <= 0) {
      setError('Please enter a valid original amount.');
      return;
    }

    if (!Number.isFinite(balance) || balance < 0 || balance > original) {
      setError(
        'Outstanding balance must be between zero and the original amount.'
      );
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
        name: cleanName,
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

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-black/40 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              onClose();
            }
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="debt-modal-title"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="debt-modal-card flex max-h-[calc(100dvh-env(safe-area-inset-top,0px))] min-h-0 w-full max-w-[430px] flex-col overflow-hidden rounded-t-4xl border border-white/80 bg-[#FFFAF8] text-[#302A36] shadow-2xl dark:border-white/10 dark:bg-[#24212A] dark:text-[#F5F2F8] sm:rounded-4xl"
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => {
              (event.currentTarget as HTMLDivElement).dataset.touchY = String(event.touches[0]?.clientY ?? 0);
            }}
            onTouchEnd={(event) => {
              const start = Number((event.currentTarget as HTMLDivElement).dataset.touchY ?? 0);
              const end = event.changedTouches[0]?.clientY ?? start;
              if (end - start > 120 && !saving) onClose();
            }}
          >
            <div className="flex shrink-0 justify-center pb-2 pt-3" aria-hidden="true">
              <div className="h-1 w-9 rounded-full bg-[#29252B]/20 dark:bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-1">
              <div>
                <h2
                  id="debt-modal-title"
                  className="text-xl font-semibold"
                >
                  {editingDebt ? 'Edit debt' : 'Add debt'}
                </h2>

                <p className="mt-1 text-xs text-[#968D9A] dark:text-[#A9A2AE]">
                  Keep track of what you owe.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                aria-label="Close modal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/[0.05] transition hover:bg-black/10 disabled:opacity-50 dark:bg-white/[0.08]"
              >
                <X size={19} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="debt-modal-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">
              {/* Debt name */}
              <div>
                <label
                  htmlFor="debt-name"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Debt name
                </label>

                <input
                  id="debt-name"
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Credit card, Student loan"
                  className="w-full rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 py-3.5 text-sm outline-none transition focus:border-[#A58BD6] focus:ring-2 focus:ring-[#A58BD6]/15 dark:border-white/[0.09] dark:bg-white/[0.05]"
                />
              </div>

              {/* Debt type */}
              <div>
                <label
                  htmlFor="debt-type"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Debt type
                </label>

                <div className="relative">
                  <select
                    id="debt-type"
                    value={type}
                    onChange={(event) =>
                      setType(event.target.value as DebtType)
                    }
                    className="w-full appearance-none rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 py-3.5 pr-10 text-sm outline-none transition focus:border-[#A58BD6] dark:border-white/[0.09] dark:bg-[#302B38]"
                  >
                    {DEBT_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#968D9A]"
                  />
                </div>
              </div>

              {/* Original amount */}
              <div>
                <label
                  htmlFor="original-amount"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Original amount
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 focus-within:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]">
                  {currencySymbol && (
                    <span className="mr-2 text-sm text-[#968D9A]">
                      {currencySymbol}
                    </span>
                  )}

                  <input
                    id="original-amount"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formatNumberInput(originalAmount)}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => {
                      const next = cleanNumberInput(event.target.value);
                      setOriginalAmount(next);
                      if (!editingDebt) setOutstandingBalance(next);
                    }}
                    placeholder="0"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              {/* Outstanding balance */}
              <div>
                <label
                  htmlFor="outstanding-balance"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Remaining balance
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 focus-within:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]">
                  {currencySymbol && (
                    <span className="mr-2 text-sm text-[#968D9A]">
                      {currencySymbol}
                    </span>
                  )}

                  <input
                    id="outstanding-balance"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formatNumberInput(outstandingBalance)}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => setOutstandingBalance(cleanNumberInput(event.target.value))}
                    placeholder="0"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                </div>

                <p className="mt-1.5 text-[10px] text-[#968D9A]">
                  The amount you still need to repay.
                </p>
              </div>

              {/* Interest rate */}
              <div>
                <label
                  htmlFor="interest-rate"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Annual interest rate
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 focus-within:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]">
                  <input
                    id="interest-rate"
                    type="text"
                    inputMode="decimal"
                    value={formatNumberInput(interestRate)}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => setInterestRate(cleanNumberInput(event.target.value, true))}
                    placeholder="0"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />

                  <span className="text-sm text-[#968D9A]">%</span>
                </div>
              </div>

              {/* Minimum payment */}
              <div>
                <label
                  htmlFor="minimum-payment"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Minimum monthly payment
                </label>

                <div className="flex items-center rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 focus-within:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]">
                  {currencySymbol && (
                    <span className="mr-2 text-sm text-[#968D9A]">
                      {currencySymbol}
                    </span>
                  )}

                  <input
                    id="minimum-payment"
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(minimumPayment)}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => setMinimumPayment(cleanNumberInput(event.target.value))}
                    placeholder="0"
                    className="w-full bg-transparent py-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              {/* Due date */}
              <div>
                <label
                  htmlFor="debt-due-date"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Payment due date
                </label>

                <input
                  id="debt-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="box-border w-full min-w-0 max-w-full appearance-none rounded-xl border border-black/[0.07] bg-[#FAF8FC] px-3.5 py-3.5 text-sm outline-none transition focus:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]"
                />
              </div>

              {/* Notes */}
              <div>
                <label
                  htmlFor="debt-notes"
                  className="mb-2 block text-xs font-medium text-[#716978] dark:text-[#C3BBCB]"
                >
                  Notes
                </label>

                <textarea
                  id="debt-notes"
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Add any additional details..."
                  className="w-full resize-none rounded-2xl border border-black/[0.07] bg-[#FAF8FC] px-4 py-3.5 text-sm outline-none transition focus:border-[#A58BD6] dark:border-white/[0.09] dark:bg-white/[0.05]"
                />
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl bg-red-500/10 p-3 text-xs text-red-500"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Actions */}
              <div className="sticky bottom-0 -mx-5 flex flex-col gap-2 border-t border-[#29252B]/[0.07] bg-[#FFFAF8]/95 px-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#24212A]/95">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="min-h-11 w-full rounded-xl bg-black/[0.05] text-sm font-medium transition hover:bg-black/10 disabled:opacity-50 dark:bg-white/[0.08]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] text-sm font-semibold text-[#4B3B78] shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:from-[#EABFD0]/35 dark:via-[#C9B9E8]/35 dark:to-[#BBD3F0]/35 dark:text-[#F5F2F8]"
                >
                  {saving ? (
                    'Saving...'
                  ) : (
                    <>
                      <Check size={17} />
                      {saving ? 'Saving…' : editingDebt ? 'Save debt' : 'Save debt'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}