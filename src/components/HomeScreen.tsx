
import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Plus, Wallet } from 'lucide-react';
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
    <div className="space-y-5">
      <div className="space-y-3">

        {/* Top Greeting Row with App Logo */}
        <header className="flex items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3">
            <img
              src="/mino-logo.png"
              alt="mino"
              className="h-9 w-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="truncate text-[19px] font-semibold tracking-tight text-slate-900 ">
                {getGreeting()}{username ? `, ${username}` : ''}
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500 ">
                {formatHeaderDate()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onAddTransaction}
            aria-label="Add transaction"
            className="btn-tactile inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white shadow-[0_5px_14px_-7px_rgba(15,23,42,0.35)] transition-transform hover:bg-slate-800 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
            <span>Add</span>
          </button>
        </header>

        {/* Tier 1 Hero Balance Glass Surface */}
        <section
          aria-label="Balance overview"
          className="glass-hero rounded-3xl p-[18px] space-y-4 shadow-[0_8px_28px_rgba(15,23,42,0.07)]"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500 ">
              Total balance
            </p>
            <p className="mt-1.5 text-[38px] font-semibold tracking-[-0.03em] leading-[1.06] tabular-nums text-slate-900 ">
              {formatMoney(summary.totalBalance, currency)}
            </p>
          </div>

          <div className="pt-4 border-t border-[#29252B]/[0.06]  grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[#E5F0FC]  border border-[#BBD3F0]/75  flex items-center justify-center shrink-0 text-[#386396] "
              >
                <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div>
                  <p className="text-[11.5px] text-slate-500 ">Income</p>
                  <p className="text-[11px] text-slate-500 ">This month</p>
                </div>
                <p className="text-[16px] font-semibold tabular-nums text-emerald-600  truncate">
                  {summary.monthIncome > 0 ? '+' : ''}
                  {formatMoney(summary.monthIncome, currency)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[#FCE8F0]  border border-[#EABFD0]/75  flex items-center justify-center shrink-0 text-[#8E4865] "
              >
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div>
                  <p className="text-[11.5px] text-slate-500 ">Expenses</p>
                  <p className="text-[11px] text-slate-500 ">This month</p>
                </div>
                <p className="text-[16px] font-semibold tabular-nums text-slate-900  truncate">
                  {formatMoney(summary.monthExpense, currency)}
                </p>
              </div>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={() => onNavigate('debts')}
          className="glass-surface flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:brightness-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EABFD0]/60 bg-[#FCE8F0]/80 text-[#8E4865]   ">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-500 ">Debt remaining</span>
              <span className="mt-0.5 block truncate text-base font-semibold tabular-nums text-slate-900 ">
                {formatMoney(totalDebt, currency)}
              </span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        </button>

        {/* Tier 3 Subtle Monthly Budget Surface */}
        <section aria-label="Monthly budget" className={`${budget === null ? 'border border-dashed border-slate-300/80 bg-white/60 shadow-none' : 'glass-subtle'} rounded-2xl px-5 py-4`}>
          {budget !== null && remaining !== null ? (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] font-medium text-slate-500 ">
                  Monthly budget
                </span>
                <span
                  className={`text-[13px] font-semibold tabular-nums transition-colors duration-200 ${
                    isOverBudget
                      ? 'text-[#9B3B5E] '
                      : 'text-[#4B3B78] '
                  }`}
                >
                  {isOverBudget
                    ? `${formatMoney(Math.abs(remaining), currency)} over`
                    : `${formatMoney(remaining, currency)} left`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuenow={Math.round(progressRatio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Monthly spending against budget"
                className="h-2 w-full rounded-full bg-[#EEE9FA]/80  border border-white/80  overflow-hidden"
              >
                <motion.div
                  initial={false}
                  animate={{ scaleX: progressRatio }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-full w-full rounded-full ${
                    isOverBudget
                      ? 'bg-[#EABFD0] '
                      : 'bg-gradient-to-r from-[#EABFD0] via-[#C9B9E8] to-[#BBD3F0]'
                  }`}
                />
              </div>

              <div className="flex items-baseline justify-between gap-4 text-[12px] text-slate-500  tabular-nums">
                <span>{formatMoney(spent, currency)} spent</span>
                <span>{formatMoney(budget, currency)} limit</span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="btn-tactile w-full min-h-[44px] flex items-center justify-between text-[13.5px] text-slate-500  hover:text-slate-900  focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-xl"
            >
              <span>Set a monthly spending budget</span>
              <ArrowRight className="w-4 h-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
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
              className="btn-tactile min-h-11 px-2 -mr-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5E4B8A]  hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-lg whitespace-nowrap"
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
              className="glass-surface rounded-2xl py-10 px-5 text-center"
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F8E5F1] via-[#EEE8FB] to-[#E4F0FC] text-[#7661A8]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-[15px] font-semibold text-slate-900">
                Your money story starts here
              </p>
              <p className="mx-auto mt-1 max-w-[260px] text-sm leading-relaxed text-slate-600">
                Add your first income or expense to start understanding where your money goes.
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-tactile mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8D78BA]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add your first transaction
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="home-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="glass-surface rounded-2xl px-4 py-1.5 divide-y divide-[#29252B]/[0.06] "
            >
              <AnimatePresence initial={false}>
                {recent.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    category={categoryMap.get(tx.categoryId)}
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
