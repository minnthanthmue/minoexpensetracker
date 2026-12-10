import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  HandCoins,
  Plus,
  PieChart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';

import type {
  Category,
  CurrencyCode,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';

import type { Debt } from '../types/debt';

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
  transactions?: Transaction[];
  categories?: Category[];
  subcategories?: Subcategory[];
  currency: CurrencyCode;
  onEditTransaction: (transaction: Transaction) => void;

  // Opens the existing transaction modal in App.tsx.
  onAddTransaction: (type: TransactionType) => void;

  debts?: Debt[];
  debtsLoading?: boolean;
  onNavigate: (tab: 'debts') => void;
  onNavigateToHistory: (filter: { categoryId: string; start: string; end: string }) => void;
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

const PERIODS: Period[] = [
  '1D',
  '1W',
  '1M',
  '3M',
  '6M',
  '1Y',
  'All',
];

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

// Shared frosted-glass card surface.
const INSIGHT_CARD_CLASS = 'glass-panel';

function localDate(
  year: number,
  month: number,
  day: number
): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function shiftDay(dateKey: string, amount: number): string {
  const date = parseLocalDate(dateKey);
  date.setDate(date.getDate() + amount);

  return localDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function getDateRange(
  period: Period,
  transactions: Transaction[],
  today: string
): DateRange {
  const currentMonth = today.slice(0, 7);

  if (period === '1D') {
    const previous = shiftDay(today, -1);

    return {
      start: today,
      end: today,
      previousStart: previous,
      previousEnd: previous,
      bucketUnit: 'day',
      allTime: false,
    };
  }

  if (period === '1W') {
    const start = shiftDay(today, -6);

    return {
      start,
      end: today,
      previousStart: shiftDay(start, -7),
      previousEnd: shiftDay(start, -1),
      bucketUnit: 'day',
      allTime: false,
    };
  }

  if (period === '1M') {
    const start = `${currentMonth}-01`;
    const previousMonth = shiftMonth(currentMonth, -1);
    const dayOfMonth = Number(today.slice(-2));

    const [previousYear, previousMonthNumber] =
      previousMonth.split('-').map(Number);

    const previousDay = Math.min(
      dayOfMonth,
      new Date(previousYear, previousMonthNumber, 0).getDate()
    );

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
    const monthCount =
      period === '3M' ? 3 :
      period === '6M' ? 6 : 12;

    const startMonth = shiftMonth(
      currentMonth,
      1 - monthCount
    );

    const start = `${startMonth}-01`;
    const previousEnd = shiftDay(start, -1);
    const previousStartMonth = shiftMonth(
      startMonth,
      -monthCount
    );

    return {
      start,
      end: today,
      previousStart: `${previousStartMonth}-01`,
      previousEnd,
      bucketUnit: 'month',
      allTime: false,
    };
  }

  const datedTransactions = transactions
    .map((transaction) => transaction.date)
    .sort();

  const start = datedTransactions[0] ?? today;

  const end =
    datedTransactions[datedTransactions.length - 1] > today
      ? datedTransactions[datedTransactions.length - 1]
      : today;

  const startMonth =
    Number(start.slice(0, 4)) * 12 +
    Number(start.slice(5, 7));

  const endMonth =
    Number(end.slice(0, 4)) * 12 +
    Number(end.slice(5, 7));

  return {
    start,
    end,
    previousStart: null,
    previousEnd: null,
    bucketUnit:
      endMonth - startMonth > 24 ? 'year' : 'month',
    allTime: true,
  };
}

function inRange(
  transaction: Transaction,
  start: string,
  end: string
): boolean {
  return transaction.date >= start &&
    transaction.date <= end;
}

function sumAmounts(
  transactions: Transaction[],
  type?: TransactionType
): number {
  return transactions.reduce(
    (total, transaction) =>
      transaction.type === type || type === undefined
        ? total + transaction.amount
        : total,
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
    return hasCurrentActivity
      ? 'No previous activity'
      : 'No activity in either period';
  }

  if (previous === 0) {
    return current === 0
      ? 'No change from previous'
      : 'No previous net to compare';
  }

  const change =
    ((current - previous) / Math.abs(previous)) * 100;

  const rounded = Math.round(change * 10) / 10;

  return `${rounded > 0 ? '+' : ''}${rounded}% vs previous`;
}

function comparisonTone(
  current: number,
  previous: number,
  lowerIsBetter = false
): string {
  if (previous === 0 || current === previous) {
    return 'text-slate-500 ';
  }

  const improved = lowerIsBetter
    ? current < previous
    : current > previous;

  return improved
    ? 'text-[#397760] '
    : 'text-[#9B5269] ';
}

function formatChangePercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

function formatSavingsRate(value: number | null): string {
  return value === null
    ? '—'
    : `${(Math.round(value * 10) / 10).toFixed(1)}%`;
}

function getChartScaleMaximum(maxAmount: number): number {
  if (maxAmount <= 0) return 1;

  const target = maxAmount * 1.08;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const normalized = target / magnitude;

  const step =
    normalized <= 1 ? 1 :
    normalized <= 2 ? 2 :
    normalized <= 5 ? 5 : 10;

  return step * magnitude;
}

function formatAxisAmount(
  amount: number,
  currency: CurrencyCode
): string {
  const absolute = Math.abs(amount);

  if (absolute >= 1_000_000_000) {
    return `${formatMoney(amount / 1_000_000_000, currency)}b`;
  }

  if (absolute >= 1_000_000) {
    return `${formatMoney(amount / 1_000_000, currency)}m`;
  }

  if (absolute >= 1_000) {
    return `${formatMoney(amount / 1_000, currency)}k`;
  }

  return formatMoney(amount, currency);
}

function displayDate(dateKey: string): string {
  return parseLocalDate(dateKey).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function displayRange(
  range: DateRange,
  period: Period,
  hasTransactions: boolean
): string {
  if (period === 'All' && !hasTransactions) {
    return 'All available history';
  }

  if (period === '1D') {
    return `Today · ${parseLocalDate(range.end).toLocaleDateString(
      'en-US',
      {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }
    )}`;
  }

  const label =
    `${displayDate(range.start)} – ${displayDate(range.end)}`;

  return period === 'All'
    ? `All history · ${label}`
    : label;
}

function makeTrendPoints(
  transactions: Transaction[],
  range: DateRange,
  period: Period,
  type?: TransactionType,
  categoryId?: string
): TrendPoint[] {
  const points: TrendPoint[] = [];

  const addPoint = (
    label: string,
    tooltipLabel: string,
    matching: Transaction[]
  ) => {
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
    for (
      let day = range.start;
      day <= range.end;
      day = shiftDay(day, 1)
    ) {
      const dailyTransactions = transactions.filter(
        (transaction) =>
          transaction.date === day && matches(transaction)
      );

      const date = parseLocalDate(day);

      addPoint(
        period === '1D' ? 'Today' : String(date.getDate()),
        date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
        dailyTransactions
      );
    }
  } else if (range.bucketUnit === 'month') {
    const endMonth = range.end.slice(0, 7);

    for (
      let monthKey = range.start.slice(0, 7);
      monthKey <= endMonth;
      monthKey = shiftMonth(monthKey, 1)
    ) {
      const monthTransactions = transactions.filter(
        (transaction) =>
          transaction.date.startsWith(monthKey) &&
          matches(transaction)
      );

      const monthDate = parseLocalDate(`${monthKey}-01`);

      addPoint(
        monthDate.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
        formatMonthLabel(monthKey),
        monthTransactions
      );
    }
  } else {
    const firstYear = Number(range.start.slice(0, 4));
    const lastYear = Number(range.end.slice(0, 4));

    for (
      let year = firstYear;
      year <= lastYear;
      year += 1
    ) {
      const yearTransactions = transactions.filter(
        (transaction) =>
          transaction.date.startsWith(String(year)) &&
          matches(transaction)
      );

      addPoint(
        String(year),
        String(year),
        yearTransactions
      );
    }
  }

  return points;
}

/* ---------------------------------------------
   Reusable empty state
--------------------------------------------- */

interface InsightEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonLabel: string;
  onClick: () => void;
}

const InsightEmptyState: React.FC<InsightEmptyStateProps> = ({
  icon,
  title,
  description,
  buttonLabel,
  onClick,
}) => {
  return (
    <div role="status" className="flex min-h-[184px] flex-col items-center justify-center px-4 py-6 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1EBF5] text-[#887797]  ">
        {icon}
      </div>

      <h3 className="text-sm font-semibold text-[#39323F] ">
        {title}
      </h3>

      <p className="mt-1 max-w-[250px] text-xs leading-relaxed text-slate-600 ">
        {description}
      </p>

      <button
        type="button"
        onClick={onClick}
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#E8DFEE] bg-[#F7F2FA] px-4 py-2 text-xs font-semibold text-[#51415F] transition-colors hover:bg-[#EFE6F5] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]    "
      >
        <Plus size={14} strokeWidth={2} aria-hidden="true" />
        {buttonLabel}
      </button>
    </div>
  );
};

/* ---------------------------------------------
   Trend chart
--------------------------------------------- */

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
  const [activeIndex, setActiveIndex] =
    useState<number | null>(null);

  const plot = {
    left: 54,
    top: 18,
    width: 292,
    height: compact ? 140 : 176,
  };

  const baseline = plot.top + plot.height;

  const maxIncome = Math.max(0, ...points.map((point) => point.income));
  const maxExpense = Math.max(0, ...points.map((point) => point.expense));
  const combinedMax = Math.max(maxIncome, maxExpense);

  // The left axis represents income; expense bars use their own clearly
  // identified scale so smaller daily spending remains visible beside salary days.
  const scaleMax = showLegend
    ? getChartScaleMaximum(maxIncome > 0 ? maxIncome : maxExpense)
    : getChartScaleMaximum(combinedMax);
  const expenseScaleMax = showLegend && maxIncome > 0 && maxExpense > 0
    ? getChartScaleMaximum(maxExpense)
    : scaleMax;
  const slot = plot.width / Math.max(points.length, 1);

  const barWidth = Math.max(
    3,
    Math.min(8, slot * 0.32)
  );

  const labelStep =
    bucketUnit === 'day'
      ? period === '1M' ? 5 : 1
      : Math.max(1, Math.ceil(points.length / 8));

  const selectedPoint =
    activeIndex === null ? null : points[activeIndex];

  useEffect(() => {
    setActiveIndex(null);
  }, [points, period]);

  return (
    <div className="relative min-w-0">
      {selectedPoint && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-2 z-20 w-max max-w-[calc(100vw-56px)] -translate-x-1/2 rounded-xl border border-white/80 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xl  "
        >
          <div className="mb-1 text-center font-medium text-[#514B55] ">
            {selectedPoint.tooltipLabel}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 tabular-nums">
            {selectedPoint.income > 0 && (
              <span className="text-emerald-600 tabular-nums">
                Income +{formatMoney(selectedPoint.income, currency)}
              </span>
            )}

            {selectedPoint.expense > 0 && (
              <span className="text-slate-900 tabular-nums">
                Expenses −{formatMoney(selectedPoint.expense, currency)}
              </span>
            )}

            {selectedPoint.income === 0 &&
              selectedPoint.expense === 0 && (
                <span className="text-slate-500">
                  No transactions
                </span>
              )}
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 360 ${compact ? 220 : 256}`}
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
                strokeDasharray={
                  fraction === 0 ? undefined : '3 5'
                }
              />

              <text
                x={plot.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="currentColor"
                fillOpacity="0.56"
                fontSize="11"
              >
                {formatAxisAmount(scaleMax * fraction, currency)}
              </text>
            </g>
          );
        })}

        {points.map((point, index) => {
          const center =
            plot.left + slot * (index + 0.5);

          const incomeHeight =
            (point.income / scaleMax) * plot.height;

          const expenseHeight =
            (point.expense / expenseScaleMax) * plot.height;

          return (
            <g
              key={`${point.label}-${index}`}
              role="button"
              tabIndex={0}
              aria-label={`${point.tooltipLabel}: income ${formatMoney(point.income, currency)}, expenses ${formatMoney(point.expense, currency)}`}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
              onClick={() =>
                setActiveIndex(
                  activeIndex === index ? null : index
                )
              }
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' ||
                  event.key === ' '
                ) {
                  event.preventDefault();

                  setActiveIndex(
                    activeIndex === index ? null : index
                  );
                }

                if (event.key === 'Escape') {
                  setActiveIndex(null);
                }
              }}
              className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              <rect
                x={plot.left + slot * index}
                y={plot.top}
                width={slot}
                height={plot.height + 24}
                fill="transparent"
              />

              <rect
                x={center - barWidth - 1}
                y={baseline - incomeHeight}
                width={barWidth}
                height={Math.max(
                  incomeHeight,
                  point.income > 0 ? 1 : 0
                )}
                rx="3"
                fill="#80A9D7"
                opacity={activeIndex === index ? 1 : 0.82}
              />

              <rect
                x={center + 1}
                y={baseline - expenseHeight}
                width={barWidth}
                height={Math.max(
                  expenseHeight,
                  point.expense > 0 ? 1 : 0
                )}
                rx="3"
                fill="#D88EAA"
                opacity={activeIndex === index ? 1 : 0.82}
              />

              {(index === 0 || index === Math.floor((points.length - 1) / 2) || index === points.length - 1 || index % labelStep === 0) && (
                <text
                  x={center}
                  y={baseline + 20}
                  textAnchor="middle"
                  fill="currentColor"
                  fillOpacity="0.62"
                  fontSize="11"
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {showLegend && (
        <div className="mt-1 flex justify-center gap-5 text-xs text-slate-600 ">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#80A9D7]" />
            Income · left scale
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#D88EAA]" />
            Expenses · separate scale
          </span>
        </div>
      )}
    </div>
  );
};

/* ---------------------------------------------
   Summary cards
--------------------------------------------- */

interface SummaryPanelProps {
  label: string;
  amount: number;
  comparison: string;
  tone: 'income' | 'expense' | 'savings';
  currency: CurrencyCode;
  previousAmount: number;
  featured?: boolean;
}

const SummaryPanel: React.FC<SummaryPanelProps> = ({
  label,
  amount,
  comparison,
  tone,
  currency,
  previousAmount,
  featured = false,
}) => {
  const colors = {
    income: {
      icon: 'bg-[#E5F0FC] text-[#386396]  ',
      value: 'text-emerald-600 tabular-nums',
    },
    expense: {
      icon: 'bg-[#FCE8F0] text-[#8E4865]  ',
      value: 'text-[#D64560] tabular-nums',
    },
    savings: {
      icon: 'bg-[#EEE9FA] text-[#5E4B8A]  ',
      value: 'text-[#5E4B8A] ',
    },
  };

  const Icon =
    tone === 'expense' ? TrendingDown : TrendingUp;

  return (
    <section
      className={`${INSIGHT_CARD_CLASS} min-w-0 rounded-2xl p-3 ${
        featured
          ? 'col-span-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4'
          : ''
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${colors[tone].icon}`}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
        </span>

        <span className="min-w-0 text-[11px] font-medium text-slate-600 ">
          {label}
        </span>
      </div>

      <div
        className={`wrap-break-word text-base font-semibold leading-tight tracking-tight tabular-nums ${colors[tone].value} ${
          featured
            ? 'col-start-2 row-start-1 text-right'
            : 'mt-3'
        }`}
      >
        {tone === 'income' ? '+' : tone === 'expense' ? '−' : ''}{formatMoney(tone === 'savings' ? amount : Math.abs(amount), currency)}
      </div>

      <div
        className={`min-h-5 whitespace-normal wrap-break-word text-[11px] leading-tight tabular-nums ${comparisonTone(
          amount,
          previousAmount,
          tone === 'expense'
        )} ${featured ? 'col-span-2 mt-1' : 'mt-2'}`}
      >
        {comparison}
      </div>
    </section>
  );
};

/* ---------------------------------------------
   Main Insights screen
--------------------------------------------- */

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  transactions: transactionsProp = [],
  categories: categoriesProp = [],
  subcategories: subcategoriesProp = [],
  currency,
  onEditTransaction,
  onAddTransaction,

  debts: debtsProp = [],
  debtsLoading = false,
  onNavigate,
  onNavigateToHistory,
}) => {
  const transactions = transactionsProp ?? [];
  const categories = categoriesProp ?? [];
  const subcategories = subcategoriesProp ?? [];
  const debts = debtsProp ?? [];

  const today = getTodayLocalDate();

  const [period, setPeriod] = useState<Period>('1M');

  const [selectedType, setSelectedType] =
    useState<TransactionType>('expense');

  const [selectedCategoryId, setSelectedCategoryId] =
    useState<string | null>(null);

  const [showAllTransactions, setShowAllTransactions] =
    useState(false);

  const totalOutstandingDebt = useMemo(
    () =>
      debts.reduce(
        (total, debt) =>
          total + (Number(debt.outstanding_balance) || 0),
        0
      ),
    [debts]
  );


  const activeDebts = useMemo(
    () =>
      debts.filter(
        (debt) => Number(debt.outstanding_balance) > 0
      ),
    [debts]
  );

  const range = useMemo(
    () => getDateRange(period, transactions, today),
    [period, transactions, today]
  );

  const currentTransactions = useMemo(
    () =>
      transactions.filter((transaction) =>
        inRange(transaction, range.start, range.end)
      ),
    [transactions, range]
  );

  const previousTransactions = useMemo(
    () =>
      range.previousStart && range.previousEnd
        ? transactions.filter((transaction) =>
            inRange(
              transaction,
              range.previousStart!,
              range.previousEnd!
            )
          )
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

  const previousSavings =
    totals.previousIncome - totals.previousExpense;

  const savingsRate =
    totals.income > 0
      ? (currentSavings / totals.income) * 100
      : null;

  const trendPoints = useMemo(
    () => makeTrendPoints(transactions, range, period),
    [transactions, range, period]
  );

  const categoryTotals = useMemo(() => {
    const totalsByCategory = new Map<
      string,
      { amount: number; count: number }
    >();

    for (const transaction of currentTransactions) {
      if (transaction.type !== selectedType) continue;

      const current =
        totalsByCategory.get(transaction.categoryId) ?? {
          amount: 0,
          count: 0,
        };

      current.amount += transaction.amount;
      current.count += 1;

      totalsByCategory.set(transaction.categoryId, current);
    }

    return categories
      .filter((category) => category.type === selectedType)
      .map((category) => {
        const total =
          totalsByCategory.get(category.id) ?? {
            amount: 0,
            count: 0,
          };

        return { category, ...total };
      })
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [categories, currentTransactions, selectedType]);

  const expenseCategoryTotals = useMemo(() => {
    const totalsByCategory = new Map<
      string,
      { amount: number; count: number }
    >();

    for (const transaction of currentTransactions) {
      if (transaction.type !== 'expense') continue;

      const current =
        totalsByCategory.get(transaction.categoryId) ?? {
          amount: 0,
          count: 0,
        };

      current.amount += transaction.amount;
      current.count += 1;

      totalsByCategory.set(transaction.categoryId, current);
    }

    return categories
      .filter((category) => category.type === 'expense')
      .map((category) => ({
        category,
        ...(totalsByCategory.get(category.id) ?? {
          amount: 0,
          count: 0,
        }),
      }))
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [categories, currentTransactions]);

  const selectedCategory =
    categoryTotals.find(
      (entry) => entry.category.id === selectedCategoryId
    ) ??
    categoryTotals[0] ??
    null;

  const selectedCategoryTransactions = selectedCategory
    ? currentTransactions.filter(
        (transaction) =>
          transaction.categoryId === selectedCategory.category.id &&
          transaction.type === selectedType
      )
    : [];

  const previousCategoryTransactions = selectedCategory
    ? previousTransactions.filter(
        (transaction) =>
          transaction.categoryId === selectedCategory.category.id &&
          transaction.type === selectedType
      )
    : [];

  const previousCategoryTotal = sumAmounts(
    previousCategoryTransactions
  );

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
    [
      transactions,
      range,
      period,
      selectedType,
      selectedCategory,
    ]
  );

  const categorySubtotals = useMemo(() => {
    if (!selectedCategory) return [];

    const names = new Map(
      subcategories.map((subcategory) => [
        subcategory.id,
        subcategory.name,
      ])
    );

    const grouped = new Map<string, number>();

    for (const transaction of selectedCategoryTransactions) {
      const name = transaction.subcategoryId
        ? names.get(transaction.subcategoryId) ??
          'Other subcategory'
        : 'No subcategory';

      grouped.set(
        name,
        (grouped.get(name) ?? 0) + transaction.amount
      );
    }

    return [...grouped.entries()].sort(
      (a, b) => b[1] - a[1]
    );
  }, [
    selectedCategory,
    selectedCategoryTransactions,
    subcategories,
  ]);

  const visibleTransactions = showAllTransactions
    ? selectedCategoryTransactions
    : selectedCategoryTransactions.slice(0, 4);

  const hasTrendData = trendPoints.some(
    (point) => point.income > 0 || point.expense > 0
  );

  const totalExpenses = totals.expense;

  const categoryChanges = useMemo(() => {
    const currentByCategory = new Map<
      string,
      { amount: number; dates: Set<string> }
    >();

    const previousByCategory = new Map<
      string,
      { amount: number; dates: Set<string> }
    >();

    const currentDaysByType: Record<
      TransactionType,
      Set<string>
    > = {
      expense: new Set(),
      income: new Set(),
    };

    for (const transaction of currentTransactions) {
      const current =
        currentByCategory.get(transaction.categoryId) ?? {
          amount: 0,
          dates: new Set<string>(),
        };

      current.amount += transaction.amount;
      current.dates.add(transaction.date);

      currentDaysByType[transaction.type].add(transaction.date);

      currentByCategory.set(transaction.categoryId, current);
    }

    for (const transaction of previousTransactions) {
      const previous =
        previousByCategory.get(transaction.categoryId) ?? {
          amount: 0,
          dates: new Set<string>(),
        };

      previous.amount += transaction.amount;
      previous.dates.add(transaction.date);

      previousByCategory.set(transaction.categoryId, previous);
    }

    return categories
      .flatMap((category) => {
        const current =
          currentByCategory.get(category.id) ?? {
            amount: 0,
            dates: new Set<string>(),
          };

        const previous =
          previousByCategory.get(category.id) ?? {
            amount: 0,
            dates: new Set<string>(),
          };

        if (
          previous.amount <= 0 ||
          previous.dates.size < 2 ||
          currentDaysByType[category.type].size < 2
        ) {
          return [];
        }

        const change =
          ((current.amount - previous.amount) / previous.amount) *
          100;

        return Math.abs(change) >= 25
          ? [
              {
                category,
                current: current.amount,
                previous: previous.amount,
                change,
              },
            ]
          : [];
      })
      .sort(
        (a, b) => Math.abs(b.change) - Math.abs(a.change)
      )
      .slice(0, 4);
  }, [categories, currentTransactions, previousTransactions]);

  const incomeConsistency = useMemo(() => {
    const hasNoAllTimeHistory =
      range.allTime && transactions.length === 0;

    return {
      active: trendPoints.filter(
        (point) => point.income > 0
      ).length,

      total: hasNoAllTimeHistory ? 0 : trendPoints.length,

      unit:
        range.bucketUnit === 'day'
          ? 'days'
          : range.bucketUnit === 'month'
            ? 'months'
            : 'years',
    };
  }, [trendPoints, range, transactions.length]);

  const expenseActivityDays = new Set(
    currentTransactions
      .filter((transaction) => transaction.type === 'expense')
      .map((transaction) => transaction.date)
  ).size;

  const spendingObservation = (() => {
    if (totals.expense === 0) {
      return 'Not enough expense activity to identify a pattern.';
    }

    if (range.bucketUnit === 'day') {
      if (expenseActivityDays < 2) {
        return 'More than one day of expense activity is needed for an observation.';
      }

      return `Expenses were recorded on ${expenseActivityDays} of ${trendPoints.length} days.`;
    }

    const activeBuckets = trendPoints.filter(
      (point) => point.expense > 0
    ).length;

    if (activeBuckets < 2) {
      return `Expense activity appears in ${activeBuckets} ${range.bucketUnit}${activeBuckets === 1 ? '' : 's'}; more periods are needed to identify a trend.`;
    }

    const unit =
      range.bucketUnit === 'month' ? 'months' : 'years';

    return `Expense activity appears in ${activeBuckets} of ${trendPoints.length} ${unit}.`;
  })();

  const previousCategoryDates = new Map<
    string,
    Set<string>
  >();

  const currentDaysByType: Record<
    TransactionType,
    Set<string>
  > = {
    expense: new Set(),
    income: new Set(),
  };

  for (const transaction of currentTransactions) {
    currentDaysByType[transaction.type].add(transaction.date);
  }

  for (const transaction of previousTransactions) {
    const dates =
      previousCategoryDates.get(transaction.categoryId) ??
      new Set<string>();

    dates.add(transaction.date);

    previousCategoryDates.set(transaction.categoryId, dates);
  }

  const hasCategoryComparisonBase = categories.some(
    (category) =>
      (previousCategoryDates.get(category.id)?.size ?? 0) >= 2 &&
      currentDaysByType[category.type].size >= 2
  );

  const insightSentence = (() => {
    const topCategory = expenseCategoryTotals[0];
    const biggestExpenseChange = categoryChanges.find(
      (change) => change.category.type === 'expense'
    );

    if (currentTransactions.length >= 2 && biggestExpenseChange) {
      const percent = Math.abs(Math.round(biggestExpenseChange.change));
      const direction = biggestExpenseChange.change > 0 ? 'more' : 'less';
      return `You spent ${percent}% ${direction} on ${biggestExpenseChange.category.name} than in the previous period.`;
    }

    if (currentTransactions.length < 2 || totalExpenses <= 0 || !topCategory) {
      return 'More activity is needed for an insight.';
    }

    const share = (topCategory.amount / totalExpenses) * 100;
    const periodName = period === '1D' ? 'today' : period === '1W' ? 'this week' : period === '1M' ? 'this month' : 'in this period';
    return `${topCategory.category.name} is your biggest cost ${periodName} — ${formatMoney(topCategory.amount, currency)} (${Math.round(share)}% of spending).`;
  })();

  const navigateToCategoryHistory = (categoryId: string) => {
    onNavigateToHistory({ categoryId, start: range.start, end: range.end });
  };

  return (
    <div className="space-y-5">
      {/* Header and timeframe */}
      <header className="space-y-3 px-1">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 ">
            Your money, in perspective
          </p>

          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900 ">
            Insights
          </h1>
        </div>

        <div
          className="flex gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border border-white/85 bg-white/55 p-1.5 shadow-sm backdrop-blur-xl  "
          role="group"
          aria-label="Insights period"
        >
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
              className={`min-h-11 min-w-10 flex-1 shrink-0 rounded-xl px-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                period === option
                  ? 'bg-[#443653] text-white shadow-sm  '
                  : 'text-slate-600 hover:bg-white/70  '
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div
          className="flex items-center justify-between gap-3 rounded-xl border border-white/75 bg-white/45 px-3 py-2.5 text-xs font-medium text-[#514B55] backdrop-blur-xl   "
          aria-live="polite"
        >
          <span>{displayRange(range, period, transactions.length > 0)}</span>

          <span className="shrink-0 text-[11px] text-slate-500 ">
            {period === 'All' ? 'Lifetime' : 'Selected period'}
          </span>
        </div>
      </header>

      <section className={`${INSIGHT_CARD_CLASS} rounded-2xl px-4 py-3`} aria-live="polite" aria-label="Personalized insight">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A689F]">Your insight</p>
        <p className="text-[13px] font-medium leading-relaxed text-slate-800">{insightSentence}</p>
      </section>

      {/* Financial summary */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-[15px] font-semibold text-slate-900 ">
            Financial summary
          </h2>

          <p className="mt-1 text-xs text-slate-500 ">
            A quick look at your money during this period.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SummaryPanel
            label="Income"
            amount={totals.income}
            previousAmount={totals.previousIncome}
            comparison={
              period === 'All'
                ? 'All history'
                : comparisonLabel(
                    totals.income,
                    totals.previousIncome,
                    totals.income > 0,
                    totals.previousIncome > 0
                  )
            }
            tone="income"
            currency={currency}
          />

          <SummaryPanel
            label="Expenses"
            amount={totals.expense}
            previousAmount={totals.previousExpense}
            comparison={
              period === 'All'
                ? 'All history'
                : comparisonLabel(
                    totals.expense,
                    totals.previousExpense,
                    totals.expense > 0,
                    totals.previousExpense > 0
                  )
            }
            tone="expense"
            currency={currency}
          />

          <SummaryPanel
            label="Net savings"
            amount={currentSavings}
            previousAmount={previousSavings}
            comparison={
              period === 'All'
                ? 'All history'
                : comparisonLabel(
                    currentSavings,
                    previousSavings,
                    currentTransactions.length > 0,
                    previousTransactions.length > 0
                  )
            }
            tone="savings"
            currency={currency}
            featured
          />
        </div>
      </section>

      {/* Compact debt summary; full management lives on the Debts screen. */}
      <button
        type="button"
        onClick={() => onNavigate('debts')}
        className={`${INSIGHT_CARD_CLASS} flex min-h-[76px] w-full items-center gap-3 rounded-2xl p-4 text-left transition hover:brightness-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9FA] text-[#5E4B8A]  ">
          <HandCoins className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900 ">Debt overview</span>
          <span className="mt-1 block text-[11px] text-slate-500 ">
            {debtsLoading ? 'Loading debts…' : `${activeDebts.length} active ${activeDebts.length === 1 ? 'debt' : 'debts'}`}
          </span>
          <span className="mt-1 block text-base font-semibold tabular-nums text-slate-900 ">
            {debtsLoading ? '—' : `${formatMoney(totalOutstandingDebt, currency)} remaining`}
          </span>
        </span>
        <ChevronDown className="h-5 w-5 -rotate-90 shrink-0 text-slate-500" aria-hidden="true" />
      </button>

      {/* Savings and spending insights */}
      <section
        className={`${INSIGHT_CARD_CLASS} rounded-2xl p-4`}
        aria-label="Savings and spending insights"
      >
        <div className="divide-y divide-[#29252B]/6 ">
          {savingsRate !== null && (
          <div className="flex items-center justify-between gap-4 pb-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#514B55] ">
                Savings rate
              </p>

              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 ">
                Net savings divided by income
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-lg font-semibold tabular-nums text-[#4B3B78] ">
                {formatSavingsRate(savingsRate)}
              </p>
              {expenseActivityDays < 7 && (
                <p className="mt-1 max-w-[150px] text-right text-[10px] leading-snug text-slate-500">
                  Early days — this rate will settle as you log more.
                </p>
              )}
            </div>
          </div>
          )}

          {incomeConsistency.active >= 2 && (
          <div className="flex items-center justify-between gap-4 pt-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#514B55] ">
                Income consistency
              </p>

              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 ">
                {incomeConsistency.active === 0
                  ? 'No income recorded in this period.'
                  : period === '1D'
                    ? 'More days are needed to assess income consistency.'
                    : incomeConsistency.active < 2
                      ? 'More recorded periods are needed to assess cadence.'
                      : 'Periods with at least one income transaction.'}
              </p>
            </div>

            <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 ">
              {incomeConsistency.active} of {incomeConsistency.total}{' '}
              {incomeConsistency.unit}
            </p>
          </div>
          )}
        </div>

        <div className="mt-4 border-t border-[#29252B]/6 pt-3 ">
          <h2 className="text-xs font-semibold text-[#514B55] ">
            Spending observation
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 ">
            {spendingObservation ||
              'Not enough expense history to form an observation.'}
          </p>
        </div>

        <div className="mt-4 border-t border-[#29252B]/6 pt-3 ">
          <h2 className="text-xs font-semibold text-[#514B55] ">
            Notable category changes
          </h2>

          {categoryChanges.length > 0 ? (
            <div className="mt-3 space-y-3">
              {categoryChanges.map(
                ({ category, current, previous, change }) => {
                  const favorable =
                    category.type === 'income'
                      ? change > 0
                      : change < 0;

                  return (
                    <div
                      key={category.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="min-w-0 truncate text-[#514B55] ">
                        {category.name}{' '}
                        <span className="text-[11px] text-slate-500">
                          · {category.type}
                        </span>
                      </span>

                      <span className="shrink-0 text-right tabular-nums">
                        <span className="block font-semibold text-slate-900 ">
                          {formatMoney(current, currency)}
                        </span>

                        <span className="block text-[11px] text-slate-500 ">
                          from {formatMoney(previous, currency)} ·{' '}
                          <span
                            className={
                              favorable
                                ? 'text-[#397760] '
                                : 'text-[#9B5269] '
                            }
                          >
                            {formatChangePercent(change)}
                          </span>
                        </span>
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          ) : (
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 ">
              {hasCategoryComparisonBase
                ? 'No category changes of 25% or more with comparable activity.'
                : range.allTime
                  ? 'All history has no preceding period for comparison.'
                  : 'More previous activity is needed for meaningful category comparisons.'}
            </p>
          )}
        </div>
      </section>

      {/* Income and expenses chart */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-[15px] font-semibold text-slate-900 ">
            Income &amp; expenses
          </h2>

          <p className="mt-1 text-xs text-slate-500 ">
            {range.bucketUnit === 'day'
              ? period === '1D'
                ? 'Daily total'
                : 'Daily totals'
              : range.bucketUnit === 'month'
                ? 'Monthly totals'
                : 'Yearly totals'}
          </p>
        </div>

        <div className={`${INSIGHT_CARD_CLASS} rounded-2xl p-3`}>
          {hasTrendData && trendPoints.length >= 2 ? (
            <TrendChart
              points={trendPoints}
              currency={currency}
              period={period}
              bucketUnit={range.bucketUnit}
            />
          ) : hasTrendData ? (
            <p className="px-3 py-7 text-center text-xs leading-relaxed text-slate-600 ">
              Add another day of activity to see your cash-flow trend.
            </p>
          ) : (
            <InsightEmptyState
              icon={<BarChart3 size={21} strokeWidth={1.7} />}
              title="No transactions yet"
              description="Add your first income or expense to start seeing your cash flow."
              buttonLabel="Add income"
              onClick={() => onAddTransaction('income')}
            />
          )}
        </div>
      </section>

      {/* Category breakdown */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-[15px] font-semibold text-slate-900 ">
            Category breakdown
          </h2>

          <p className="mt-1 text-xs text-slate-500 ">
            See where your expenses are going.
          </p>
        </div>

        <div className={`${INSIGHT_CARD_CLASS} grid gap-4 rounded-2xl p-4`}>
          {totalExpenses > 0 ? (
            <>
              <div className="mx-auto w-full max-w-55">
                <svg
                  viewBox="0 0 180 180"
                  role="img"
                  aria-label="Expense share by category"
                  className="block w-full"
                >
                  <circle
                    cx="90"
                    cy="90"
                    r="68"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeWidth="22"
                  />

                  {expenseCategoryTotals.reduce<{
                    offset: number;
                    paths: React.ReactNode[];
                  }>(
                    (result, entry, index) => {
                      const fraction =
                        entry.amount / totalExpenses;

                      const segment = fraction * 427.26;

                      result.paths.push(
                        <circle
                          key={entry.category.id}
                          cx="90"
                          cy="90"
                          r="68"
                          fill="none"
                          stroke={
                            CHART_COLORS[
                              index % CHART_COLORS.length
                            ]
                          }
                          strokeWidth={
                            selectedType === 'expense' &&
                            selectedCategory?.category.id === entry.category.id
                              ? 25
                              : 21
                          }
                          strokeDasharray={`${segment} ${427.26 - segment}`}
                          strokeDashoffset={-result.offset}
                          transform="rotate(-90 90 90)"
                          className="cursor-pointer transition-all duration-200 focus-visible:outline-none"
                          role="button"
                          tabIndex={0}
                          aria-label={`View ${entry.category.name} transactions in History`}
                          style={{ pointerEvents: 'stroke' }}
                          onClick={() => navigateToCategoryHistory(entry.category.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              navigateToCategoryHistory(entry.category.id);
                            }
                          }}
                        />
                      );

                      result.offset += segment;

                      return result;
                    },
                    {
                      offset: 0,
                      paths: [],
                    }
                  ).paths}

                  <text
                    x="90"
                    y="85"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="11"
                    opacity="0.6"
                  >
                    Total spent
                  </text>

                  <text
                    x="90"
                    y="105"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="14"
                    fontWeight="600"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatMoney(totalExpenses, currency)}
                  </text>
                </svg>
              </div>

              <div className="min-w-0">
                {expenseCategoryTotals.length > 0 ? (
                  <div className="max-h-75 space-y-1 overflow-y-auto pr-1">
                    {expenseCategoryTotals.map((entry, index) => {
                      const percentage =
                        totalExpenses > 0
                          ? (entry.amount / totalExpenses) * 100
                          : 0;

                      const active =
                        selectedType === 'expense' &&
                        selectedCategory?.category.id === entry.category.id;

                      return (
                        <button
                          key={entry.category.id}
                          type="button"
                          onClick={() => navigateToCategoryHistory(entry.category.id)}
                          aria-label={`Open ${entry.category.name} transactions in History`}
                          className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                            active
                              ? 'bg-[#FCE8F0]/70 '
                              : 'hover:bg-white/55 '
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                CHART_COLORS[index % CHART_COLORS.length],
                            }}
                          />

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-slate-900 ">
                              {entry.category.name}
                            </span>

                            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[#29252B]/6 ">
                              <span
                                className="block h-full rounded-full"
                                style={{
                                  width: `${percentage}%`,
                                  backgroundColor:
                                    CHART_COLORS[index % CHART_COLORS.length],
                                }}
                              />
                            </span>
                          </span>

                          <span className="shrink-0 text-right">
                            <span className="block text-xs font-semibold tabular-nums text-slate-900 ">
                              {formatMoney(entry.amount, currency)}
                            </span>

                            <span className="block text-[11px] tabular-nums text-slate-500 ">
                              {percentage.toFixed(1)}%
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-2 py-4 text-center text-xs text-slate-500 ">
                    Expense transactions are not assigned to an existing category.
                  </p>
                )}
              </div>
            </>
          ) : (
            <InsightEmptyState
              icon={<PieChart size={21} strokeWidth={1.7} />}
              title="No expense data yet"
              description="Log an expense to see where your money goes."
              buttonLabel="Log expense"
              onClick={() => onAddTransaction('expense')}
            />
          )}
        </div>
      </section>

      {/* Category trends */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-[15px] font-semibold text-slate-900 ">
            Category trends
          </h2>

          <p className="mt-1 text-xs text-slate-500 ">
            Explore activity for each category.
          </p>
        </div>

        <div className={`${INSIGHT_CARD_CLASS} rounded-2xl p-4`}>
          {/* Full-width segmented control */}
          <div
            className="mb-4 grid w-full grid-cols-2 gap-1 rounded-full border border-[#EAE4ED] bg-[#F1EDF3] p-1  "
            role="group"
            aria-label="Category type"
          >
            {(['expense', 'income'] as const).map((type) => {
              const active = selectedType === type;

              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedType(type);
                    setSelectedCategoryId(null);
                    setShowAllTransactions(false);
                  }}
                  className={`min-h-11 rounded-full px-3 text-xs font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8] ${
                    active
                      ? 'bg-white text-[#493753] shadow-[0_2px_8px_rgba(40,30,50,0.08)]  '
                      : 'text-[#89818F] hover:text-[#51415F]  '
                  }`}
                >
                  {type === 'expense' ? 'Expenses' : 'Income'}
                </button>
              );
            })}
          </div>

          {categoryTotals.length === 0 ? (
            <InsightEmptyState
              icon={<TrendingUp size={21} strokeWidth={1.7} />}
              title={
                selectedType === 'expense'
                  ? 'No expense trends yet'
                  : 'No income trends yet'
              }
              description={
                selectedType === 'expense'
                  ? 'Record an expense to start exploring your spending patterns.'
                  : 'Record income to start exploring your income patterns.'
              }
              buttonLabel={
                selectedType === 'expense'
                  ? 'Log expense'
                  : 'Add income'
              }
              onClick={() => onAddTransaction(selectedType)}
            />
          ) : (
            <>
              {/* Category selector */}
              <div
                className="mb-4 flex gap-2 overflow-x-auto pb-1"
                role="group"
                aria-label="Select category"
              >
                {categoryTotals.map((entry) => (
                  <button
                    key={entry.category.id}
                    type="button"
                    aria-pressed={
                      selectedCategory?.category.id === entry.category.id
                    }
                    onClick={() => {
                      setSelectedCategoryId(entry.category.id);
                      setShowAllTransactions(false);
                    }}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                      selectedCategory?.category.id === entry.category.id
                        ? selectedType === 'expense'
                          ? 'border-[#EABFD0] bg-[#FCE8F0]/75 text-[#7A3B56]   '
                          : 'border-[#BBD3F0] bg-[#E5F0FC]/75 text-[#2F5787]   '
                        : 'border-white/75 bg-white/45 text-slate-600 hover:bg-white/75   '
                    }`}
                  >
                    <CategoryBadge
                      icon={entry.category.icon}
                      type={entry.category.type}
                      size="sm"
                    />

                    {entry.category.name}
                  </button>
                ))}
              </div>

              {selectedCategory && (
                <motion.div
                  key={selectedCategory.category.id}
                  initial={{ opacity: 0.65, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  {/* Category summary */}
                  <div className="grid grid-cols-2 gap-x-5 gap-y-3 border-b border-[#29252B]/6 pb-4 ">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 ">
                        Total this period
                      </p>

                      <p className="mt-1 truncate text-base font-semibold tabular-nums text-slate-900 ">
                        {formatMoney(selectedCategory.amount, currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500 ">
                        Change
                      </p>

                      <p
                        className={`mt-1 text-xs font-medium tabular-nums ${comparisonTone(
                          selectedCategory.amount,
                          previousCategoryTotal,
                          selectedType === 'expense'
                        )}`}
                      >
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
                      <p className="text-[11px] text-slate-500 ">
                        Transactions
                      </p>

                      <p className="mt-1 text-sm font-medium tabular-nums text-slate-900 ">
                        {selectedCategory.count}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500 ">
                        Previous period
                      </p>

                      <p className="mt-1 truncate text-sm font-medium tabular-nums text-[#514B55] ">
                        {range.allTime
                          ? 'Not compared'
                          : previousCategoryTransactions.length > 0
                            ? formatMoney(previousCategoryTotal, currency)
                            : 'No activity'}
                      </p>
                    </div>
                  </div>

                  {/* Category trend chart */}
                  {selectedCategoryTransactions.length > 0 ? (
                    <div className="pt-4">
                      <p className="mb-1 px-1 text-xs font-medium text-slate-600 ">
                        Trend over time
                      </p>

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
                    <p className="py-5 text-center text-xs text-slate-500 ">
                      No activity for this category in the selected period.
                    </p>
                  )}

                  {/* Subcategories */}
                  {categorySubtotals.length > 0 && (
                    <div className="mt-3 border-t border-[#29252B]/6 pt-3 ">
                      <h3 className="mb-2 text-xs font-semibold text-slate-600 ">
                        Subcategories
                      </h3>

                      <div className="grid gap-x-5 gap-y-2">
                        {categorySubtotals.map(([name, amount]) => (
                          <div
                            key={name}
                            className="flex min-w-0 items-center justify-between gap-3 text-xs"
                          >
                            <span className="truncate text-[#514B55] ">
                              {name}
                            </span>

                            <span className="shrink-0 tabular-nums text-slate-600 ">
                              {formatMoney(amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Related transactions */}
                  <div className="mt-3 border-t border-[#29252B]/6 pt-3 ">
                    <div className="mb-1 flex items-center justify-between gap-3 px-1">
                      <h3 className="text-xs font-semibold text-slate-600 ">
                        Related transactions
                      </h3>

                      <span className="text-[11px] tabular-nums text-slate-500 ">
                        {selectedCategoryTransactions.length}
                      </span>
                    </div>

                    {visibleTransactions.length > 0 ? (
                      <>
                        <div className="divide-y divide-[#29252B]/4 ">
                          {visibleTransactions.map((transaction) => (
                            <TransactionRow
                              key={transaction.id}
                              transaction={transaction}
                              category={selectedCategory.category}
                              subcategory={subcategories.find(
                                (subcategory) =>
                                  subcategory.id === transaction.subcategoryId
                              )}
                              currency={currency}
                              onSelect={onEditTransaction}
                            />
                          ))}
                        </div>

                        {selectedCategoryTransactions.length > 4 && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowAllTransactions((current) => !current)
                            }
                            className="mt-2 min-h-11 w-full rounded-xl text-xs font-semibold text-[#5E4B8A] transition-colors hover:bg-white/55 focus-visible:outline-2 focus-visible:outline-[#C9B9E8]  "
                          >
                            {showAllTransactions
                              ? 'Show fewer'
                              : `Show all ${selectedCategoryTransactions.length} transactions`}
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="py-5 text-center text-xs text-slate-500 ">
                        No related transactions in this period.
                      </p>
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