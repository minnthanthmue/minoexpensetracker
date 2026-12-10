import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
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
  onDeleteTransaction: (id: string) => void;
}

type TypeFilter = 'all' | TransactionType;

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  categories,
  subcategories,
  currency,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const swipeStartX = useRef<number | null>(null);
  const [monthFilter, setMonthFilter] = useState<string>(getCurrentLocalMonth());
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
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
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
  }, [transactions, monthFilter, typeFilter, searchQuery, categoryMap, subcategoryMap]);

  const grouped = useMemo(() => {
    const groups: { date: string; items: Transaction[]; net: number }[] = [];
    const byDate = new Map<string, Transaction[]>();

    for (const tx of filtered) {
      const list = byDate.get(tx.date);
      if (list) list.push(tx);
      else byDate.set(tx.date, [tx]);
    }

    for (const [date, items] of byDate.entries()) {
      const net = items.reduce(
        (acc, item) => acc + (item.type === 'income' ? item.amount : -item.amount),
        0
      );
      groups.push({ date, items, net });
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-baseline justify-between gap-3 px-1">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
          History
        </h1>
        {filtered.length > 0 && (
          <div className="flex items-center gap-2.5 text-[12.5px] tabular-nums">
            <span className="font-semibold text-[#386396] dark:text-[#A9CEF7]">
              <span className="mr-1 text-[10px] font-medium text-[#6D6771] dark:text-[#A29CA8]">Income</span>
              +{formatMoney(periodTotals.income, currency)}
            </span>
            <span className="text-[#89838D]" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#8E4865] dark:text-[#F1B8CE]">
              <span className="mr-1 text-[10px] font-medium text-[#6D6771] dark:text-[#A29CA8]">Expenses</span>
              −{formatMoney(periodTotals.expense, currency)}
            </span>
          </div>
        )}
      </header>

      {/* Tier 3 Subtle Glass Filter Toolbar */}
      <div className="glass-subtle rounded-2xl p-3.5 space-y-3">
        {/* Month Selector */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => setMonthFilter(shiftMonth(activeMonth, -1))}
              aria-label="Previous month"
              className="btn-tactile min-h-11 min-w-11 flex items-center justify-center rounded-xl text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/65 dark:hover:bg-white/6 focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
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
                className="min-w-33 text-center text-sm font-medium text-[#29252B] dark:text-[#F5F2F8] truncate"
              >
                {formatMonthLabel(monthFilter)}
              </motion.span>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setMonthFilter(shiftMonth(activeMonth, 1))}
              aria-label="Next month"
              className="btn-tactile min-h-11 min-w-11 flex items-center justify-center rounded-xl text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/65 dark:hover:bg-white/6 focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMonthFilter(isAllMonths ? getCurrentLocalMonth() : 'all')}
            className={`btn-tactile min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
              isAllMonths
                ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] dark:border-[#C9B9E8]/45 text-[#4B3B78] dark:text-[#F5F2F8]'
                : 'text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] bg-white/75 dark:bg-white/[0.05] border-white/80 dark:border-white/[0.08]'
            }`}
          >
            All months
          </button>
        </div>

        {/* Search & Type Segmented Control */}
        <div className="flex flex-col gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89838D] dark:text-[#A29CA8] pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transactions"
              aria-label="Search transactions"
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-white/85 dark:border-white/[0.1] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150"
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
                  className="btn-tactile absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[#6D6771] hover:text-[#29252B] dark:hover:text-[#F5F2F8]"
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
              className="grid w-full grid-cols-3 gap-1 p-1 rounded-xl bg-white/70 dark:bg-white/[0.05] border border-white/80 dark:border-white/[0.08] shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'expense', label: 'Expenses' },
                  { id: 'income', label: 'Income' },
                ] as const
              ).map((tab) => {
                const active = typeFilter === tab.id;
                const activeBg =
                  tab.id === 'expense'
                    ? 'bg-[#FCE8F0] dark:bg-[#EABFD0]/25'
                    : tab.id === 'income'
                      ? 'bg-[#E5F0FC] dark:bg-[#BBD3F0]/25'
                      : 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25';
                const activeText =
                  tab.id === 'expense'
                    ? 'text-[#7A3B56] dark:text-[#F5C2D5]'
                    : tab.id === 'income'
                      ? 'text-[#2F5787] dark:text-[#BCD9FA]'
                      : 'text-[#4B3B78] dark:text-[#F5F2F8]';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={`relative btn-tactile min-h-[36px] px-2 rounded-lg text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                      active
                        ? activeText
                        : 'text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8]'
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
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </div>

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
            <p className="text-[15px] font-medium text-[#29252B] dark:text-[#F5F2F8]">
              {transactions.length === 0 ? 'No transactions recorded' : 'No matching transactions'}
            </p>
            <p className="mt-1 text-sm text-[#89838D] dark:text-[#A29CA8]">
              {transactions.length === 0
                ? 'Transactions you add will appear here grouped by date.'
                : 'Try adjusting the month, type filter, or search term.'}
            </p>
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
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#29252B]/[0.06] dark:border-white/[0.08]">
                    <h2 className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                      {formatGroupDate(group.date)}
                    </h2>
                    <span
                      className={`text-[12px] font-semibold tabular-nums ${
                        group.net > 0
                          ? 'text-[#386396] dark:text-[#A9CEF7]'
                          : group.net < 0
                            ? 'text-[#8E4865] dark:text-[#F1B8CE]'
                            : 'text-[#6D6771] dark:text-[#A29CA8]'
                      }`}
                    >
                      {group.net > 0 ? '+' : ''}
                      {formatMoney(group.net, currency)}
                    </span>
                  </div>

                  <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]">
                    <AnimatePresence initial={false}>
                      {group.items.map((tx) => (
                        <div
                          key={tx.id}
                          onTouchStart={(event) => {
                            swipeStartX.current = event.touches[0]?.clientX ?? null;
                          }}
                          onTouchEnd={(event) => {
                            const start = swipeStartX.current;
                            const end = event.changedTouches[0]?.clientX ?? start ?? 0;
                            swipeStartX.current = null;
                            if (start !== null && start - end > 72) {
                              event.preventDefault();
                              onDeleteTransaction(tx.id);
                            }
                          }}
                        >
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
