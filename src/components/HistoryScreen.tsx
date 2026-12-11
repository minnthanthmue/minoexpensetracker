import React, { useEffect, useMemo, useState } from 'react';
import {
  MinoArrowLeftIcon,
  MinoChevronLeftIcon,
  MinoChevronRightIcon,
  MinoCloseIcon,
  MinoFilterIcon,
  MinoSearchIcon,
} from './MinoIcons';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  DateFormatPreference,
  PaymentMethodItem,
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
import { PaymentMethodLogo } from './PaymentMethodLogo';

interface HistoryScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentMethods: PaymentMethodItem[];
  dateFormat: DateFormatPreference;
  currency: CurrencyCode;
  onEditTransaction: (tx: Transaction) => void;
  onAddOnDate?: (date: string) => void;
  onBack?: () => void;
}

type TypeFilter = 'all' | TransactionType;

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  categories,
  subcategories,
  paymentMethods,
  dateFormat,
  currency,
  onEditTransaction,
  onBack,
}) => {
  const [monthFilter, setMonthFilter] = useState<string>(getCurrentLocalMonth());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const subcategoryMap = useMemo(
    () => new Map(subcategories.map((s) => [s.id, s])),
    [subcategories]
  );

  const availableCategories = useMemo(
    () =>
      typeFilter === 'all'
        ? categories
        : categories.filter((c) => c.type === typeFilter),
    [categories, typeFilter]
  );

  useEffect(() => {
    if (
      categoryFilter !== 'all' &&
      !availableCategories.some((c) => c.id === categoryFilter)
    ) {
      setCategoryFilter('all');
    }
  }, [availableCategories, categoryFilter]);

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) + (paymentFilter !== 'all' ? 1 : 0);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;
      if (q) {
        const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
        const subName = tx.subcategoryId
          ? subcategoryMap.get(tx.subcategoryId)?.name.toLowerCase() ?? ''
          : '';
        const desc = tx.description.toLowerCase();
        const notes = (tx.notes ?? '').toLowerCase();
        const payment = (
          getPaymentMethodLabel(tx.paymentMethod, paymentMethods) ?? ''
        ).toLowerCase();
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
  }, [
    transactions,
    monthFilter,
    typeFilter,
    categoryFilter,
    paymentFilter,
    searchQuery,
    categoryMap,
    subcategoryMap,
    paymentMethods,
  ]);

  const grouped = useMemo(() => {
    const groups: {
      date: string;
      items: Transaction[];
      income: number;
      expense: number;
    }[] = [];
    const byDate = new Map<string, Transaction[]>();

    for (const tx of filtered) {
      const list = byDate.get(tx.date);
      if (list) list.push(tx);
      else byDate.set(tx.date, [tx]);
    }

    for (const [date, items] of byDate.entries()) {
      let income = 0;
      let expense = 0;
      for (const item of items) {
        if (item.type === 'income') income += item.amount;
        else expense += item.amount;
      }
      groups.push({ date, items, income, expense });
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
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="btn-tactile min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/60 dark:hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <MinoArrowLeftIcon className="w-5 h-5" strokeWidth={1.75} />
            </button>
          )}
          <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
            History
          </h1>
        </div>

        {filtered.length > 0 && (
          <div className="flex items-center gap-2 text-[13px] tabular-nums">
            <span className="font-semibold text-[#386396] dark:text-[#A9CEF7]">
              +{formatMoney(periodTotals.income, currency)}
            </span>
            <span className="text-[#89838D]" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#8E4865] dark:text-[#F1B8CE]">
              −{formatMoney(periodTotals.expense, currency)}
            </span>
          </div>
        )}
      </header>

      {/* Filter Bar */}
      <div className="glass-subtle rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => setMonthFilter(shiftMonth(activeMonth, -1))}
              aria-label="Previous month"
              className="btn-tactile min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8]"
            >
              <MinoChevronLeftIcon className="w-4 h-4" strokeWidth={1.85} />
            </button>
            <span className="min-w-[116px] text-center text-sm font-medium text-[#29252B] dark:text-[#F5F2F8] truncate">
              {formatMonthLabel(monthFilter, dateFormat, currency)}
            </span>
            <button
              type="button"
              onClick={() => setMonthFilter(shiftMonth(activeMonth, 1))}
              aria-label="Next month"
              className="btn-tactile min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8]"
            >
              <MinoChevronRightIcon className="w-4 h-4" strokeWidth={1.85} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMonthFilter(isAllMonths ? getCurrentLocalMonth() : 'all')}
              className={`btn-tactile min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap border ${
                isAllMonths
                  ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] text-[#4B3B78] dark:text-[#F5F2F8]'
                  : 'text-[#6D6771] dark:text-[#A29CA8] bg-white/75 dark:bg-white/[0.05] border-white/80 dark:border-white/[0.08]'
              }`}
            >
              All
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-label="Filter transactions"
              className={`btn-tactile min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 border ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] text-[#4B3B78] dark:text-[#F5F2F8]'
                  : 'text-[#6D6771] dark:text-[#A29CA8] bg-white/75 dark:bg-white/[0.05] border-white/80 dark:border-white/[0.08]'
              }`}
            >
              <MinoFilterIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{activeFilterCount > 0 ? `Filter (${activeFilterCount})` : 'Filter'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <MinoSearchIcon
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89838D] dark:text-[#A29CA8] pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search transactions"
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-white/85 dark:border-white/[0.1] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="btn-tactile absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[#6D6771]"
              >
                <MinoCloseIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
              </button>
            )}
          </div>

          <LayoutGroup id="history-type-filter">
            <div
              role="group"
              aria-label="Type"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/70 dark:bg-white/[0.05] border border-white/80 dark:border-white/[0.08] sm:w-[228px] shrink-0"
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
                    className={`relative btn-tactile min-h-[34px] px-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                      active ? activeText : 'text-[#6D6771] dark:text-[#A29CA8]'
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

        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="pt-2.5 border-t border-[#29252B]/[0.06] dark:border-white/[0.08] space-y-2.5">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Category"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.1] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                >
                  <option value="all" className="bg-[#FFFAF8] dark:bg-[#191820]">
                    All categories
                  </option>
                  {availableCategories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#FFFAF8] dark:bg-[#191820]">
                      {c.name}
                    </option>
                  ))}
                </select>

                <div
                  role="group"
                  aria-label="Payment method"
                  className="flex flex-wrap gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => setPaymentFilter('all')}
                    className={`btn-tactile min-h-[34px] px-3 rounded-xl text-xs transition-colors ${
                      paymentFilter === 'all'
                        ? 'bg-[#EEE9FA] border border-[#C9B9E8]/80 text-[#3F3163] font-medium'
                        : 'bg-white/80 border border-white/90 text-[#6D6771] hover:bg-white'
                    }`}
                  >
                    All payments
                  </button>
                  {paymentMethods.map((pm) => {
                    const active = paymentFilter === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentFilter(active ? 'all' : pm.id)}
                        className={`btn-tactile min-h-[34px] px-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-[#EEE9FA] border border-[#C9B9E8]/80 text-[#3F3163] font-medium'
                            : 'bg-white/80 border border-white/90 text-[#5C5562] hover:bg-white'
                        }`}
                      >
                        <PaymentMethodLogo methodId={pm.id} label={pm.label} size="xs" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Daily Grouped List */}
      {grouped.length === 0 ? (
        <div className="glass-surface rounded-[26px] py-14 px-5 text-center">
          <p className="text-[15px] font-medium text-[#29252B] dark:text-[#F5F2F8]">
            No transactions
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <section
              key={group.date}
              aria-label={formatGroupDate(group.date, dateFormat, currency)}
              className="glass-surface rounded-[26px] px-4 py-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#29252B]/[0.06] dark:border-white/[0.08]">
                <h2 className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                  {formatGroupDate(group.date, dateFormat, currency)}
                </h2>
                <div className="flex items-center gap-2 text-[12px] font-semibold tabular-nums">
                  {group.income > 0 && (
                    <span className="text-[#386396] dark:text-[#A9CEF7]">
                      +{formatMoney(group.income, currency)}
                    </span>
                  )}
                  {group.income > 0 && group.expense > 0 && (
                    <span className="text-[#89838D]" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {group.expense > 0 && (
                    <span className="text-[#8E4865] dark:text-[#F1B8CE]">
                      −{formatMoney(group.expense, currency)}
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]">
                {group.items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    category={categoryMap.get(tx.categoryId)}
                    subcategory={
                      tx.subcategoryId ? subcategoryMap.get(tx.subcategoryId) : undefined
                    }
                    paymentMethods={paymentMethods}
                    dateFormat={dateFormat}
                    currency={currency}
                    showDate={false}
                    onSelect={onEditTransaction}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
