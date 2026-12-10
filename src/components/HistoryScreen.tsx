import React, { useMemo, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Search, X, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';
import {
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

const dateParts = (dateKey: string) => {
  const date = new Date(`${dateKey}T00:00:00`);
  return {
    weekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
    day: date.toLocaleDateString('en-US', { day: '2-digit' }),
    full: date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
  };
};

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
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const categoryMap = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const subcategoryMap = useMemo(() => new Map(subcategories.map((subcategory) => [subcategory.id, subcategory])), [subcategories]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transactions.filter((transaction) => {
      if (dateRangeFilter && (transaction.date < dateRangeFilter.start || transaction.date > dateRangeFilter.end)) return false;
      if (!dateRangeFilter && monthFilter !== 'all' && !transaction.date.startsWith(monthFilter)) return false;
      if (categoryFilterId && transaction.categoryId !== categoryFilterId) return false;
      if (typeFilter !== 'all' && transaction.type !== typeFilter) return false;
      if (query) {
        const categoryName = categoryMap.get(transaction.categoryId)?.name.toLowerCase() ?? '';
        const subcategoryName = transaction.subcategoryId ? subcategoryMap.get(transaction.subcategoryId)?.name.toLowerCase() ?? '' : '';
        const payment = (getPaymentMethodLabel(transaction.paymentMethod) ?? '').toLowerCase();
        const searchable = [categoryName, subcategoryName, transaction.description, transaction.notes ?? '', payment, String(transaction.amount)].join(' ').toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });
  }, [transactions, monthFilter, typeFilter, searchQuery, categoryMap, subcategoryMap, categoryFilterId, dateRangeFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    filtered.forEach((transaction) => {
      const existing = map.get(transaction.date) ?? [];
      existing.push(transaction);
      map.set(transaction.date, existing);
    });
    return [...map.entries()].map(([date, items]) => ({
      date,
      items: items.sort((a, b) => b.createdAt - a.createdAt),
      income: items.reduce((sum, item) => sum + (item.type === 'income' ? item.amount : 0), 0),
      expense: items.reduce((sum, item) => sum + (item.type === 'expense' ? item.amount : 0), 0),
    })).sort((a, b) => b.date.localeCompare(a.date)).map((group) => ({ ...group, net: group.income - group.expense }));
  }, [filtered]);

  const totals = useMemo(() => filtered.reduce((sum, transaction) => {
    if (transaction.type === 'income') sum.income += transaction.amount;
    else sum.expense += transaction.amount;
    return sum;
  }, { income: 0, expense: 0 }), [filtered]);

  const isAllMonths = monthFilter === 'all';
  const activeMonth = isAllMonths ? getCurrentLocalMonth() : monthFilter;
  const net = totals.income - totals.expense;
  const flow = totals.income + totals.expense;
  const incomeShare = flow > 0 ? totals.income / flow * 100 : 0;
  const expenseShare = flow > 0 ? totals.expense / flow * 100 : 0;
  const touchStartX = useRef<number | null>(null);

  const shiftSelectedMonth = (direction: -1 | 1) => {
    setDateRangeFilter(null);
    setCategoryFilterId(null);
    setMonthFilter(shiftMonth(activeMonth, direction));
  };

  const resetFilters = () => {
    setDateRangeFilter(null);
    setCategoryFilterId(null);
    setTypeFilter('all');
    setSearchQuery('');
    setSearchOpen(false);
    setMonthFilter(getCurrentLocalMonth());
  };

  const monthLabel = dateRangeFilter ? 'Selected period' : isAllMonths ? 'All activity' : formatMonthLabel(monthFilter);

  return (
    <div data-screen="history" className="mino-screen min-w-0">
      <header className="flex items-center px-1">
        <h1 className="text-[24px] font-semibold tracking-[-.02em] text-[var(--mino-ink)]">History</h1>
      </header>

      <motion.section
        aria-label="Selected period summary"
        className="glass-hero overflow-hidden rounded-[24px] p-5"
        onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null || dateRangeFilter) return;
          const delta = event.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(delta) > 48) shiftSelectedMonth(delta < 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => shiftSelectedMonth(-1)} aria-label="Previous month" className="btn-tactile flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[var(--mino-secondary)] shadow-sm"><ChevronLeft size={17} /></button>
          <div className="min-w-0 flex-1 text-center">
            <h2 className="truncate text-[17px] font-semibold tracking-[-.02em] text-[var(--mino-ink)]">{monthLabel}</h2>
          </div>
          <button type="button" onClick={() => shiftSelectedMonth(1)} aria-label="Next month" className="btn-tactile flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[var(--mino-secondary)] shadow-sm"><ChevronRight size={17} /></button>
          <button type="button" onClick={() => { setDateRangeFilter(null); setCategoryFilterId(null); setMonthFilter(isAllMonths ? getCurrentLocalMonth() : 'all'); }} className="btn-tactile rounded-full px-2 py-2 text-[10px] font-semibold text-[var(--mino-accent)]">{isAllMonths ? 'Month' : 'All'}</button>
        </div>

        <div className="mt-5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--mino-muted)]">Net balance</p>
          <p className={`mt-1 text-[34px] font-bold tracking-[-.045em] tabular-nums ${net > 0 ? 'text-[var(--mino-income)]' : net < 0 ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-ink)]'}`}>{net > 0 ? '+' : net < 0 ? '−' : ''}{formatMoney(Math.abs(net), currency)}</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--mino-border)] pt-3">
          <div className="p-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--mino-income)]"><ArrowDownLeft size={12} /> Money in</div>
            <p className="mt-1.5 text-[17px] font-bold tabular-nums tracking-[-.025em] text-[var(--mino-income)]">+{formatMoney(totals.income, currency)}</p>
          </div>
          <div className="border-l border-[var(--mino-border)] pl-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--mino-expense)]"><ArrowUpRight size={12} /> Money out</div>
            <p className="mt-1.5 text-[17px] font-bold tabular-nums tracking-[-.025em] text-[var(--mino-expense)]">−{formatMoney(totals.expense, currency)}</p>
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/85" aria-label="Income compared with expenses">
          <div className="flex h-full w-full"><span className="h-full bg-[var(--mino-income)] transition-[width] duration-500" style={{ width: `${incomeShare}%` }} /><span className="h-full bg-[var(--mino-expense)] transition-[width] duration-500" style={{ width: `${expenseShare}%` }} /></div>
        </div>
      </motion.section>

      <section className="sticky top-0 z-30 -mx-1 space-y-2 rounded-[18px] bg-[var(--mino-bg)]/95 px-1 py-2 backdrop-blur-xl" aria-label="Transaction filters">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSearchOpen((open) => !open)} aria-expanded={searchOpen} aria-label={searchOpen ? 'Close search' : 'Search transactions'} className={`btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${searchOpen ? 'border-[var(--mino-border)] bg-[var(--mino-subtle)] text-[var(--mino-accent)]' : 'border-[var(--mino-border)] bg-white text-[var(--mino-secondary)]'}`}>{searchOpen ? <X size={16} /> : <Search size={16} />}</button>
          <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl border border-[var(--mino-border)] bg-white p-1">
            {([
              { id: 'all', label: 'All', dot: '' },
              { id: 'expense', label: 'Expenses', dot: 'var(--mino-expense)' },
              { id: 'income', label: 'Income', dot: 'var(--mino-income)' },
            ] as const).map((tab) => {
              const active = typeFilter === tab.id;
              return <button key={tab.id} type="button" onClick={() => setTypeFilter(tab.id)} aria-pressed={active} className={`btn-tactile flex min-h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-1.5 text-[10px] font-semibold ${active ? 'bg-[var(--mino-field)] text-[var(--mino-ink)]' : 'text-[var(--mino-secondary)]'}`}>
                {tab.dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: tab.dot }} />}{tab.label}
              </button>;
            })}
          </div>
          <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} aria-label="More filters" className={`btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${categoryFilterId ? 'border-[var(--mino-border)] bg-[var(--mino-subtle)] text-[var(--mino-accent)]' : 'border-[var(--mino-border)] bg-white text-[var(--mino-secondary)]'}`}><SlidersHorizontal size={15} /></button>
        </div>
        <AnimatePresence initial={false}>
          {searchOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><input type="search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search name, category, note or amount" aria-label="Search transactions" className="min-h-10 w-full rounded-xl border border-[var(--mino-border)] bg-white px-3 text-[12px] text-[var(--mino-ink)] placeholder:text-[var(--mino-muted)]" /></motion.div>}
          {filtersOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--mino-muted)]">Category filter</p><p className="mt-0.5 truncate text-xs font-medium text-[var(--mino-ink)]">{categoryFilterId ? categoryMap.get(categoryFilterId)?.name ?? 'Selected category' : 'All categories'}</p></div>{categoryFilterId ? <button type="button" onClick={() => setCategoryFilterId(null)} className="text-[11px] font-semibold text-[var(--mino-accent)]">Clear</button> : <span className="text-[10px] text-[var(--mino-muted)]">Use an Insights category link</span>}</div></motion.div>}
        </AnimatePresence>
        {dateRangeFilter && <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[10px] text-[var(--mino-secondary)]"><span>{dateRangeFilter.start} – {dateRangeFilter.end}</span><button type="button" onClick={resetFilters} className="font-semibold text-[var(--mino-accent)]">Clear period</button></div>}
      </section>

      <div className="flex items-center justify-between px-1">
        <div><p className="mino-section-label">THE LEDGER</p><h2 className="mt-0.5 text-[16px] font-semibold text-[var(--mino-ink)]">Daily activity</h2></div>
        <span className="text-[10px] font-medium text-[var(--mino-muted)]">Newest first</span>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">{filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'} shown.</p>

      {grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
          <p className="text-[13px] font-medium text-[var(--mino-secondary)]">{transactions.length === 0 ? 'No transactions yet.' : 'No matching transactions.'}</p>
          {transactions.length === 0 ? <button type="button" onClick={onAddTransaction} className="text-[12px] font-semibold text-[var(--mino-accent)]">Add transaction <span aria-hidden="true">›</span></button> : <button type="button" onClick={resetFilters} className="text-[12px] font-semibold text-[var(--mino-accent)]">Reset filters <span aria-hidden="true">›</span></button>}
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {grouped.map((group) => {
              const date = dateParts(group.date);
              return <motion.section key={group.date} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .2 }} className="grid grid-cols-[48px_minmax(0,1fr)] items-start gap-3">
                <div className="sticky top-[112px] flex flex-col items-center gap-1 bg-transparent px-1 pt-2">
                  <span className="text-[9px] font-semibold uppercase tracking-[.08em] text-[var(--mino-secondary)]">{date.weekday}</span>
                  <span className="text-[18px] font-semibold leading-none tabular-nums text-[var(--mino-ink)]">{date.day}</span>
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[var(--mino-muted)]" />
                </div>
                <div className="overflow-hidden rounded-[20px] border border-[var(--mino-border)] bg-white shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_24px_rgba(108,96,142,.055)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--mino-subtle)] px-3.5 py-3">
                    <div className="min-w-0"><p className="truncate text-[12px] font-semibold text-[var(--mino-ink)]">{date.full}</p><p className="mt-0.5 text-[9px] font-medium uppercase tracking-[.1em] text-[var(--mino-muted)]">{group.items.length} {group.items.length === 1 ? 'transaction' : 'transactions'}</p></div>
                    <p className={`text-[11px] font-bold tabular-nums ${group.net > 0 ? 'text-[var(--mino-income)]' : group.net < 0 ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-secondary)]'}`}>Net {group.net > 0 ? '+' : group.net < 0 ? '−' : ''}{formatMoney(Math.abs(group.net), currency)}</p>
                  </div>
                  <div className="px-3.5">
                    {group.items.map((transaction, index) => <div key={transaction.id} className={index ? 'border-t border-[var(--mino-border)]' : ''}>
                      <TransactionRow transaction={transaction} category={categoryMap.get(transaction.categoryId)} categories={categories} subcategory={transaction.subcategoryId ? subcategoryMap.get(transaction.subcategoryId) : undefined} currency={currency} showDate={false} onSelect={onEditTransaction} />
                    </div>)}
                  </div>
                </div>
              </motion.section>;
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
