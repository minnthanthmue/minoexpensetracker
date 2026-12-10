import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';
import {
  formatGroupDate,
  formatMoney,
  formatMonthLabel,
  getCurrentLocalMonth,
  getPaymentMethodLabel,
  shiftMonth,
} from '../utils/format';
import { TransactionRow } from './TransactionRow';

interface HistoryScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  currency: CurrencyCode;
  onEditTransaction: (tx: Transaction) => void;
  onAddTransaction: () => void;
  initialFilter?: { categoryId: string; start: string; end: string } | null;
}

type TypeFilter = 'all' | TransactionType;

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  categories,
  subcategories,
  currency,
  onEditTransaction,
  onAddTransaction,
  initialFilter = null,
}) => {
  const [monthFilter, setMonthFilter] = useState<string>(initialFilter ? 'all' : getCurrentLocalMonth());
  const [categoryFilterId, setCategoryFilterId] = useState<string | null>(initialFilter?.categoryId ?? null);
  const [dateRangeFilter, setDateRangeFilter] = useState<{ start: string; end: string } | null>(initialFilter ? { start: initialFilter.start, end: initialFilter.end } : null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const subcategoryMap = useMemo(
    () => new Map(subcategories.map((s) => [s.id, s])),
    [subcategories]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (dateRangeFilter && (tx.date < dateRangeFilter.start || tx.date > dateRangeFilter.end)) return false;
      if (!dateRangeFilter && monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (categoryFilterId && tx.categoryId !== categoryFilterId) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (q) {
        const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
        const subName = tx.subcategoryId
          ? subcategoryMap.get(tx.subcategoryId)?.name.toLowerCase() ?? ''
          : '';
        const desc = tx.description.toLowerCase();
        const notes = (tx.notes ?? '').toLowerCase();
        const payment = (getPaymentMethodLabel(tx.paymentMethod) ?? '').toLowerCase();
        const amt = String(tx.amount);
        if (
          !catName.includes(q) &&
          !subName.includes(q) &&
          !desc.includes(q) &&
          !notes.includes(q) &&
          !payment.includes(q) &&
          !amt.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, monthFilter, typeFilter, searchQuery, categoryMap, subcategoryMap, categoryFilterId, dateRangeFilter]);

  const grouped = useMemo(() => {
    const groups: { date: string; items: Transaction[]; income: number; expense: number; net: number }[] = [];
    const byDate = new Map<string, Transaction[]>();

    for (const tx of filtered) {
      const list = byDate.get(tx.date);
      if (list) list.push(tx);
      else byDate.set(tx.date, [tx]);
    }

    for (const [date, items] of byDate.entries()) {
      const income = items.reduce((total, item) => total + (item.type === 'income' ? item.amount : 0), 0);
      const expense = items.reduce((total, item) => total + (item.type === 'expense' ? item.amount : 0), 0);
      const net = income - expense;
      groups.push({ date, items, income, expense, net });
    }

    return groups;
  }, [filtered]);

  const periodTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense };
  }, [filtered]);

  const isAllMonths = monthFilter === 'all';
  const activeMonth = isAllMonths ? getCurrentLocalMonth() : monthFilter;

  return (
    <div className="space-y-5">
      <header className="px-1">
        <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
          History
        </h1>
      </header>

      <section aria-label="Selected period income and expenses" className="glass-surface rounded-2xl p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#BBD3F0]/75 bg-[#E5F0FC] text-[#386396]" aria-hidden="true">
              <ArrowDownLeft className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">Income</p>
              <p className="truncate text-[15px] font-semibold tabular-nums text-emerald-600">+{formatMoney(periodTotals.income, currency)}</p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EABFD0]/75 bg-[#FCE8F0] text-[#8E4865]" aria-hidden="true">
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">Expenses</p>
              <p className="truncate text-[15px] font-semibold tabular-nums text-[#D64560]">−{formatMoney(periodTotals.expense, currency)}</p>
            </div>
          </div>
        </div>
        <div className="mt-3 border-t border-slate-900/[0.07] pt-2.5 text-center">
          <p className="text-[12px] font-semibold tabular-nums text-slate-700">
            Net {periodTotals.income - periodTotals.expense > 0 ? '+' : ''}{formatMoney(periodTotals.income - periodTotals.expense, currency)}
          </p>
        </div>
      </section>

      {/* Tier 3 Subtle Glass Filter Toolbar */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'} shown.
      </p>

      <div className="glass-subtle rounded-2xl p-3.5 space-y-3">
        {/* Month Selector */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => { setDateRangeFilter(null); setCategoryFilterId(null); setMonthFilter(shiftMonth(activeMonth, -1)); }}
              aria-label="Previous month"
              className="btn-tactile min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-500  hover:text-slate-900  hover:bg-white/65  focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={monthFilter}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-33 text-center text-sm font-medium text-slate-900  truncate"
              >
                {formatMonthLabel(monthFilter)}
              </motion.span>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => { setDateRangeFilter(null); setCategoryFilterId(null); setMonthFilter(shiftMonth(activeMonth, 1)); }}
              aria-label="Next month"
              className="btn-tactile min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-500  hover:text-slate-900  hover:bg-white/65  focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => { setDateRangeFilter(null); setCategoryFilterId(null); setMonthFilter(isAllMonths ? getCurrentLocalMonth() : 'all'); }}
            className={`btn-tactile min-h-11 px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
              isAllMonths
                ? 'bg-[#EEE9FA]  border-[#C9B9E8]  text-[#4B3B78] '
                : 'text-slate-500  hover:text-slate-900  bg-white/75  border-white/80 '
            }`}
          >
            All months
          </button>
        </div>

        {/* Search & Type Segmented Control */}
        <div className="flex flex-col gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500  pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transactions"
              aria-label="Search transactions"
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white/80  border border-white/85  text-sm text-slate-900  placeholder:text-slate-500 focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150"
            />
            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14 }}
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="btn-tactile absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-10 flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 "
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <LayoutGroup id="history-type-filter">
            <div
              role="group"
              aria-label="Filter by type"
              className="grid w-full grid-cols-3 gap-1 p-1 rounded-xl bg-white/70  border border-white/80  shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'All', dot: null },
                  { id: 'expense', label: 'Expenses', dot: 'bg-[#D64560]' },
                  { id: 'income', label: 'Income', dot: 'bg-emerald-600' },
                ] as const
              ).map((tab) => {
                const active = typeFilter === tab.id;
                const activeBg =
                  tab.id === 'expense'
                    ? 'bg-[#FCE8F0] '
                    : tab.id === 'income'
                      ? 'bg-[#E5F0FC] '
                      : 'bg-[#EEE9FA] ';
                const activeText =
                  tab.id === 'expense'
                    ? 'text-[#7A3B56] '
                    : tab.id === 'income'
                      ? 'text-[#2F5787] '
                      : 'text-[#4B3B78] ';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={`relative btn-tactile min-h-11 px-2 rounded-lg text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                      active
                        ? activeText
                        : 'text-slate-500  hover:text-slate-900 '
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="history-type-pill"
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute inset-0 rounded-lg ${activeBg}`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                      {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} aria-hidden="true" />}
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </div>

      {categoryFilterId && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C9B9E8]/60 bg-[#EEE9FA]/55 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#4B3B78]">{categoryMap.get(categoryFilterId)?.name ?? 'Selected category'}</p>
            <p className="text-[10px] text-slate-600">{dateRangeFilter ? `${dateRangeFilter.start} – ${dateRangeFilter.end}` : 'Category filter'}</p>
          </div>
          <button type="button" onClick={() => { setCategoryFilterId(null); setDateRangeFilter(null); setTypeFilter('all'); }} className="min-h-9 shrink-0 rounded-lg px-2 text-xs font-semibold text-[#5E4B8A]">Clear filter</button>
        </div>
      )}

      {/* Grouped Transaction List */}
      <AnimatePresence mode="wait" initial={false}>
        {grouped.length === 0 ? (
          <motion.div
            key="history-empty"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="glass-surface rounded-2xl py-12 px-5 text-center"
          >
            <p className="text-[15px] font-medium text-slate-900">
              {transactions.length === 0 ? 'No transactions recorded' : 'No matching transactions'}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {transactions.length === 0
                ? 'Your income and expenses will appear here, grouped by date.'
                : 'Try a different month or clear your current filters.'}
            </p>
            {transactions.length === 0 ? (
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-tactile mino-primary-action mt-5 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8D78BA]"
              >
                Add transaction
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMonthFilter('all');
                  setTypeFilter('all');
                  setSearchQuery('');
                }}
                className="btn-tactile mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-slate-200 bg-white/80 px-5 text-sm font-semibold text-slate-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8D78BA]"
              >
                Clear filters
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="history-groups"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <AnimatePresence initial={false}>
              {grouped.map((group) => (
                <motion.section
                  key={group.date}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  aria-label={formatGroupDate(group.date)}
                  className="glass-surface rounded-2xl px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#29252B]/[0.06]">
                    <div className="min-w-0">
                      <h2 className="text-[12px] font-medium text-slate-500">
                        {formatGroupDate(group.date)}
                      </h2>
                      <p className="mt-0.5 whitespace-nowrap text-[10px] font-medium tabular-nums text-slate-600">
                        {group.income > 0 && <span className="text-emerald-600">In +{formatMoney(group.income, currency)}</span>}
                        {group.income > 0 && group.expense > 0 && <span className="text-slate-500"> · </span>}
                        {group.expense > 0 && <span className="text-[#D64560]">Out −{formatMoney(group.expense, currency)}</span>}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[12px] font-semibold tabular-nums ${
                        group.net > 0
                          ? 'text-emerald-600'
                          : group.net < 0
                            ? 'text-[#D64560]'
                            : 'text-slate-500'
                      }`}
                    >
                      {group.net > 0 ? '+' : ''}{formatMoney(group.net, currency)}
                    </span>
                  </div>

                  <div className="divide-y divide-[#29252B]/[0.06] ">
                    <AnimatePresence initial={false}>
                      {group.items.map((tx) => (
                        <div key={tx.id}>
                          <TransactionRow
                            transaction={tx}
                            category={categoryMap.get(tx.categoryId)}
                            subcategory={
                              tx.subcategoryId ? subcategoryMap.get(tx.subcategoryId) : undefined
                            }
                            currency={currency}
                            showDate={false}
                            onSelect={onEditTransaction}
                          />
                        </div>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.section>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
