import React, { useMemo } from 'react';
import {
  MinoArrowRightIcon,
  MinoExpenseIcon,
  MinoIncomeIcon,
  MinoPlusIcon,
  MinoSettingsIcon,
} from './MinoIcons';
import { AnimatePresence, motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  MinoSettings,
  PaymentMethodItem,
  Subcategory,
  TabId,
  Transaction,
} from '../types/mino';
import {
  formatHeaderDate,
  formatMoney,
  getGreeting,
} from '../utils/format';
import type { MonthlyBudgetSnapshot } from '../utils/recurring';
import { TransactionRow } from './TransactionRow';

interface HomeScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentMethods: PaymentMethodItem[];
  currentMonthBudget: MonthlyBudgetSnapshot;
  settings: MinoSettings;
  summary: {
    totalBalance: number;
    monthIncome: number;
    monthExpense: number;
  };
  onOpenAdd: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigate: (tab: TabId) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  transactions,
  categories,
  subcategories,
  paymentMethods,
  currentMonthBudget,
  settings,
  summary,
  onOpenAdd,
  onEditTransaction,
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

  const budget = currentMonthBudget.overallLimit;
  const spent = currentMonthBudget.totalSpent;
  const remaining = currentMonthBudget.remaining;
  const progressRatio = budget && budget > 0 ? Math.min(1, spent / budget) : 0;
  const isOverBudget = currentMonthBudget.status === 'exceeded';
  const isApproaching = currentMonthBudget.status === 'approaching';

  const firstName = settings.profile?.name.trim().split(/\s+/)[0];
  const greetingText = firstName ? `${getGreeting()}, ${firstName}` : getGreeting();

  return (
    <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-10">
      {/* Left Column: Balance & Budget */}
      <div className="lg:col-span-5 space-y-4">
        <header className="flex items-start justify-between gap-4 px-1">
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8] truncate">
              {greetingText}
            </h1>
            <p className="mt-0.5 text-[13px] text-[#89838D] dark:text-[#A29CA8]">
              {formatHeaderDate(new Date(), settings.dateFormat, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            className="btn-tactile min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/60 dark:hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
          >
            <MinoSettingsIcon className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </header>

        {/* Balance */}
        <section aria-label="Balance" className="glass-hero rounded-[28px] p-6 space-y-5">
          <div>
            <p className="text-[13px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
              Balance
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
                <MinoIncomeIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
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
                <MinoExpenseIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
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

        {/* Budget */}
        <section aria-label="Monthly budget" className="glass-subtle rounded-2xl px-5 py-4">
          {budget !== null && remaining !== null ? (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full text-left space-y-2.5 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-xl"
            >
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[13px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                  Budget
                </span>
                <span
                  className={`text-[13px] font-semibold tabular-nums ${
                    isOverBudget
                      ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                      : isApproaching
                        ? 'text-[#7A3B56] dark:text-[#F5C2D5]'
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
                aria-label="Monthly budget"
                className="h-2 w-full rounded-full bg-[#EEE9FA]/80 dark:bg-white/[0.08] overflow-hidden"
              >
                <motion.div
                  initial={false}
                  animate={{ scaleX: progressRatio }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-full w-full rounded-full ${
                    isOverBudget
                      ? 'bg-[#D47B9C]'
                      : isApproaching
                        ? 'bg-gradient-to-r from-[#EABFD0] to-[#D47B9C]'
                        : 'bg-gradient-to-r from-[#EABFD0] via-[#C9B9E8] to-[#BBD3F0]'
                  }`}
                />
              </div>

              <div className="flex items-baseline justify-between gap-4 text-[12px] text-[#89838D] dark:text-[#A29CA8] tabular-nums">
                <span>{formatMoney(spent, currency)} spent</span>
                <span>{formatMoney(budget, currency)}</span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="btn-tactile w-full min-h-[40px] flex items-center justify-between text-[13.5px] text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-xl"
            >
              <span>Set monthly budget</span>
              <MinoArrowRightIcon className="w-4 h-4 shrink-0 text-[#89838D]" strokeWidth={1.75} />
            </button>
          )}
        </section>
      </div>

      {/* Right Column: Recent Transactions */}
      <section aria-label="Recent transactions" className="lg:col-span-7 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
            Recent
          </h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="btn-tactile min-h-[40px] px-2 -mr-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] rounded-lg whitespace-nowrap"
            >
              See all
              <MinoArrowRightIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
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
              className="glass-surface rounded-[26px] py-12 px-5 text-center space-y-4"
            >
              <p className="text-[15px] font-medium text-[#29252B] dark:text-[#F5F2F8]">
                No transactions yet
              </p>
              <button
                type="button"
                onClick={onOpenAdd}
                className="btn-tactile inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/25 dark:via-[#C9B9E8]/25 dark:to-[#BBD3F0]/25 border border-[#C9B9E8]/70 dark:border-[#C9B9E8]/35 text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
              >
                <MinoPlusIcon className="w-4 h-4" strokeWidth={2} />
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
                    paymentMethods={paymentMethods}
                    dateFormat={settings.dateFormat}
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
