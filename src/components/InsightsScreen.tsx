import React, { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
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
  getTodayLocalDate,
  parseLocalDate,
  shiftMonth,
} from '../utils/format';
import { CategoryBadge } from './CategoryIcon';
import { TransactionRow } from './TransactionRow';

type Period = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | 'All';
type BucketUnit = 'day' | 'month' | 'year';

interface InsightsScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  currency: CurrencyCode;
  onEditTransaction: (transaction: Transaction) => void;
}

interface DateRange {
  start: string;
  end: string;
  previousStart: string | null;
  previousEnd: string | null;
  bucketUnit: BucketUnit;
  allTime: boolean;
}

interface TrendPoint {
  label: string;
  tooltipLabel: string;
  income: number;
  expense: number;
}

interface CategoryTotal {
  category: Category;
  amount: number;
  count: number;
}

const PERIODS: Period[] = ['1D', '1W', '1M', '3M', '6M', '1Y', 'All'];
const CHART_COLORS = [
  '#D88EAA',
  '#80A9D7',
  '#A99AD2',
  '#D5A77B',
  '#78A99A',
  '#D18D83',
  '#91A66E',
  '#9B91A5',
];

function localDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function shiftDay(dateKey: string, amount: number): string {
  const date = parseLocalDate(dateKey);
  date.setDate(date.getDate() + amount);
  return localDate(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(start: string, end: string): number {
  const from = parseLocalDate(start);
  const to = parseLocalDate(end);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.floor((toUtc - fromUtc) / 86_400_000) + 1;
}

function getDateRange(period: Period, transactions: Transaction[], today: string): DateRange {
  const currentMonth = today.slice(0, 7);
  if (period === '1D') {
    const previous = shiftDay(today, -1);
    return { start: today, end: today, previousStart: previous, previousEnd: previous, bucketUnit: 'day', allTime: false };
  }
  if (period === '1W') {
    const start = shiftDay(today, -6);
    return { start, end: today, previousStart: shiftDay(start, -7), previousEnd: shiftDay(start, -1), bucketUnit: 'day', allTime: false };
  }
  if (period === '1M') {
    const start = `${currentMonth}-01`;
    const previousMonth = shiftMonth(currentMonth, -1);
    const dayOfMonth = Number(today.slice(-2));
    const [previousYear, previousMonthNumber] = previousMonth.split('-').map(Number);
    const previousDay = Math.min(dayOfMonth, new Date(previousYear, previousMonthNumber, 0).getDate());
    return {
      start,
      end: today,
      previousStart: `${previousMonth}-01`,
      previousEnd: `${previousMonth}-${String(previousDay).padStart(2, '0')}`,
      bucketUnit: 'day',
      allTime: false,
    };
  }
  if (period !== 'All') {
    const monthCount = period === '3M' ? 3 : period === '6M' ? 6 : 12;
    const startMonth = shiftMonth(currentMonth, 1 - monthCount);
    const start = `${startMonth}-01`;
    const previousEnd = shiftDay(start, -1);
    const previousStartMonth = shiftMonth(startMonth, -monthCount);
    return {
      start,
      end: today,
      previousStart: `${previousStartMonth}-01`,
      previousEnd,
      bucketUnit: 'month',
      allTime: false,
    };
  }

  const datedTransactions = transactions.map((transaction) => transaction.date).sort();
  const start = datedTransactions[0] ?? today;
  const end = datedTransactions[datedTransactions.length - 1] > today
    ? datedTransactions[datedTransactions.length - 1]
    : today;
  const startMonth = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7));
  const endMonth = Number(end.slice(0, 4)) * 12 + Number(end.slice(5, 7));
  return {
    start,
    end,
    previousStart: null,
    previousEnd: null,
    bucketUnit: endMonth - startMonth > 24 ? 'year' : 'month',
    allTime: true,
  };
}

function inRange(transaction: Transaction, start: string, end: string): boolean {
  return transaction.date >= start && transaction.date <= end;
}

function sumAmounts(transactions: Transaction[], type?: TransactionType): number {
  return transactions.reduce(
    (total, transaction) =>
      transaction.type === type || type === undefined ? total + transaction.amount : total,
    0
  );
}

function comparisonLabel(
  current: number,
  previous: number,
  hasCurrentActivity = current !== 0,
  hasPreviousActivity = previous !== 0
): string {
  if (!hasPreviousActivity) {
    return hasCurrentActivity ? 'No previous activity' : 'No activity in either period';
  }
  if (previous === 0) return current === 0 ? 'No change from previous' : 'No previous net to compare';
  const change = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(change * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}% vs previous`;
}

function comparisonTone(current: number, previous: number, lowerIsBetter = false): string {
  if (previous === 0 || current === previous) return 'text-[#89838D] dark:text-[#A29CA8]';
  const improved = lowerIsBetter ? current < previous : current > previous;
  return improved ? 'text-[#397760] dark:text-[#91C7AC]' : 'text-[#9B5269] dark:text-[#F1B8CE]';
}

function formatChangePercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

function displayDate(dateKey: string): string {
  return parseLocalDate(dateKey).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function displayRange(range: DateRange, period: Period, hasTransactions: boolean): string {
  if (period === 'All' && !hasTransactions) return 'All available history';
  if (period === '1D') {
    return `Today · ${parseLocalDate(range.end).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
  const label = `${displayDate(range.start)} – ${displayDate(range.end)}`;
  return period === 'All' ? `All history · ${label}` : label;
}

function makeTrendPoints(
  transactions: Transaction[],
  range: DateRange,
  period: Period,
  type?: TransactionType,
  categoryId?: string
): TrendPoint[] {
  const points: TrendPoint[] = [];
  const addPoint = (label: string, tooltipLabel: string, matching: Transaction[]) => {
    points.push({
      label,
      tooltipLabel,
      income: sumAmounts(matching, 'income'),
      expense: sumAmounts(matching, 'expense'),
    });
  };
  const matches = (transaction: Transaction) =>
    inRange(transaction, range.start, range.end) &&
    (!type || transaction.type === type) &&
    (!categoryId || transaction.categoryId === categoryId);

  if (range.bucketUnit === 'day') {
    for (let day = range.start; day <= range.end; day = shiftDay(day, 1)) {
      const dailyTransactions = transactions.filter((transaction) => transaction.date === day && matches(transaction));
      const date = parseLocalDate(day);
      addPoint(
        period === '1D' ? 'Today' : String(date.getDate()),
        date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        dailyTransactions
      );
    }
  } else if (range.bucketUnit === 'month') {
    const endMonth = range.end.slice(0, 7);
    for (let monthKey = range.start.slice(0, 7); monthKey <= endMonth; monthKey = shiftMonth(monthKey, 1)) {
      const monthTransactions = transactions.filter((transaction) => transaction.date.startsWith(monthKey) && matches(transaction));
      const monthDate = parseLocalDate(`${monthKey}-01`);
      addPoint(
        monthDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        formatMonthLabel(monthKey),
        monthTransactions
      );
    }
  } else {
    const firstYear = Number(range.start.slice(0, 4));
    const lastYear = Number(range.end.slice(0, 4));
    for (let year = firstYear; year <= lastYear; year += 1) {
      const yearTransactions = transactions.filter((transaction) => transaction.date.startsWith(String(year)) && matches(transaction));
      addPoint(String(year), String(year), yearTransactions);
    }
  }
  return points;
}

interface TrendChartProps {
  points: TrendPoint[];
  currency: CurrencyCode;
  period: Period;
  bucketUnit: BucketUnit;
  showLegend?: boolean;
  compact?: boolean;
}

const TrendChart: React.FC<TrendChartProps> = ({
  points,
  currency,
  period,
  bucketUnit,
  showLegend = true,
  compact = false,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const plot = { left: 62, top: 20, width: 520, height: compact ? 130 : 156 };
  const baseline = plot.top + plot.height;
  const maxAmount = Math.max(0, ...points.flatMap((point) => [point.income, point.expense]));
  const scaleMax = maxAmount > 0 ? maxAmount * 1.18 : 1;
  const slot = plot.width / Math.max(points.length, 1);
  const barWidth = Math.max(2.5, Math.min(12, slot * (points.length > 18 ? 0.28 : 0.3)));
  const labelStep = bucketUnit === 'day'
    ? period === '1M' ? 5 : 1
    : Math.max(1, Math.ceil(points.length / 8));
  const selectedPoint = activeIndex === null ? null : points[activeIndex];

  return (
    <div className="relative min-w-0">
      {selectedPoint && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-xl border border-white/80 bg-[#FFFAF8]/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-[#211F28]/95"
        >
          <div className="mb-1 text-center font-medium text-[#514B55] dark:text-[#D4CFD9]">
            {selectedPoint.tooltipLabel}
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            {selectedPoint.income > 0 && (
              <span className="text-[#386396] dark:text-[#A9CEF7]">
                Income {formatMoney(selectedPoint.income, currency)}
              </span>
            )}
            {selectedPoint.expense > 0 && (
              <span className="text-[#8E4865] dark:text-[#F1B8CE]">
                Expenses {formatMoney(selectedPoint.expense, currency)}
              </span>
            )}
            {selectedPoint.income === 0 && selectedPoint.expense === 0 && (
              <span className="text-[#89838D]">No transactions</span>
            )}
          </div>
        </div>
      )}
      <svg
        viewBox={`0 0 600 ${compact ? 202 : 228}`}
        role="img"
        aria-label={`${showLegend ? 'Income and expenses' : 'Selected category'} over time`}
        className="block w-full overflow-visible"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = baseline - fraction * plot.height;
          return (
            <g key={fraction}>
              <line
                x1={plot.left}
                x2={plot.left + plot.width}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray={fraction === 0 ? undefined : '3 5'}
              />
              <text
                x={plot.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="currentColor"
                fillOpacity="0.56"
                fontSize="9"
              >
                {formatMoney(scaleMax * fraction, currency)}
              </text>
            </g>
          );
        })}
        {points.map((point, index) => {
          const center = plot.left + slot * (index + 0.5);
          const incomeHeight = (point.income / scaleMax) * plot.height;
          const expenseHeight = (point.expense / scaleMax) * plot.height;
          return (
            <g
              key={`${point.label}-${index}`}
              role="button"
              tabIndex={0}
              aria-label={`${period === '1M' ? `Day ${point.label}` : point.label}: income ${formatMoney(point.income, currency)}, expenses ${formatMoney(point.expense, currency)}`}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
              onClick={() => setActiveIndex(activeIndex === index ? null : index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setActiveIndex(activeIndex === index ? null : index);
                }
                if (event.key === 'Escape') setActiveIndex(null);
              }}
              className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <rect
                x={center - barWidth - 1}
                y={baseline - incomeHeight}
                width={barWidth}
                height={Math.max(incomeHeight, point.income > 0 ? 1 : 0)}
                rx="3"
                fill="#80A9D7"
                opacity={activeIndex === index ? 1 : 0.82}
                style={{ transition: 'height 180ms ease, opacity 180ms ease' }}
              />
              <rect
                x={center + 1}
                y={baseline - expenseHeight}
                width={barWidth}
                height={Math.max(expenseHeight, point.expense > 0 ? 1 : 0)}
                rx="3"
                fill="#D88EAA"
                opacity={activeIndex === index ? 1 : 0.82}
                style={{ transition: 'height 180ms ease, opacity 180ms ease' }}
              />
              {index % labelStep === 0 && (
                <text
                  x={center}
                  y={baseline + 20}
                  textAnchor="middle"
                  fill="currentColor"
                  fillOpacity="0.62"
                  fontSize="9"
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="-mt-1 flex justify-between px-2 text-[10px] text-[#89838D] dark:text-[#A29CA8]">
        <span>Amount ({currency})</span>
        <span>{bucketUnit === 'day' ? 'Date' : bucketUnit === 'month' ? 'Month' : 'Year'}</span>
      </div>
      {showLegend && (
        <div className="mt-1 flex justify-center gap-5 text-xs text-[#6D6771] dark:text-[#A29CA8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#80A9D7]" aria-hidden="true" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#D88EAA]" aria-hidden="true" />
            Expenses
          </span>
        </div>
      )}
    </div>
  );
};

interface SummaryPanelProps {
  label: string;
  amount: number;
  comparison: string;
  tone: 'income' | 'expense' | 'savings';
  currency: CurrencyCode;
  previousAmount: number;
}

const SummaryPanel: React.FC<SummaryPanelProps> = ({
  label,
  amount,
  comparison,
  tone,
  currency,
  previousAmount,
}) => {
  const colors = {
    income: 'bg-[#E5F0FC]/65 dark:bg-[#BBD3F0]/[0.09] text-[#386396] dark:text-[#A9CEF7]',
    expense: 'bg-[#FCE8F0]/70 dark:bg-[#EABFD0]/[0.09] text-[#8E4865] dark:text-[#F1B8CE]',
    savings: 'bg-[#EEE9FA]/70 dark:bg-[#C9B9E8]/[0.1] text-[#5E4B8A] dark:text-[#D5C7F2]',
  };
  const Icon = tone === 'expense' ? TrendingDown : TrendingUp;

  return (
    <section className={`glass-surface min-w-0 rounded-2xl p-2.5 ${colors[tone]}`}>
      <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium leading-tight text-[#6D6771] dark:text-[#A29CA8]">
        <Icon className="h-3 w-3 shrink-0" strokeWidth={1.8} aria-hidden="true" />
        <span className="min-w-0 whitespace-normal">{label}</span>
      </div>
      <div className="mt-2 wrap-break-word text-sm font-semibold leading-tight tracking-tight tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
        {formatMoney(amount, currency)}
      </div>
      <div
        className={`mt-2 min-h-6 whitespace-normal wrap-break-word text-[10px] leading-tight tabular-nums ${comparisonTone(
          amount,
          previousAmount,
          tone === 'expense'
        )}`}
      >
        {comparison}
      </div>
    </section>
  );
};

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  transactions,
  categories,
  subcategories,
  currency,
  onEditTransaction,
}) => {
  const today = getTodayLocalDate();
  const [period, setPeriod] = useState<Period>('1M');
  const [selectedType, setSelectedType] = useState<TransactionType>('expense');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [showAllTransactions, setShowAllTransactions] = useState(false);

  const range = useMemo(
    () => getDateRange(period, transactions, today),
    [period, transactions, today]
  );
  const currentTransactions = useMemo(
    () => transactions.filter((transaction) => inRange(transaction, range.start, range.end)),
    [transactions, range]
  );
  const previousTransactions = useMemo(
    () => range.previousStart && range.previousEnd
      ? transactions.filter((transaction) => inRange(transaction, range.previousStart!, range.previousEnd!))
      : [],
    [transactions, range]
  );
  const totals = useMemo(
    () => ({
      income: sumAmounts(currentTransactions, 'income'),
      expense: sumAmounts(currentTransactions, 'expense'),
      previousIncome: sumAmounts(previousTransactions, 'income'),
      previousExpense: sumAmounts(previousTransactions, 'expense'),
    }),
    [currentTransactions, previousTransactions]
  );
  const currentSavings = totals.income - totals.expense;
  const previousSavings = totals.previousIncome - totals.previousExpense;
  const savingsRate = totals.income > 0 ? (currentSavings / totals.income) * 100 : null;

  const trendPoints = useMemo(
    () => makeTrendPoints(transactions, range, period),
    [transactions, range, period]
  );
  const categoryTotals = useMemo(() => {
    const totalsByCategory = new Map<string, { amount: number; count: number }>();
    for (const transaction of currentTransactions) {
      if (transaction.type !== selectedType) continue;
      const current = totalsByCategory.get(transaction.categoryId) ?? { amount: 0, count: 0 };
      current.amount += transaction.amount;
      current.count += 1;
      totalsByCategory.set(transaction.categoryId, current);
    }
    return [...categories]
      .filter((category) => category.type === selectedType)
      .map((category) => {
        const total = totalsByCategory.get(category.id) ?? { amount: 0, count: 0 };
        return { category, ...total };
      })
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [categories, currentTransactions, selectedType]);

  const expenseCategoryTotals = useMemo(() => {
    const totalsByCategory = new Map<string, { amount: number; count: number }>();
    for (const transaction of currentTransactions) {
      if (transaction.type !== 'expense') continue;
      const current = totalsByCategory.get(transaction.categoryId) ?? { amount: 0, count: 0 };
      current.amount += transaction.amount;
      current.count += 1;
      totalsByCategory.set(transaction.categoryId, current);
    }
    return categories
      .filter((category) => category.type === 'expense')
      .map((category) => ({
        category,
        ...(totalsByCategory.get(category.id) ?? { amount: 0, count: 0 }),
      }))
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [categories, currentTransactions]);

  const selectedCategory = categoryTotals.find((entry) => entry.category.id === selectedCategoryId)
    ?? categoryTotals[0]
    ?? null;
  const selectedCategoryTransactions = selectedCategory
    ? currentTransactions.filter((transaction) => transaction.categoryId === selectedCategory.category.id)
    : [];
  const previousCategoryTransactions = selectedCategory
    ? previousTransactions.filter(
        (transaction) =>
          transaction.categoryId === selectedCategory.category.id &&
          transaction.type === selectedType
      )
    : [];
  const previousCategoryTotal = sumAmounts(previousCategoryTransactions);
  const categoryTrendPoints = useMemo(
    () =>
      selectedCategory
        ? makeTrendPoints(
            transactions,
            range,
            period,
            selectedType,
            selectedCategory.category.id
          )
        : [],
    [transactions, range, period, selectedType, selectedCategory]
  );
  const categorySubtotals = useMemo(() => {
    if (!selectedCategory) return [];
    const names = new Map(subcategories.map((subcategory) => [subcategory.id, subcategory.name]));
    const grouped = new Map<string, number>();
    for (const transaction of selectedCategoryTransactions) {
      const name = transaction.subcategoryId
        ? names.get(transaction.subcategoryId) ?? 'Other subcategory'
        : 'No subcategory';
      grouped.set(name, (grouped.get(name) ?? 0) + transaction.amount);
    }
    return [...grouped.entries()].sort((a, b) => b[1] - a[1]);
  }, [selectedCategory, selectedCategoryTransactions, subcategories]);
  const visibleTransactions = showAllTransactions
    ? selectedCategoryTransactions
    : selectedCategoryTransactions.slice(0, 4);
  const hasTrendData = trendPoints.some((point) => point.income > 0 || point.expense > 0);
  const totalExpenses = totals.expense;
  const categoryChanges = useMemo(() => {
    const currentByCategory = new Map<string, { amount: number; count: number }>();
    const previousByCategory = new Map<string, { amount: number; count: number }>();
    for (const transaction of currentTransactions) {
      const current = currentByCategory.get(transaction.categoryId) ?? { amount: 0, count: 0 };
      current.amount += transaction.amount;
      current.count += 1;
      currentByCategory.set(transaction.categoryId, current);
    }
    for (const transaction of previousTransactions) {
      const previous = previousByCategory.get(transaction.categoryId) ?? { amount: 0, count: 0 };
      previous.amount += transaction.amount;
      previous.count += 1;
      previousByCategory.set(transaction.categoryId, previous);
    }
    return categories.flatMap((category) => {
      const current = currentByCategory.get(category.id) ?? { amount: 0, count: 0 };
      const previous = previousByCategory.get(category.id) ?? { amount: 0, count: 0 };
      if (previous.amount <= 0 || previous.count < 2) return [];
      const change = ((current.amount - previous.amount) / previous.amount) * 100;
      return Math.abs(change) >= 25
        ? [{ category, current: current.amount, previous: previous.amount, change }]
        : [];
    }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 4);
  }, [categories, currentTransactions, previousTransactions]);
  const incomeConsistency = useMemo(() => {
    const hasNoAllTimeHistory = range.allTime && transactions.length === 0;
    return {
      active: trendPoints.filter((point) => point.income > 0).length,
      total: hasNoAllTimeHistory ? 0 : trendPoints.length,
      unit: range.bucketUnit === 'day' ? 'days' : range.bucketUnit === 'month' ? 'months' : 'years',
    };
  }, [trendPoints, range, transactions.length]);
  const topExpenseCategory = expenseCategoryTotals[0];
  const topExpenseShare = topExpenseCategory && totalExpenses > 0
    ? (topExpenseCategory.amount / totalExpenses) * 100
    : null;
  const spendingObservation = (() => {
    const notes: string[] = [];
    if (topExpenseCategory && topExpenseShare !== null) {
      notes.push(`${topExpenseCategory.category.name} is your largest expense category at ${topExpenseShare.toFixed(1)}% of spending.`);
    } else if (totals.expense === 0) {
      notes.push('No expenses were recorded in this period.');
    }
    if (!range.allTime && totals.previousExpense > 0) {
      const change = ((totals.expense - totals.previousExpense) / totals.previousExpense) * 100;
      notes.push(`Total spending is ${formatChangePercent(change)} compared with the previous period.`);
    } else if (!range.allTime && totals.expense > 0) {
      notes.push('There is no previous expense activity to compare yet.');
    }
    return notes.join(' ');
  })();
  const previousCategoryCounts = new Map<string, number>();
  for (const transaction of previousTransactions) {
    previousCategoryCounts.set(
      transaction.categoryId,
      (previousCategoryCounts.get(transaction.categoryId) ?? 0) + 1
    );
  }
  const hasCategoryComparisonBase = categories.some(
    (category) => (previousCategoryCounts.get(category.id) ?? 0) >= 2
  );

  return (
    <div className="space-y-6 pb-3">
      <header className="space-y-3 px-1">
        <div className="flex items-end justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#89838D] dark:text-[#A29CA8]">
            Your money, in perspective
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
            Insights
          </h1>
        </div>
        <div className="-mx-1 flex gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-white/75 bg-white/45 p-1 dark:border-white/8 dark:bg-white/4" role="group" aria-label="Insights period">
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
              className={`min-h-9 min-w-9 shrink-0 rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                period === option
                  ? 'bg-white/90 text-[#4B3B78] shadow-sm dark:bg-white/11 dark:text-[#D5C7F2]'
                  : 'text-[#6D6771] hover:bg-white/55 dark:text-[#A29CA8] dark:hover:bg-white/6'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      <div className="rounded-xl bg-white/40 px-3 py-2 text-xs font-medium text-[#514B55] dark:bg-white/4 dark:text-[#D4CFD9]" aria-live="polite">
        {displayRange(range, period, transactions.length > 0)}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <SummaryPanel
          label="Income"
          amount={totals.income}
          previousAmount={totals.previousIncome}
          comparison={period === 'All' ? 'All history' : comparisonLabel(
            totals.income,
            totals.previousIncome,
            totals.income > 0,
            totals.previousIncome > 0
          )}
          tone="income"
          currency={currency}
        />
        <SummaryPanel
          label="Expenses"
          amount={totals.expense}
          previousAmount={totals.previousExpense}
          comparison={period === 'All' ? 'All history' : comparisonLabel(
            totals.expense,
            totals.previousExpense,
            totals.expense > 0,
            totals.previousExpense > 0
          )}
          tone="expense"
          currency={currency}
        />
        <SummaryPanel
          label="Net savings"
          amount={currentSavings}
          previousAmount={previousSavings}
          comparison={period === 'All' ? 'All history' : comparisonLabel(
            currentSavings,
            previousSavings,
            currentTransactions.length > 0,
            previousTransactions.length > 0
          )}
          tone="savings"
          currency={currency}
        />
      </div>

      <section className="glass-subtle rounded-2xl p-4" aria-label="Savings and spending insights">
        <div className="grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#89838D] dark:text-[#A29CA8]">Savings rate</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#4B3B78] dark:text-[#D5C7F2]">
              {savingsRate === null ? '—' : `${formatChangePercent(savingsRate)}`}
                          {savingsRate === null ? '—' : `${Math.round(savingsRate * 10) / 10}%`}
            </p>
            <p className="mt-0.5 text-[11px] text-[#89838D] dark:text-[#A29CA8]">
              {savingsRate === null ? 'Income is needed to calculate this.' : 'Net savings divided by income'}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#89838D] dark:text-[#A29CA8]">Income consistency</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
              {incomeConsistency.active} of {incomeConsistency.total} {incomeConsistency.unit}
            </p>
            <p className="mt-0.5 text-[11px] text-[#89838D] dark:text-[#A29CA8]">
              {incomeConsistency.active === 0
                ? 'No income recorded in this period.'
                : incomeConsistency.active < 2
                  ? 'More recorded periods are needed to assess cadence.'
                  : 'Periods with at least one income transaction.'}
            </p>
          </div>
        </div>
        <div className="mt-4 border-t border-[#29252B]/6 pt-3 dark:border-white/8">
          <h2 className="text-xs font-semibold text-[#514B55] dark:text-[#D4CFD9]">Spending observation</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#6D6771] dark:text-[#A29CA8]">
            {spendingObservation || 'Not enough expense history to form an observation.'}
          </p>
        </div>
        <div className="mt-4 border-t border-[#29252B]/6 pt-3 dark:border-white/8">
          <h2 className="text-xs font-semibold text-[#514B55] dark:text-[#D4CFD9]">Notable category changes</h2>
          {categoryChanges.length > 0 ? (
            <div className="mt-2 space-y-2">
              {categoryChanges.map(({ category, current, previous, change }) => {
                const favorable = category.type === 'income' ? change > 0 : change < 0;
                return (
                  <div key={category.id} className="flex items-center justify-between gap-3 text-xs">
                    <span className="min-w-0 truncate text-[#514B55] dark:text-[#D4CFD9]">
                      {category.name} <span className="text-[10px] text-[#89838D]">· {category.type}</span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block font-medium text-[#29252B] dark:text-[#F5F2F8]">{formatMoney(current, currency)}</span>
                      <span className="block text-[10px] text-[#89838D] dark:text-[#A29CA8]">
                        from {formatMoney(previous, currency)} ·{' '}
                        <span className={favorable ? 'text-[#397760] dark:text-[#91C7AC]' : 'text-[#9B5269] dark:text-[#F1B8CE]'}>
                          {formatChangePercent(change)}
                        </span>
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-[#89838D] dark:text-[#A29CA8]">
              {hasCategoryComparisonBase
                ? 'No category changes of 25% or more with comparable activity.'
                : range.allTime
                  ? 'All history has no preceding period for comparison.'
                  : 'More previous activity is needed for meaningful category comparisons.'}
            </p>
          )}
        </div>
      </section>

      <section className="glass-surface rounded-2xl p-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
            Income &amp; expenses
          </h2>
          <span className="text-xs text-[#89838D] dark:text-[#A29CA8]">
            {range.bucketUnit === 'day' ? (period === '1D' ? 'Daily total' : 'Daily totals') : range.bucketUnit === 'month' ? 'Monthly totals' : 'Yearly totals'}
          </span>
        </div>
        {hasTrendData ? (
          <TrendChart points={trendPoints} currency={currency} period={period} bucketUnit={range.bucketUnit} />
        ) : (
          <div className="flex min-h-55 flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-[#514B55] dark:text-[#D4CFD9]">No transactions in this period</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#89838D] dark:text-[#A29CA8]">
              Add income or expenses to see how your activity changes over time.
            </p>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">
            Category breakdown
          </h2>
          <p className="mt-1 text-xs text-[#89838D] dark:text-[#A29CA8]">
            Tap a category to explore its activity.
          </p>
        </div>

        <div className="glass-surface grid gap-4 rounded-2xl p-4">
          {totalExpenses > 0 ? (
            <div className="mx-auto w-full max-w-55">
              <svg viewBox="0 0 180 180" role="img" aria-label="Expense share by category" className="block w-full">
                <circle cx="90" cy="90" r="68" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="22" />
                {expenseCategoryTotals
                  .reduce<{ offset: number; paths: React.ReactNode[] }>(
                    (result, entry, index) => {
                      const fraction = entry.amount / totalExpenses;
                      const segment = fraction * 427.26;
                      result.paths.push(
                        <circle
                          key={entry.category.id}
                          cx="90"
                          cy="90"
                          r="68"
                          fill="none"
                          stroke={CHART_COLORS[index % CHART_COLORS.length]}
                          strokeWidth={selectedType === 'expense' && selectedCategory?.category.id === entry.category.id ? 25 : 21}
                          strokeDasharray={`${segment} ${427.26 - segment}`}
                          strokeDashoffset={-result.offset}
                          transform="rotate(-90 90 90)"
                          className="transition-all duration-200"
                        />
                      );
                      result.offset += segment;
                      return result;
                    },
                    { offset: 0, paths: [] }
                  ).paths}
                <text x="90" y="85" textAnchor="middle" fill="currentColor" fontSize="10" opacity="0.6">Total spent</text>
                <text x="90" y="105" textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="600">
                  {formatMoney(totalExpenses, currency)}
                </text>
              </svg>
            </div>
          ) : (
            <div className="flex min-h-45 items-center justify-center px-4 text-center text-xs text-[#89838D] dark:text-[#A29CA8]">
              No expenses to break down for this period.
            </div>
          )}
          <div className="min-w-0">
            {expenseCategoryTotals.length > 0 ? (
              <div className="max-h-75 space-y-1 overflow-y-auto pr-1">
                {expenseCategoryTotals.map((entry, index) => {
                    const percentage = totalExpenses > 0 ? (entry.amount / totalExpenses) * 100 : 0;
                    const active = selectedType === 'expense' && selectedCategory?.category.id === entry.category.id;
                    return (
                      <button
                        key={entry.category.id}
                        type="button"
                        onClick={() => {
                          setSelectedType('expense');
                          setSelectedCategoryId(entry.category.id);
                          setShowAllTransactions(false);
                        }}
                        aria-pressed={active}
                        className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                          active ? 'bg-[#FCE8F0]/70 dark:bg-[#EABFD0]/10' : 'hover:bg-white/50 dark:hover:bg-white/4'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-[#29252B] dark:text-[#F5F2F8]">
                            {entry.category.name}
                          </span>
                          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[#29252B]/6 dark:bg-white/8">
                            <span className="block h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xs font-semibold tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
                            {formatMoney(entry.amount, currency)}
                          </span>
                          <span className="block text-[10px] tabular-nums text-[#89838D] dark:text-[#A29CA8]">
                            {percentage.toFixed(1)}%
                          </span>
                        </span>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <p className="px-2 py-4 text-center text-xs text-[#89838D] dark:text-[#A29CA8]">No category activity yet.</p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h2 className="text-[15px] font-semibold text-[#29252B] dark:text-[#F5F2F8]">Category trends</h2>
            <p className="mt-1 text-xs text-[#89838D] dark:text-[#A29CA8]">Explore any income or expense category.</p>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/75 bg-white/45 p-1 dark:border-white/8 dark:bg-white/4" role="group" aria-label="Category type">
            {(['expense', 'income'] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={selectedType === type}
                onClick={() => {
                  setSelectedType(type);
                  setSelectedCategoryId(null);
                  setShowAllTransactions(false);
                }}
                className={`min-h-8.5 rounded-lg px-3 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                  selectedType === type
                    ? type === 'expense'
                      ? 'bg-[#FCE8F0] text-[#8E4865] dark:bg-[#EABFD0]/20 dark:text-[#F1B8CE]'
                      : 'bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/20 dark:text-[#A9CEF7]'
                    : 'text-[#6D6771] dark:text-[#A29CA8]'
                }`}
              >
                {type === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          {categoryTotals.length === 0 ? (
            <div className="flex min-h-35 flex-col items-center justify-center text-center">
              <p className="text-sm font-medium text-[#514B55] dark:text-[#D4CFD9]">No {selectedType} categories in this period</p>
              <p className="mt-1 max-w-xs text-xs text-[#89838D] dark:text-[#A29CA8]">Category trends will appear when you record activity.</p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select category">
                {categoryTotals.map((entry) => (
                  <button
                    key={entry.category.id}
                    type="button"
                    aria-pressed={selectedCategory?.category.id === entry.category.id}
                    onClick={() => {
                      setSelectedCategoryId(entry.category.id);
                      setShowAllTransactions(false);
                    }}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                      selectedCategory?.category.id === entry.category.id
                        ? selectedType === 'expense'
                          ? 'border-[#EABFD0] bg-[#FCE8F0]/75 text-[#7A3B56] dark:border-[#EABFD0]/30 dark:bg-[#EABFD0]/10 dark:text-[#F1B8CE]'
                          : 'border-[#BBD3F0] bg-[#E5F0FC]/75 text-[#2F5787] dark:border-[#BBD3F0]/30 dark:bg-[#BBD3F0]/10 dark:text-[#A9CEF7]'
                        : 'border-white/75 bg-white/45 text-[#6D6771] hover:bg-white/75 dark:border-white/8 dark:bg-white/3 dark:text-[#A29CA8]'
                    }`}
                  >
                    <CategoryBadge icon={entry.category.icon} type={entry.category.type} size="sm" />
                    {entry.category.name}
                  </button>
                ))}
              </div>

              {selectedCategory && (
                <motion.div key={selectedCategory.category.id} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                  <div className="grid grid-cols-2 gap-x-5 gap-y-3 border-b border-[#29252B]/6 pb-4 dark:border-white/8">
                    <div className="col-span-2 min-w-0">
                      <p className="text-[11px] text-[#89838D] dark:text-[#A29CA8]">Total this period</p>
                      <p className="mt-1 truncate text-base font-semibold tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
                        {formatMoney(selectedCategory.amount, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#89838D] dark:text-[#A29CA8]">Change</p>
                      <p className={`mt-1 text-xs font-medium tabular-nums ${comparisonTone(selectedCategory.amount, previousCategoryTotal, selectedType === 'expense')}`}>
                        {period === 'All'
                          ? 'All history'
                          : comparisonLabel(
                              selectedCategory.amount,
                              previousCategoryTotal,
                              selectedCategory.count > 0,
                              previousCategoryTransactions.length > 0
                            )}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#89838D] dark:text-[#A29CA8]">Transactions</p>
                      <p className="mt-1 text-sm font-medium tabular-nums text-[#29252B] dark:text-[#F5F2F8]">
                        {selectedCategory.count}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#89838D] dark:text-[#A29CA8]">Previous period</p>
                      <p className="mt-1 truncate text-sm font-medium tabular-nums text-[#514B55] dark:text-[#D4CFD9]">
                        {formatMoney(previousCategoryTotal, currency)}
                      </p>
                    </div>
                  </div>

                  {selectedCategoryTransactions.length > 0 ? (
                    <div className="pt-4">
                      <p className="mb-1 px-1 text-xs font-medium text-[#6D6771] dark:text-[#A29CA8]">Trend over time</p>
                      <TrendChart
                        points={categoryTrendPoints}
                        currency={currency}
                        period={period}
                        bucketUnit={range.bucketUnit}
                        showLegend={false}
                        compact
                      />
                    </div>
                  ) : (
                    <p className="py-5 text-center text-xs text-[#89838D] dark:text-[#A29CA8]">No activity for this category in the selected period.</p>
                  )}

                  {categorySubtotals.length > 0 && (
                    <div className="mt-3 border-t border-[#29252B]/6 pt-3 dark:border-white/8">
                      <h3 className="mb-2 text-xs font-medium text-[#6D6771] dark:text-[#A29CA8]">Subcategories</h3>
                      <div className="grid gap-x-5 gap-y-1.5">
                        {categorySubtotals.map(([name, amount]) => (
                          <div key={name} className="flex min-w-0 items-center justify-between gap-3 text-xs">
                            <span className="truncate text-[#514B55] dark:text-[#D4CFD9]">{name}</span>
                            <span className="shrink-0 tabular-nums text-[#6D6771] dark:text-[#A29CA8]">{formatMoney(amount, currency)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-3 border-t border-[#29252B]/6 pt-3 dark:border-white/8">
                    <div className="mb-1 flex items-center justify-between gap-3 px-1">
                      <h3 className="text-xs font-medium text-[#6D6771] dark:text-[#A29CA8]">Related transactions</h3>
                      <span className="text-[10px] tabular-nums text-[#89838D] dark:text-[#A29CA8]">
                        {selectedCategoryTransactions.length}
                      </span>
                    </div>
                    {visibleTransactions.length > 0 ? (
                      <>
                        <div className="divide-y divide-[#29252B]/4 dark:divide-white/6">
                          {visibleTransactions.map((transaction) => (
                            <TransactionRow
                              key={transaction.id}
                              transaction={transaction}
                              category={selectedCategory.category}
                              subcategory={subcategories.find((subcategory) => subcategory.id === transaction.subcategoryId)}
                              currency={currency}
                              onSelect={onEditTransaction}
                            />
                          ))}
                        </div>
                        {selectedCategoryTransactions.length > 4 && (
                          <button
                            type="button"
                            onClick={() => setShowAllTransactions((current) => !current)}
                            className="mt-2 min-h-10 w-full rounded-xl text-xs font-medium text-[#5E4B8A] hover:bg-white/55 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:text-[#D5C7F2] dark:hover:bg-white/5"
                          >
                            {showAllTransactions ? 'Show fewer' : `Show all ${selectedCategoryTransactions.length} transactions`}
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="py-5 text-center text-xs text-[#89838D] dark:text-[#A29CA8]">No related transactions in this period.</p>
                    )}
                  </div>
                </motion.div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};