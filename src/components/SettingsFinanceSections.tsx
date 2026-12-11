import React, { useEffect, useMemo, useState } from 'react';
import {
  MinoCheckIcon,
  MinoChevronLeftIcon,
  MinoChevronRightIcon,
  MinoCloseIcon,
  MinoEditIcon,
  MinoPauseIcon,
  MinoPlayIcon,
  MinoPlusIcon,
  MinoTrashIcon,
} from './MinoIcons';
import { AnimatePresence, motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  DateFormatPreference,
  MonthlyBudget,
  PaymentMethodItem,
  RecurringTransaction,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';
import type { RecurringInput } from '../hooks/useMinoStore';
import {
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getCurrentLocalMonth,
  getCurrencyMeta,
  getTodayLocalDate,
  roundCurrencyAmount,
  shiftMonth,
} from '../utils/format';
import { computeMonthlyBudgetSnapshot } from '../utils/recurring';
import { CategoryBadge } from './CategoryIcon';
import { PaymentMethodLogo } from './PaymentMethodLogo';

/* ============================================================================
 * 1. Monthly Budget
 * ========================================================================== */

interface BudgetManagerSectionProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: MonthlyBudget[];
  fallbackMonthlyBudget: number | null;
  currency: CurrencyCode;
  dateFormat: DateFormatPreference;
  onUpsertMonthlyBudget: (
    month: string,
    overallLimit: number | null,
    categoryLimits?: Record<string, number>,
    alsoSetAsDefault?: boolean
  ) => void;
  onDeleteMonthlyBudget: (month: string) => void;
}

export const BudgetManagerSection: React.FC<BudgetManagerSectionProps> = ({
  transactions,
  categories,
  budgets,
  fallbackMonthlyBudget,
  currency,
  dateFormat,
  onUpsertMonthlyBudget,
  onDeleteMonthlyBudget,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentLocalMonth());
  const currencyMeta = getCurrencyMeta(currency);

  const snapshot = useMemo(
    () =>
      computeMonthlyBudgetSnapshot({
        month: selectedMonth,
        transactions,
        categories,
        budgets,
        fallbackOverallBudget: fallbackMonthlyBudget,
      }),
    [selectedMonth, transactions, categories, budgets, fallbackMonthlyBudget]
  );

  const [overallInput, setOverallInput] = useState(
    snapshot.overallLimit !== null ? String(snapshot.overallLimit) : ''
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setOverallInput(snapshot.overallLimit !== null ? String(snapshot.overallLimit) : '');
  }, [snapshot.overallLimit, selectedMonth]);

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const isCurrentOrFuture = selectedMonth >= getCurrentLocalMonth();
    const trimmed = overallInput.trim();
    if (!trimmed) {
      onUpsertMonthlyBudget(selectedMonth, null, undefined, isCurrentOrFuture);
      setFeedback('Removed');
      setTimeout(() => setFeedback(null), 1800);
      return;
    }
    const parsed = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFeedback('Invalid amount');
      return;
    }
    const rounded = roundCurrencyAmount(parsed, currency);
    onUpsertMonthlyBudget(selectedMonth, rounded, undefined, isCurrentOrFuture);
    setFeedback('Saved');
    setTimeout(() => setFeedback(null), 1800);
  };

  return (
    <section aria-label="Monthly budget" className="glass-surface rounded-[26px] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]">
          Monthly budget
        </h2>

        <div className="inline-flex items-center gap-1 rounded-xl bg-white/70 dark:bg-white/[0.05] border border-white/80 dark:border-white/[0.08] px-1">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
            aria-label="Previous month"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6D6771] dark:text-[#A29CA8]"
          >
            <MinoChevronLeftIcon className="w-4 h-4" strokeWidth={1.85} />
          </button>
          <span className="text-xs font-medium text-[#29252B] dark:text-[#F5F2F8] min-w-[92px] text-center">
            {formatMonthLabel(selectedMonth, dateFormat, currency)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
            aria-label="Next month"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6D6771] dark:text-[#A29CA8]"
          >
            <MinoChevronRightIcon className="w-4 h-4" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {snapshot.overallLimit !== null && snapshot.remaining !== null && (
        <div className="glass-subtle rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[#29252B] dark:text-[#F5F2F8]">
              {formatMoney(snapshot.totalSpent, currency)} / {formatMoney(snapshot.overallLimit, currency)}
            </span>
            <span
              className={`font-semibold ${
                snapshot.status === 'exceeded'
                  ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                  : 'text-[#4B3B78] dark:text-[#D5C7F2]'
              }`}
            >
              {snapshot.remaining < 0
                ? `${formatMoney(Math.abs(snapshot.remaining), currency)} over`
                : `${formatMoney(snapshot.remaining, currency)} left`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/80 dark:bg-white/[0.08] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                snapshot.status === 'exceeded'
                  ? 'bg-[#D47B9C]'
                  : 'bg-gradient-to-r from-[#EABFD0] via-[#C9B9E8] to-[#BBD3F0]'
              }`}
              style={{ width: `${Math.min(100, Math.round(snapshot.ratio * 100))}%` }}
            />
          </div>
        </div>
      )}

      <form onSubmit={handleSaveOverall} className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#6D6771] dark:text-[#A29CA8]">
              {currencyMeta.symbol}
            </span>
            <input
              id="budget-overall-input"
              aria-label="Monthly budget limit"
              type="number"
              inputMode="decimal"
              step={currencyMeta.decimals === 0 ? '1' : '0.01'}
              min="0"
              value={overallInput}
              onChange={(e) => setOverallInput(e.target.value)}
              placeholder="No limit"
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.09] dark:border-white/[0.12] text-sm tabular-nums text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
            />
          </div>
          <button
            type="submit"
            className="btn-tactile min-h-[42px] px-4 rounded-xl bg-[#E5F0FC] hover:bg-[#DCEBFA] dark:bg-[#BBD3F0]/25 border border-[#BBD3F0]/80 dark:border-[#BBD3F0]/40 text-[#29252B] dark:text-[#F5F2F8] text-xs font-medium"
          >
            Save
          </button>
          {snapshot.overallLimit !== null && (
            <button
              type="button"
              onClick={() => {
                onDeleteMonthlyBudget(selectedMonth);
                setFeedback('Removed');
                setTimeout(() => setFeedback(null), 1800);
              }}
              aria-label="Remove budget"
              className="btn-tactile min-h-[42px] px-3 rounded-xl bg-white/75 dark:bg-white/[0.05] border border-white/85 dark:border-white/[0.1] text-[#9B3B5E] dark:text-[#F1A3BE] text-xs font-medium"
            >
              Remove
            </button>
          )}
        </div>
        {feedback && (
          <p className="text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0]">{feedback}</p>
        )}
      </form>
    </section>
  );
};

/* ============================================================================
 * 2. Recurring Transactions
 * ========================================================================== */

interface RecurringManagerSectionProps {
  recurringRules: RecurringTransaction[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentMethods: PaymentMethodItem[];
  currency: CurrencyCode;
  dateFormat: DateFormatPreference;
  onAddRule: (input: RecurringInput) => RecurringTransaction;
  onUpdateRule: (id: string, updates: RecurringInput) => void;
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
}

export const RecurringManagerSection: React.FC<RecurringManagerSectionProps> = ({
  recurringRules,
  categories,
  currency,
  dateFormat,
  onAddRule,
  onUpdateRule,
  onToggleRule,
  onDeleteRule,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('exp-housing');
  const [frequency, setFrequency] = useState<'monthly' | 'weekly'>('monthly');
  const [startDate, setStartDate] = useState(getTodayLocalDate());
  const [formError, setFormError] = useState<string | null>(null);

  const currencyMeta = getCurrencyMeta(currency);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const typeCats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);

  useEffect(() => {
    if (!typeCats.some((c) => c.id === categoryId) && typeCats.length > 0) {
      setCategoryId(typeCats[0].id);
    }
  }, [typeCats, categoryId]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setType('expense');
    setAmount('');
    setCategoryId('exp-housing');
    setFrequency('monthly');
    setStartDate(getTodayLocalDate());
    setFormError(null);
  };

  const handleStartEdit = (rule: RecurringTransaction) => {
    setEditingId(rule.id);
    setName(rule.name);
    setType(rule.type);
    setAmount(String(rule.amount));
    setCategoryId(rule.categoryId);
    setFrequency(rule.frequency === 'weekly' ? 'weekly' : 'monthly');
    setStartDate(rule.startDate);
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numeric = Number.parseFloat(amount);
    if (!trimmedName) {
      setFormError('Enter a name.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFormError('Enter an amount.');
      return;
    }

    const existingRule = editingId ? recurringRules.find((r) => r.id === editingId) : undefined;
    const payload: RecurringInput = {
      name: trimmedName,
      type,
      amount: roundCurrencyAmount(numeric, currency),
      categoryId,
      frequency,
      startDate,
      enabled: existingRule ? existingRule.enabled : true,
    };

    if (editingId) {
      onUpdateRule(editingId, payload);
    } else {
      onAddRule(payload);
    }
    resetForm();
    setShowForm(false);
  };

  return (
    <section aria-label="Recurring" className="glass-surface rounded-[26px] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]">
          Recurring
        </h2>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="btn-tactile min-h-[36px] px-3 rounded-xl bg-[#EEE9FA] dark:bg-[#C9B9E8]/24 border border-[#C9B9E8]/70 text-xs font-medium text-[#3F3163] dark:text-[#F5F2F8] inline-flex items-center gap-1 shrink-0"
        >
          {showForm ? (
            <>
              <MinoCloseIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
              Close
            </>
          ) : (
            <>
              <MinoPlusIcon className="w-3.5 h-3.5" strokeWidth={2} />
              Add
            </>
          )}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleSubmit}
            className="overflow-hidden"
          >
            <div className="glass-subtle rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/75 dark:bg-white/[0.05]">
                {(['expense', 'income'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setType(opt)}
                    className={`min-h-[34px] rounded-lg text-xs font-medium capitalize ${
                      type === opt
                        ? opt === 'expense'
                          ? 'bg-[#FCE8F0] dark:bg-[#EABFD0]/25 text-[#7A3B56] dark:text-[#F5C2D5]'
                          : 'bg-[#E5F0FC] dark:bg-[#BBD3F0]/25 text-[#2F5787] dark:text-[#BCD9FA]'
                        : 'text-[#6D6771] dark:text-[#A29CA8]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name (e.g. Rent, Salary)"
                  maxLength={60}
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                />
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#6D6771]">
                    {currencyMeta.symbol}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={currencyMeta.decimals === 0 ? '1' : '0.01'}
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount"
                    className="w-full min-h-[40px] pl-7 pr-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-xs tabular-nums text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  aria-label="Category"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                >
                  {typeCats.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#FFFAF8] dark:bg-[#191820]">
                      {c.name}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12]">
                  {(['monthly', 'weekly'] as const).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setFrequency(freq)}
                      className={`min-h-[30px] rounded-lg text-xs font-medium capitalize ${
                        frequency === freq
                          ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/28 text-[#3F3163] dark:text-[#F5F2F8]'
                          : 'text-[#6D6771] dark:text-[#A29CA8]'
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>

                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  aria-label="Start date"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                />
              </div>

              {formError && (
                <p className="text-xs text-[#9B3B5E] dark:text-[#F1A3BE]" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-tactile min-h-[38px] px-4 rounded-xl bg-[#EEE9FA] dark:bg-[#C9B9E8]/28 border border-[#C9B9E8]/80 text-xs font-semibold text-[#3F3163] dark:text-[#F5F2F8]"
                >
                  Save
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {recurringRules.length === 0 ? (
        <p className="text-xs text-[#89838D] dark:text-[#A29CA8]">None yet</p>
      ) : (
        <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08] border-t border-[#29252B]/[0.06] dark:border-white/[0.08]">
          {recurringRules.map((rule) => {
            const cat = catMap.get(rule.categoryId);
            return (
              <div key={rule.id} className="py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryBadge icon={cat?.icon ?? 'tag'} type={rule.type} size="sm" />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        rule.enabled
                          ? 'text-[#29252B] dark:text-[#F5F2F8]'
                          : 'text-[#89838D] line-through'
                      }`}
                    >
                      {rule.name}
                    </p>
                    <p className="text-[11.5px] text-[#6D6771] dark:text-[#A29CA8] truncate">
                      <span className="capitalize">{rule.frequency}</span> ·{' '}
                      {rule.enabled
                        ? formatShortDate(rule.nextDueDate, dateFormat, currency)
                        : 'Paused'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`text-xs font-semibold tabular-nums mr-1 ${
                      rule.type === 'income'
                        ? 'text-[#386396] dark:text-[#A9CEF7]'
                        : 'text-[#8E4865] dark:text-[#F1B8CE]'
                    }`}
                  >
                    {rule.type === 'income' ? '+' : '−'}
                    {formatMoney(rule.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleRule(rule.id)}
                    aria-label={rule.enabled ? `Pause ${rule.name}` : `Enable ${rule.name}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6D6771]"
                  >
                    {rule.enabled ? (
                      <MinoPauseIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    ) : (
                      <MinoPlayIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(rule)}
                    aria-label={`Edit ${rule.name}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6D6771]"
                  >
                    <MinoEditIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    aria-label={`Delete ${rule.name}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6D6771] hover:text-[#9B3B5E]"
                  >
                    <MinoTrashIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

/* ============================================================================
 * 3. Payment Methods
 * ========================================================================== */

interface PaymentMethodsSectionProps {
  paymentMethods: PaymentMethodItem[];
  onAddMethod: (label: string) => PaymentMethodItem | null;
  onRenameMethod: (id: string, label: string) => boolean;
  onDeleteMethod: (id: string) => void;
}

export const PaymentMethodsSection: React.FC<PaymentMethodsSectionProps> = ({
  paymentMethods,
  onAddMethod,
  onRenameMethod,
  onDeleteMethod,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const created = onAddMethod(newLabel);
    if (!created) {
      setFeedback('Already exists.');
      return;
    }
    setNewLabel('');
    setFeedback(null);
  };

  const handleSaveRename = (id: string) => {
    const ok = onRenameMethod(id, editingLabel);
    if (!ok) {
      setFeedback('Invalid name.');
      return;
    }
    setEditingId(null);
    setFeedback(null);
  };

  return (
    <section aria-label="Payment methods" className="glass-surface rounded-[26px] p-5 space-y-4">
      <h2 className="text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]">
        Payment methods
      </h2>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => {
            setNewLabel(e.target.value);
            if (feedback) setFeedback(null);
          }}
          placeholder="Add payment method"
          maxLength={28}
          aria-label="New payment method"
          className="flex-1 min-w-0 min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
        />
        <button
          type="submit"
          disabled={!newLabel.trim()}
          className="btn-tactile min-h-[42px] px-4 rounded-xl bg-[#EEE9FA] hover:bg-[#E4DCF7] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-45 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1"
        >
          <MinoPlusIcon className="w-3.5 h-3.5" strokeWidth={2} />
          Add
        </button>
      </form>

      {feedback && (
        <p className="text-xs text-[#9B3B5E] dark:text-[#F1A3BE]" role="alert">
          {feedback}
        </p>
      )}

      <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08] border-t border-[#29252B]/[0.06] dark:border-white/[0.08]">
        {paymentMethods.map((pm) => {
          const isEditing = editingId === pm.id;
          return (
            <div key={pm.id} className="py-2 flex items-center justify-between gap-2 min-h-[44px]">
              {isEditing ? (
                <div className="flex-1 flex items-center gap-2">
                  <PaymentMethodLogo methodId={pm.id} label={editingLabel || pm.label} size="md" />
                  <input
                    type="text"
                    value={editingLabel}
                    onChange={(e) => setEditingLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveRename(pm.id);
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    maxLength={28}
                    autoFocus
                    className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-[#1E1D26] border border-[#C9B9E8] text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveRename(pm.id)}
                    aria-label="Save"
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 text-[#4B3B78] dark:text-[#F5F2F8] flex items-center justify-center"
                  >
                    <MinoCheckIcon className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel"
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-white/80 dark:bg-white/[0.05] text-[#6D6771] flex items-center justify-center"
                  >
                    <MinoCloseIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PaymentMethodLogo methodId={pm.id} label={pm.label} size="md" />
                    <span className="text-sm text-[#29252B] dark:text-[#F5F2F8] truncate">
                      {pm.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pm.id);
                        setEditingLabel(pm.label);
                        setFeedback(null);
                      }}
                      aria-label={`Rename ${pm.label}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6D6771]"
                    >
                      <MinoEditIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                    {!pm.isDefault && (
                      <button
                        type="button"
                        onClick={() => onDeleteMethod(pm.id)}
                        aria-label={`Delete ${pm.label}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6D6771] hover:text-[#9B3B5E]"
                      >
                        <MinoTrashIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
