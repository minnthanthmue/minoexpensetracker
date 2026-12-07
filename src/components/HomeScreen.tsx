import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Plus, Settings, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Category, CurrencyCode, MinoSettings, Subcategory, Transaction, TransactionTemplate } from '../types/mino';
import { formatHeaderDate, formatMoney, getGreeting } from '../utils/format';
import { CategoryBadge } from './CategoryIcon';
import { TransactionRow } from './TransactionRow';

interface HomeScreenProps {
  transactions: Transaction[];
  transactionTemplates: TransactionTemplate[];
  categories: Category[];
  subcategories: Subcategory[];
  settings: MinoSettings;
  summary: {
    totalBalance: number;
    monthIncome: number;
    monthExpense: number;
  };
  onOpenAdd: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onUseTemplate: (template: TransactionTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onNavigate: (tab: 'home' | 'history' | 'settings') => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  transactions,
  transactionTemplates,
  categories,
  subcategories,
  settings,
  summary,
  onOpenAdd,
  onEditTransaction,
  onUseTemplate,
  onDeleteTemplate,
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

  return (
    <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-10">
      {/* Left Column on Desktop: Greeting, Hero Balance, Budget Progress */}
      <div className="lg:col-span-5 space-y-4">
        {/* Top Greeting Row */}
        <header className="flex items-start justify-between gap-4 px-1">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
              {getGreeting()}
            </h1>
            <p className="mt-0.5 text-[13px] text-[#89838D] dark:text-[#A29CA8]">
              {formatHeaderDate()}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Open settings"
            className="md:hidden btn-tactile min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/60 dark:hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
          >
            <Settings className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        {/* Tier 1 Hero Balance Glass Surface */}
        <section
          aria-label="Balance overview"
          className="glass-hero rounded-[28px] p-6 space-y-5"
        >
          <div>
            <p className="text-[13px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
              Total balance
            </p>
            <p className="mt-1.5 text-[42px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-[1.06] tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
              {formatMoney(summary.totalBalance, currency)}
            </p>
          </div>

          <div className="pt-4 border-t border-[#29252B]/[0.06] dark:border-white/[0.08] grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[#E5F0FC] dark:bg-[#BBD3F0]/18 border border-[#BBD3F0]/75 dark:border-[#BBD3F0]/30 flex items-center justify-center shrink-0 text-[#386396] dark:text-[#A9CEF7]"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] text-[#89838D] dark:text-[#A29CA8]">Income</p>
                <p className="text-[16px] font-semibold tabular-nums text-[#386396] dark:text-[#A9CEF7] truncate">
                  {summary.monthIncome > 0 ? '+' : ''}
                  {formatMoney(summary.monthIncome, currency)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[10px] bg-[#FCE8F0] dark:bg-[#EABFD0]/18 border border-[#EABFD0]/75 dark:border-[#EABFD0]/30 flex items-center justify-center shrink-0 text-[#8E4865] dark:text-[#F1B8CE]"
              >
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] text-[#89838D] dark:text-[#A29CA8]">Expenses</p>
                <p className="text-[16px] font-semibold tabular-nums text-[#8E4865] dark:text-[#F1B8CE] truncate">
                  {formatMoney(summary.monthExpense, currency)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tier 3 Subtle Monthly Budget Surface */}
        <section aria-label="Monthly budget" className="glass-subtle rounded-2xl px-5 py-4">
          {budget !== null && remaining !== null ? (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                  Monthly budget
                </span>
                <span
                  className={`text-[13px] font-semibold tabular-nums transition-colors duration-200 ${
                    isOverBudget
                      ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                      : 'text-[#4B3B78] dark:text-[#D5C7F2]'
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
                className="h-2 w-full rounded-full bg-[#EEE9FA]/80 dark:bg-white/[0.08] border border-white/80 dark:border-white/[0.06] overflow-hidden"
              >
                <motion.div
                  initial={false}
                  animate={{ scaleX: progressRatio }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-full w-full rounded-full ${
                    isOverBudget
                      ? 'bg-[#EABFD0] dark:bg-[#DF9CB7]'
                      : 'bg-gradient-to-r from-[#EABFD0] via-[#C9B9E8] to-[#BBD3F0]'
                  }`}
                />
              </div>

              <div className="flex items-baseline justify-between gap-4 text-[12px] text-[#89838D] dark:text-[#A29CA8] tabular-nums">
                <span>{formatMoney(spent, currency)} spent</span>
                <span>{formatMoney(budget, currency)} limit</span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="btn-tactile w-full min-h-[44px] flex items-center justify-between text-[13.5px] text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-xl"
            >
              <span>Set a monthly spending budget</span>
              <ArrowRight className="w-4 h-4 shrink-0 text-[#89838D]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </section>

        <section aria-label="Quick transaction shortcuts" className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
              Shortcuts
            </h2>
            <button
              type="button"
              onClick={onOpenAdd}
              className="min-h-9 rounded-lg px-2 text-xs font-medium text-[#5E4B8A] hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:text-[#D5C7F2] dark:hover:bg-white/[0.05]"
            >
              {transactionTemplates.length > 0 ? 'Add shortcut' : 'Create one'}
            </button>
          </div>
          {transactionTemplates.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {transactionTemplates.map((template) => {
                const category = categoryMap.get(template.categoryId);
                return (
                  <div key={template.id} className="glass-surface relative flex min-w-[142px] max-w-[190px] shrink-0 items-center rounded-2xl pr-1">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(template)}
                      className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
                    >
                      <CategoryBadge icon={category?.icon ?? 'tag'} type={template.type} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">
                          {template.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] tabular-nums text-[#89838D] dark:text-[#A29CA8]">
                          {formatMoney(template.amount, currency)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(template.id)}
                      aria-label={`Remove ${template.name} shortcut`}
                      className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#89838D] hover:bg-[#FCE8F0]/70 hover:text-[#9B3B5E] focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:hover:bg-[#EABFD0]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAdd}
              className="glass-subtle flex min-h-14 w-full items-center gap-2 rounded-2xl px-4 text-left text-xs text-[#6D6771] hover:bg-white/65 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:text-[#A29CA8] dark:hover:bg-white/[0.06]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Save a transaction as a shortcut for next time
            </button>
          )}
        </section>
      </div>

      {/* Right Column on Desktop: Recent Transactions Glass Surface */}
      <section aria-label="Recent transactions" className="lg:col-span-7 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
            Recent transactions
          </h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="btn-tactile min-h-[40px] px-2 -mr-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-lg whitespace-nowrap"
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
              className="glass-surface rounded-[26px] py-12 px-5 text-center"
            >
              <p className="text-[15px] font-medium text-[#29252B] dark:text-[#F5F2F8]">
                No transactions yet
              </p>
              <p className="mt-1 text-sm text-[#89838D] dark:text-[#A29CA8]">
                Record your first expense or income to see your balance update.
              </p>
              <button
                type="button"
                onClick={onOpenAdd}
                className="btn-tactile mt-5 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/25 dark:via-[#C9B9E8]/25 dark:to-[#BBD3F0]/25 border border-[#C9B9E8]/70 dark:border-[#C9B9E8]/35 text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                Add transaction
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="home-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="glass-surface rounded-[26px] px-4 py-1.5 divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]"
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
};
