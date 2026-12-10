
import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Settings as SettingsIcon, Wallet } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Category, CurrencyCode, MinoSettings, Subcategory, Transaction } from '../types/mino';
import type { Debt } from '../types/debt';
import { formatHeaderDate, formatMoney, getGreeting } from '../utils/format';
import { TransactionRow } from './TransactionRow';

interface HomeScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  settings: MinoSettings;
  summary: {
    totalBalance: number;
    monthIncome: number;
    monthExpense: number;
  };
  debts: Debt[];
  username?: string;
  onEditTransaction: (tx: Transaction) => void;
  onAddTransaction: () => void;
  onNavigate: (tab: 'home' | 'history' | 'settings' | 'debts') => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  transactions,
  categories,
  subcategories,
  settings,
  summary,
  debts,
  username = '',
  onEditTransaction,
  onAddTransaction,
  onNavigate,
}) => {
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const subcategoryMap = useMemo(
    () => new Map(subcategories.map((s) => [s.id, s])),
    [subcategories]
  );

  const recent = useMemo(() => transactions.slice(0, 5), [transactions]);
  const currency: CurrencyCode = settings.currency;

  const budget = settings.monthlyBudget;
  const spent = summary.monthExpense;
  const remaining = budget !== null ? budget - spent : null;
  const progressRatio = budget && budget > 0 ? Math.min(1, spent / budget) : 0;
  const isOverBudget = remaining !== null && remaining < 0;
  const totalDebt = debts.reduce((total, debt) => total + Math.max(0, Number(debt.outstanding_balance) || 0), 0);

  return (
    <div data-screen="home" className="mino-screen">
      <div className="space-y-3">

        {/* Top Greeting Row with App Logo */}
        <header className="flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <img
              src="/mino-logo.png"
              alt="mino"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1">
              <h1 className="whitespace-nowrap text-[11px] min-[390px]:text-[13px] leading-tight font-semibold tracking-[-0.045em] text-[var(--mino-ink)]">
                {getGreeting()}{username ? `, ${username}` : ''}
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                {formatHeaderDate()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Open settings"
            title="Settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--mino-border)] bg-white text-[var(--mino-ink)] shadow-[0_1px_2px_rgba(20,22,31,.04),0_8px_20px_rgba(20,22,31,.05)] transition hover:bg-[var(--mino-field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
          >
            <SettingsIcon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </header>

        {/* Tier 1 Hero Balance Glass Surface */}
        <section
          aria-label="Balance overview"
          className="glass-hero rounded-3xl p-5 space-y-4 text-[var(--mino-ink)]"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500 ">
              Total balance
            </p>
            <p className="mt-1.5 text-[38px] font-bold tracking-[-0.04em] leading-[1.06] tabular-nums text-[var(--mino-ink)]">
              {formatMoney(summary.totalBalance, currency)}
            </p>
          </div>

          <div className="pt-4 border-t border-[var(--mino-border)] grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[var(--mino-subtle)] flex items-center justify-center shrink-0 text-[var(--mino-income)]"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div>
                  <p className="text-[11.5px] text-[var(--mino-secondary)]">Income</p>
                  <p className="text-[11px] text-[var(--mino-muted)]">This month</p>
                </div>
                <p className="text-[16px] font-semibold tabular-nums text-[var(--mino-income)] truncate">
                  +
                  {formatMoney(summary.monthIncome, currency)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[var(--mino-subtle)] flex items-center justify-center shrink-0 text-[var(--mino-expense)]"
              >
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div>
                  <p className="text-[11.5px] text-[var(--mino-secondary)]">Expenses</p>
                  <p className="text-[11px] text-[var(--mino-muted)]">This month</p>
                </div>
                <p className="text-[16px] font-semibold tabular-nums text-[var(--mino-expense)] truncate">
                  −{formatMoney(summary.monthExpense, currency)}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="glass-surface space-y-4 rounded-[20px] p-5" aria-label="This month">
          <p className="mino-section-label">THIS MONTH</p>
          <div aria-label="Monthly budget">
            {budget !== null && remaining !== null ? (
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-semibold text-[var(--mino-ink)]">Monthly budget</span>
                  <span className={`text-[12px] font-semibold tabular-nums ${isOverBudget ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-secondary)]'}`}>
                    {Math.round((spent / Math.max(budget, 1)) * 100)}%
                  </span>
                </div>
                <div role="progressbar" aria-valuenow={Math.round(progressRatio * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Monthly spending against budget" className="h-2 w-full overflow-hidden rounded-full bg-[var(--mino-border)]">
                  <motion.div initial={false} animate={{ scaleX: progressRatio }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ transformOrigin: 'left center' }} className="h-full w-full rounded-full bg-gradient-to-r from-[var(--mino-accent)] to-[var(--mino-accent)]" />
                </div>
                <div className="flex items-baseline justify-between gap-3 text-[11px] text-[var(--mino-secondary)] tabular-nums">
                  <span>{formatMoney(spent, currency)} of {formatMoney(budget, currency)} spent</span>
                  <span className="shrink-0">{isOverBudget ? `${formatMoney(Math.abs(remaining), currency)} over` : `${formatMoney(remaining, currency)} left`}</span>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => onNavigate('settings')} className="btn-tactile flex min-h-10 w-full items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--mino-border)] bg-[var(--mino-bg)] px-3 text-left text-[12px] font-medium text-[var(--mino-secondary)] hover:bg-[var(--mino-field)] focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]">
                <span>Set a monthly spending budget</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--mino-muted)]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="button" onClick={() => onNavigate('debts')} className="flex min-h-[52px] w-full items-center justify-between gap-3 border-t border-[var(--mino-border)] pt-3 text-left transition hover:bg-[var(--mino-bg)] focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]">
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--mino-field)] text-[var(--mino-ink)]">
                <Wallet className="h-[17px] w-[17px]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12px] font-medium text-[var(--mino-secondary)]">Debt remaining</span>
                <span className="mt-0.5 block truncate text-[15px] font-semibold tabular-nums text-[var(--mino-ink)]">{formatMoney(totalDebt, currency)}</span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--mino-muted)]" aria-hidden="true" />
          </button>
        </section>
      </div>

      <section aria-label="Recent transactions" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold tracking-tight text-slate-900 ">
            Recent transactions
          </h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="btn-tactile min-h-11 px-2 -mr-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--mino-accent)] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] rounded-lg whitespace-nowrap"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {recent.length === 0 ? (
            <motion.div
              key="home-empty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-1 py-2"
            >
              <p className="text-[12px] text-[var(--mino-secondary)]">Nothing here yet</p>
              <button type="button" onClick={onAddTransaction} className="btn-tactile min-h-9 shrink-0 px-1 text-[12px] font-semibold text-[var(--mino-accent)]">Add a transaction <span aria-hidden="true">›</span></button>
            </motion.div>
          ) : (
            <motion.div
              key="home-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="glass-surface rounded-2xl px-4 py-1.5 divide-y divide-[#111111]/[0.06] "
            >
              <AnimatePresence initial={false}>
                {recent.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    category={categoryMap.get(tx.categoryId)}
                    categories={categories}
                    subcategory={tx.subcategoryId ? subcategoryMap.get(tx.subcategoryId) : undefined}
                    currency={currency}
                    onSelect={onEditTransaction}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
