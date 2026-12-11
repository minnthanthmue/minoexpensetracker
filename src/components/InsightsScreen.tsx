import React, { useMemo, useState } from 'react';
import { MinoChevronLeftIcon, MinoChevronRightIcon } from './MinoIcons';
import { LayoutGroup, motion } from 'motion/react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Category,
  CurrencyCode,
  DateFormatPreference,
  InsightsPeriod,
  MonthlyBudget,
  Subcategory,
  Transaction,
} from '../types/mino';
import {
  formatMoney,
  formatMonthLabel,
  getCurrentLocalMonth,
  getCurrencyMeta,
  shiftMonth,
} from '../utils/format';
import {
  buildInsightsSummary,
  buildSixMonthCashFlow,
  buildSpendingForecast,
  getPeriodRange,
  type SixMonthCashFlowPoint,
  type SpendingForecastPoint,
} from '../utils/insights';
import { CategoryBadge } from './CategoryIcon';

interface InsightsScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  budgets: MonthlyBudget[];
  fallbackMonthlyBudget: number | null;
  dateFormat: DateFormatPreference;
  currency: CurrencyCode;
}

const PERIOD_OPTIONS: InsightsPeriod[] = ['1M', '3M', '6M', '1Y'];

const CATEGORY_COLORS = [
  '#D989A6',
  '#9D87C9',
  '#7BA7DB',
  '#EABFD0',
  '#C9B9E8',
  '#BBD3F0',
  '#C997B2',
  '#9FB1DB',
  '#E3C4D1',
];

function formatCompactAxis(amount: number, currency: CurrencyCode): string {
  const symbol = getCurrencyMeta(currency).symbol;
  if (amount === 0) return `${symbol}0`;
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    return `${symbol}${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const val = abs / 1_000;
    return `${symbol}${val >= 10 || Number.isInteger(val) ? Math.round(val) : val.toFixed(1)}k`;
  }
  return `${symbol}${Math.round(abs)}`;
}

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  transactions,
  categories,
  subcategories,
  budgets,
  fallbackMonthlyBudget,
  dateFormat,
  currency,
}) => {
  const [period, setPeriod] = useState<InsightsPeriod>('1M');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentLocalMonth());
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  const range = useMemo(
    () => getPeriodRange(period, selectedMonth),
    [period, selectedMonth]
  );

  const insights = useMemo(
    () =>
      buildInsightsSummary(
        transactions,
        categories,
        subcategories,
        range,
        budgets,
        fallbackMonthlyBudget
      ),
    [transactions, categories, subcategories, range, budgets, fallbackMonthlyBudget]
  );

  const sixMonthCashFlow = useMemo(
    () => buildSixMonthCashFlow(transactions, dateFormat, currency),
    [transactions, dateFormat, currency]
  );

  const spendingForecast = useMemo(
    () => buildSpendingForecast(transactions, dateFormat, currency),
    [transactions, dateFormat, currency]
  );

  const currentForecastLabel = spendingForecast.points.find((p) => p.isCurrent)?.label;

  return (
    <div className="space-y-6">
      {/* Header & Period */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
            Insights
          </h1>
          <div className="mt-1 flex items-center gap-1.5 text-[13px] text-[#6D6771] dark:text-[#A29CA8]">
            {period === '1M' ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                  className="btn-tactile w-7 h-7 -ml-1 flex items-center justify-center rounded-lg hover:bg-white/60 dark:hover:bg-white/[0.08]"
                >
                  <MinoChevronLeftIcon className="w-4 h-4" strokeWidth={1.85} />
                </button>
                <span className="font-medium text-[#29252B] dark:text-[#F5F2F8] min-w-[112px] text-center">
                  {formatMonthLabel(selectedMonth, dateFormat, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  aria-label="Next month"
                  className="btn-tactile w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/60 dark:hover:bg-white/[0.08]"
                >
                  <MinoChevronRightIcon className="w-4 h-4" strokeWidth={1.85} />
                </button>
              </div>
            ) : (
              <span>{range.label}</span>
            )}
          </div>
        </div>

        <LayoutGroup id="insights-period">
          <div
            role="group"
            aria-label="Period"
            className="grid grid-cols-4 gap-1 p-1 rounded-xl glass-subtle sm:w-[228px] shrink-0"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPeriod(opt)}
                  className={`relative btn-tactile min-h-[36px] px-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                    active
                      ? 'text-[#4B3B78] dark:text-[#F5F2F8]'
                      : 'text-[#6D6771] dark:text-[#A29CA8]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="insights-period-pill"
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 rounded-lg bg-[#EEE9FA] dark:bg-[#C9B9E8]/28 border border-[#C9B9E8]/60 dark:border-[#C9B9E8]/35"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{opt}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </header>

      {/* Summary Numbers */}
      <section aria-label="Summary" className="grid grid-cols-3 gap-3">
        <div className="glass-surface rounded-[22px] p-4 space-y-1">
          <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">Income</p>
          <p className="text-base sm:text-xl font-semibold tracking-tight tabular-nums text-[#386396] dark:text-[#A9CEF7] truncate">
            {formatMoney(insights.totalIncome, currency)}
          </p>
        </div>

        <div className="glass-surface rounded-[22px] p-4 space-y-1">
          <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">Expenses</p>
          <p className="text-base sm:text-xl font-semibold tracking-tight tabular-nums text-[#8E4865] dark:text-[#F1B8CE] truncate">
            {formatMoney(insights.totalExpense, currency)}
          </p>
        </div>

        <div className="glass-surface rounded-[22px] p-4 space-y-1">
          <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">Net</p>
          <p
            className={`text-base sm:text-xl font-semibold tracking-tight tabular-nums truncate ${
              insights.netSavings < 0
                ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                : 'text-[#29252B] dark:text-[#F5F2F8]'
            }`}
          >
            {insights.netSavings > 0 ? '+' : ''}
            {formatMoney(insights.netSavings, currency)}
          </p>
        </div>
      </section>

      {/* 6-Month Cash Flow Line Chart (Recharts) */}
      <section aria-label="6-month cash flow" className="glass-surface rounded-[26px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
              6-month cash flow
            </h2>
            <p className="text-xs text-[#89838D] dark:text-[#A29CA8]">
              {sixMonthCashFlow.rangeLabel}
            </p>
          </div>

          <div className="flex items-center gap-3.5 text-xs text-[#6D6771] dark:text-[#A29CA8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2.5px] rounded-full bg-[#D47B9C]" aria-hidden="true" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2.5px] rounded-full bg-[#6B9CD4]" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-0 border-t-2 border-dashed border-[#9D87C9]"
                aria-hidden="true"
              />
              Net
            </span>
          </div>
        </div>

        {!sixMonthCashFlow.hasData ? (
          <div className="py-10 px-4 text-center rounded-2xl glass-subtle">
            <p className="text-sm text-[#89838D] dark:text-[#A29CA8]">No activity yet</p>
          </div>
        ) : (
          <div className="h-[220px] sm:h-[240px] w-full min-w-0 select-none">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={sixMonthCashFlow.points}
                margin={{ top: 10, right: 10, left: -10, bottom: 2 }}
              >
                <CartesianGrid
                  strokeDasharray="3 4"
                  vertical={false}
                  stroke="rgba(137, 131, 141, 0.16)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#89838D', fontSize: 11 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tick={{ fill: '#89838D', fontSize: 11 }}
                  tickFormatter={(val) => formatCompactAxis(Number(val), currency)}
                />
                {sixMonthCashFlow.hasNegativeNet && (
                  <ReferenceLine
                    y={0}
                    stroke="rgba(137, 131, 141, 0.35)"
                    strokeDasharray="2 3"
                  />
                )}
                <Tooltip
                  content={<CashFlowTooltip currency={currency} />}
                  cursor={{ stroke: '#C9B9E8', strokeWidth: 1.25, strokeDasharray: '3 3' }}
                />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#6B9CD4"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: '#6B9CD4', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#6B9CD4', stroke: '#FFFAF8', strokeWidth: 1.5 }}
                  animationDuration={220}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#D47B9C"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#D47B9C', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#D47B9C', stroke: '#FFFAF8', strokeWidth: 1.5 }}
                  animationDuration={220}
                />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Net"
                  stroke="#9D87C9"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: '#9D87C9', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#9D87C9', stroke: '#FFFAF8', strokeWidth: 1.5 }}
                  animationDuration={220}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Predictive Spending Forecast Chart (Recharts) */}
      <section aria-label="Spending forecast" className="glass-surface rounded-[26px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
              Spending forecast
            </h2>
            {spendingForecast.hasData && (
              <p className="text-xs text-[#89838D] dark:text-[#A29CA8] tabular-nums">
                Avg {formatMoney(spendingForecast.averageMonthly, currency)} / mo · Next month{' '}
                {formatMoney(spendingForecast.nextMonthForecast, currency)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3.5 text-xs text-[#6D6771] dark:text-[#A29CA8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2.5px] rounded-full bg-[#D47B9C]" aria-hidden="true" />
              Actual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-0 border-t-2 border-dashed border-[#8B74BD]"
                aria-hidden="true"
              />
              Forecast
            </span>
          </div>
        </div>

        {!spendingForecast.hasData ? (
          <div className="py-10 px-4 text-center rounded-2xl glass-subtle">
            <p className="text-sm text-[#89838D] dark:text-[#A29CA8]">No expenses yet</p>
          </div>
        ) : (
          <div className="h-[220px] sm:h-[240px] w-full min-w-0 select-none">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={spendingForecast.points}
                margin={{ top: 10, right: 10, left: -10, bottom: 2 }}
              >
                <CartesianGrid
                  strokeDasharray="3 4"
                  vertical={false}
                  stroke="rgba(137, 131, 141, 0.16)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#89838D', fontSize: 11 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tick={{ fill: '#89838D', fontSize: 11 }}
                  tickFormatter={(val) => formatCompactAxis(Number(val), currency)}
                />
                {currentForecastLabel && (
                  <ReferenceLine
                    x={currentForecastLabel}
                    stroke="rgba(139, 116, 189, 0.28)"
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  content={<ForecastTooltip currency={currency} />}
                  cursor={{ stroke: '#C9B9E8', strokeWidth: 1.25, strokeDasharray: '3 3' }}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Actual"
                  stroke="#D47B9C"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#D47B9C', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#D47B9C', stroke: '#FFFAF8', strokeWidth: 1.5 }}
                  connectNulls={false}
                  animationDuration={220}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="Forecast"
                  stroke="#8B74BD"
                  strokeWidth={2.3}
                  strokeDasharray="5 4"
                  dot={{ r: 3.5, fill: '#FFFAF8', stroke: '#8B74BD', strokeWidth: 2 }}
                  activeDot={{ r: 5.5, fill: '#8B74BD', stroke: '#FFFAF8', strokeWidth: 1.5 }}
                  connectNulls={false}
                  animationDuration={220}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Spending by Category */}
      <section aria-label="Spending by category" className="glass-surface rounded-[26px] p-5 space-y-4">
        <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
          Categories
        </h2>

        {insights.expenseBreakdown.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#89838D] dark:text-[#A29CA8]">
            No expenses
          </p>
        ) : (
          <div className="space-y-2.5">
            {insights.expenseBreakdown.map((item, idx) => {
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
              const isOpen = expandedCatId === item.category.id;
              const hasSubs = item.subcategories.length > 0;
              return (
                <div key={item.category.id} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      hasSubs
                        ? setExpandedCatId(isOpen ? null : item.category.id)
                        : undefined
                    }
                    className="w-full text-left space-y-1.5 py-1 rounded-xl"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <CategoryBadge
                          icon={item.category.icon}
                          type="expense"
                          isCustom={!item.category.isDefault}
                          size="sm"
                        />
                        <span className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8] truncate">
                          {item.category.name}
                        </span>
                      </span>
                      <span className="flex items-baseline gap-2 text-sm tabular-nums shrink-0">
                        <span className="font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                          {formatMoney(item.amount, currency)}
                        </span>
                        <span className="text-xs text-[#89838D] dark:text-[#A29CA8] w-9 text-right">
                          {item.percentage.toFixed(0)}%
                        </span>
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/75 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${Math.max(4, Math.min(100, item.percentage))}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </button>

                  {isOpen && hasSubs && (
                    <div className="pl-9 pr-1 pb-1 space-y-1">
                      {item.subcategories.map((sub) => (
                        <div
                          key={sub.subcategoryId ?? 'unspecified'}
                          className="flex items-center justify-between text-xs text-[#6D6771] dark:text-[#A29CA8]"
                        >
                          <span className="truncate">{sub.name}</span>
                          <span className="tabular-nums shrink-0">
                            {formatMoney(sub.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface CashFlowTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: SixMonthCashFlowPoint }>;
  currency: CurrencyCode;
}

const CashFlowTooltip: React.FC<CashFlowTooltipProps> = ({ active, payload, currency }) => {
  const point = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!point) return null;

  return (
    <div className="glass-modal rounded-2xl px-3.5 py-2.5 space-y-1.5 min-w-[156px]">
      <p className="text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
        {point.fullLabel}
      </p>
      <div className="space-y-1 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#6D6771] dark:text-[#A29CA8]">Expenses</span>
          <span className="font-semibold text-[#8E4865] dark:text-[#F1B8CE]">
            −{formatMoney(point.expense, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#6D6771] dark:text-[#A29CA8]">Income</span>
          <span className="font-semibold text-[#386396] dark:text-[#A9CEF7]">
            +{formatMoney(point.income, currency)}
          </span>
        </div>
        <div className="pt-1 border-t border-[#29252B]/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-4">
          <span className="text-[#6D6771] dark:text-[#A29CA8]">Net</span>
          <span
            className={`font-semibold ${
              point.net < 0
                ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                : 'text-[#4B3B78] dark:text-[#D5C7F2]'
            }`}
          >
            {point.net > 0 ? '+' : ''}
            {formatMoney(point.net, currency)}
          </span>
        </div>
      </div>
    </div>
  );
};

interface ForecastTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: SpendingForecastPoint }>;
  currency: CurrencyCode;
}

const ForecastTooltip: React.FC<ForecastTooltipProps> = ({ active, payload, currency }) => {
  const point = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!point) return null;

  return (
    <div className="glass-modal rounded-2xl px-3.5 py-2.5 space-y-1.5 min-w-[164px]">
      <p className="text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
        {point.fullLabel}
      </p>
      <div className="space-y-1 text-xs tabular-nums">
        {point.actual !== null && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#6D6771] dark:text-[#A29CA8]">
              {point.isCurrent ? 'Spent so far' : 'Actual'}
            </span>
            <span className="font-semibold text-[#8E4865] dark:text-[#F1B8CE]">
              {formatMoney(point.actual, currency)}
            </span>
          </div>
        )}
        {point.forecast !== null && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#6D6771] dark:text-[#A29CA8]">
              {point.isCurrent ? 'Projected end' : 'Forecast'}
            </span>
            <span className="font-semibold text-[#4B3B78] dark:text-[#D5C7F2]">
              {formatMoney(point.forecast, currency)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
