import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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

import { getCategoryColor } from '../utils/categoryColors';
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

  // One honest shared scale for both series.
  const scaleMax = getChartScaleMaximum(combinedMax);
  const slot = plot.width / Math.max(points.length, 1);

  const barWidth = Math.max(
    3,
    Math.min(8, slot * 0.32)
  );

  const labelStep = bucketUnit === 'day' ? 1 : Math.max(1, Math.ceil(points.length / 8));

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
          <div className="mb-1 text-center font-medium text-[var(--mino-secondary)] ">
            {selectedPoint.tooltipLabel}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 tabular-nums">
            <span className="text-[var(--mino-income)] tabular-nums">In +{formatMoney(selectedPoint.income, currency)}</span>
            <span className="text-[var(--mino-expense)] tabular-nums">Out −{formatMoney(selectedPoint.expense, currency)}</span>
            <span className={`font-semibold tabular-nums ${selectedPoint.income - selectedPoint.expense > 0 ? 'text-[var(--mino-income)]' : selectedPoint.income - selectedPoint.expense < 0 ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-ink)]'}`}>Net {selectedPoint.income - selectedPoint.expense > 0 ? '+' : selectedPoint.income - selectedPoint.expense < 0 ? '−' : ''}{formatMoney(Math.abs(selectedPoint.income - selectedPoint.expense), currency)}</span>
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
                stroke="var(--mino-border)"
                strokeOpacity="1"
                strokeDasharray={
                  fraction === 0 ? undefined : '3 5'
                }
              />

              <text
                x={plot.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="var(--mino-secondary)"
                fillOpacity="0.9"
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
            (point.expense / scaleMax) * plot.height;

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
              className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]"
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
                fill="var(--mino-income)"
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
                fill="var(--mino-expense)"
                opacity={activeIndex === index ? 1 : 0.82}
              />

              {(index === 0 || index === Math.floor((points.length - 1) / 2) || index === points.length - 1 || index % labelStep === 0) && (
                <text
                  x={center}
                  y={baseline + 20}
                  textAnchor="middle"
                  fill="var(--mino-secondary)"
                  fillOpacity="0.9"
                  fontSize={period === '1M' ? 8 : 11}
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
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--mino-income)]" />
            Income
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--mino-expense)]" />
            Expenses
          </span>
        </div>
      )}
    </div>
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

  onNavigateToHistory,
}) => {
  const transactions = transactionsProp ?? [];
  const categories = categoriesProp ?? [];
  const subcategories = subcategoriesProp ?? [];

  const today = getTodayLocalDate();

  const [period, setPeriod] = useState<Period>('1M');

  const [selectedType, setSelectedType] =
    useState<TransactionType>('expense');

  const [selectedCategoryId, setSelectedCategoryId] =
    useState<string | null>(null);

  const [showAllTransactions, setShowAllTransactions] =
    useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [storyIndex, setStoryIndex] = useState(0);
  const storyRailRef = useRef<HTMLDivElement>(null);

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

  const incomeCategoryTotals = useMemo(() => {
    const totalsByCategory = new Map<string, { amount: number; count: number }>();
    for (const transaction of currentTransactions) {
      if (transaction.type !== 'income') continue;
      const current = totalsByCategory.get(transaction.categoryId) ?? { amount: 0, count: 0 };
      current.amount += transaction.amount;
      current.count += 1;
      totalsByCategory.set(transaction.categoryId, current);
    }
    return categories
      .filter((category) => category.type === 'income')
      .map((category) => ({ category, ...(totalsByCategory.get(category.id) ?? { amount: 0, count: 0 }) }))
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

  // The story rail only describes spending changes, never income-category changes.
  // Derive this explicitly from the already-computed comparison list so the render
  // path is safe when no qualifying category comparison exists.
  const biggestExpenseChange = categoryChanges.find(
    (item) => item.category.type === 'expense'
  ) ?? null;

  const netAmount = totals.income - totals.expense;
  const savingsPercentage = totals.income > 0 ? Math.max(0, Math.min(100, (netAmount / totals.income) * 100)) : 0;
  const bestExpenseDay = [...trendPoints].sort((a, b) => b.expense - a.expense)[0];
  const moneyComparison = (current: number, previous: number, kind: 'income' | 'expense') => {
    if (previous <= 0) return null;
    const delta = ((current - previous) / previous) * 100;
    if (Math.abs(delta) < 0.5) return { label: '— No change vs last period', tone: 'neutral' };
    const downIsGood = kind === 'expense';
    const good = downIsGood ? delta < 0 : delta > 0;
    const arrow = delta > 0 ? '▲' : '▼';
    return { label: `${arrow} ${Math.round(Math.abs(delta))}% ${kind === 'expense' && delta < 0 ? 'less ' : kind === 'expense' && delta > 0 ? 'more ' : ''}vs last period`, tone: good ? 'good' : 'bad' };
  };
  const incomeComparison = moneyComparison(totals.income, totals.previousIncome, 'income');
  const expenseComparison = moneyComparison(totals.expense, totals.previousExpense, 'expense');
  const netComparison = previousTransactions.length > 0 && previousSavings !== 0
    ? (() => {
        const delta = ((currentSavings - previousSavings) / Math.abs(previousSavings)) * 100;
        return { label: `${delta >= 0 ? '▲' : '▼'} ${Math.round(Math.abs(delta))}% vs last period`, tone: delta >= 0 ? 'good' : 'bad' };
      })()
    : null;
  const makeSparkline = (key: 'income' | 'expense' | 'net') => {
    const values = trendPoints.map((point) => key === 'net' ? point.income - point.expense : point[key]);
    if (!values.length) return '';
    const max = Math.max(1, ...values.map((value) => Math.abs(value)));
    return values.map((value, index) => {
      const x = values.length === 1 ? 50 : 4 + (index / (values.length - 1)) * 92;
      const y = key === 'net' ? 16 - (value / max) * 12 : 30 - (value / max) * 25;
      return `${x},${y}`;
    }).join(' ');
  };
  const periodCaption = period === '1D' ? 'today' : period === '1W' ? 'this week' : period === '1M' ? 'this month' : 'in this period';
  const topExpenseCategory = expenseCategoryTotals[0] ?? null;
  const spotlightSubtotals = useMemo(() => {
    if (!topExpenseCategory) return [] as [string, number][];
    const subcategoryNames = new Map(subcategories.map((item) => [item.id, item.name]));
    const grouped = new Map<string, number>();
    for (const transaction of currentTransactions) {
      if (transaction.type !== 'expense' || transaction.categoryId !== topExpenseCategory.category.id) continue;
      const label = transaction.subcategoryId ? subcategoryNames.get(transaction.subcategoryId) ?? 'Other' : 'No subcategory';
      grouped.set(label, (grouped.get(label) ?? 0) + transaction.amount);
    }
    return [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [topExpenseCategory, currentTransactions, subcategories]);

  const storyCards = [
    topExpenseCategory && totalExpenses > 0 ? {
      id: 'top-category',
      categoryId: topExpenseCategory.category.id,
      tone: 'category',
      text: `${topExpenseCategory.category.name} is your biggest cost — −${formatMoney(topExpenseCategory.amount, currency)} (${Math.round(topExpenseCategory.amount / totalExpenses * 100)}% of spending).`,
      color: getCategoryColor(topExpenseCategory.category, categories),
    } : null,
    biggestExpenseChange && currentTransactions.length >= 2 ? {
      id: 'category-change',
      categoryId: biggestExpenseChange.category.id,
      tone: 'change',
      text: `You spent ${Math.abs(Math.round(biggestExpenseChange.change))}% ${biggestExpenseChange.change > 0 ? 'more' : 'less'} on ${biggestExpenseChange.category.name} than in the previous period.`,
      color: null,
    } : null,
    totals.income > 0 && netAmount >= 0 ? {
      id: 'savings',
      categoryId: '',
      tone: 'savings',
      text: `You kept ${(Math.round(savingsPercentage * 10) / 10).toFixed(1)}% of your income ${periodCaption}.`,
      color: null,
    } : null,
    bestExpenseDay && bestExpenseDay.expense > 0 ? {
      id: 'biggest-day',
      categoryId: '',
      tone: 'day',
      text: `Your biggest spending day was ${bestExpenseDay.tooltipLabel} — −${formatMoney(bestExpenseDay.expense, currency)} out.`,
      color: null,
    } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item)).slice(0, 4);

  const navigateToCategoryHistory = (categoryId: string) => {
    onNavigateToHistory({ categoryId, start: range.start, end: range.end });
  };

  return (
    <div className="mino-screen" data-screen="insights">
      <header className="space-y-2 px-1">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-slate-900">Insights</h1>
        </div>
      </header>
      <div className="sticky top-0 z-30 -mx-1 space-y-2 bg-[var(--mino-bg)]/95 px-1 pb-2 pt-1 backdrop-blur-xl">
          <div className="w-max max-w-full overflow-x-auto overscroll-x-contain rounded-[14px] border border-[var(--mino-border)] bg-white p-1 shadow-sm" role="group" aria-label="Insights period">
            <div className="flex w-max items-center gap-0.5 whitespace-nowrap">
              {PERIODS.map((option) => (
                <button key={option} type="button" aria-pressed={period === option} onClick={() => setPeriod(option)} className={`min-h-[28px] min-w-[32px] shrink-0 rounded-[10px] px-2 py-1 text-[10px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] ${period === option ? 'bg-[var(--mino-ink)] text-white' : 'text-[var(--mino-secondary)] hover:bg-[var(--mino-field)]'}`}>
                  {option}
                </button>
              ))}
            </div>
          </div>
        <p className="text-[11px] font-medium text-[var(--mino-secondary)]" aria-live="polite">{displayRange(range, period, transactions.length > 0)}</p>
      </div>

      {/* STORY CARDS */}
      {storyCards.length > 0 && (
        <section aria-label="Your money stories" className="space-y-2">
          <p className="mino-section-label px-1">THE STORY SO FAR</p>
          <div ref={storyRailRef} onScroll={(event) => { const rail = event.currentTarget; const step = rail.clientWidth * 0.86; setStoryIndex(step > 0 ? Math.min(storyCards.length - 1, Math.round(rail.scrollLeft / step)) : 0); }} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {storyCards.map((story, index) => {
              const background = story.color?.tile ?? (story.tone === 'savings' ? 'var(--mino-subtle)' : story.tone === 'day' ? 'var(--mino-subtle)' : 'var(--mino-subtle)');
              const accent = story.color?.strong ?? (story.tone === 'savings' ? 'var(--mino-income)' : story.tone === 'day' ? 'var(--mino-expense)' : 'var(--mino-accent)');
              return (
                <motion.button key={story.id} type="button" onClick={() => onNavigateToHistory({ categoryId: story.categoryId, start: range.start, end: range.end })} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04, duration: 0.18 }} className="min-w-[84%] snap-start rounded-[20px] border border-white/80 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]" style={{ backgroundColor: background }}>
                  <span className="flex items-center justify-between gap-3"><span className="text-[9px] font-bold tracking-[.15em]" style={{ color: accent }}>{story.tone === 'category' ? 'BIGGEST COST' : story.tone === 'change' ? 'PERIOD CHANGE' : story.tone === 'savings' ? 'SAVINGS' : 'BIGGEST DAY'}</span><ChevronDown size={14} className="-rotate-90 shrink-0" style={{ color: accent }} aria-hidden="true" /></span>
                  <span className="mt-2 block text-[15px] font-semibold leading-snug tracking-[-.02em] text-[var(--mino-ink)]">{story.text}</span>
                </motion.button>
              );
            })}
          </div>
          {storyCards.length > 1 && <div className="flex justify-center gap-1.5" aria-label={`Story ${storyIndex + 1} of ${storyCards.length}`}>
            {storyCards.map((story, index) => <button key={story.id} type="button" onClick={() => { const rail = storyRailRef.current; if (rail) rail.scrollTo({ left: index * rail.clientWidth * 0.86, behavior: 'smooth' }); setStoryIndex(index); }} aria-label={`Show story ${index + 1}`} className={`h-1.5 rounded-full transition-all ${storyIndex === index ? 'w-5 bg-[var(--mino-accent)]' : 'w-1.5 bg-[var(--mino-border)]'}`} />)}
          </div>}
        </section>
      )}

      {/* OVERVIEW STRIP */}
      {currentTransactions.length > 0 && (
        <section className="rounded-[20px] border border-[var(--mino-border)] bg-white p-4 shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]" aria-label="Money overview">
          <p className="mino-section-label">MONEY OVERVIEW</p>
          <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--mino-border)]">
            {([
              { id: 'income', label: 'INCOME', amount: totals.income, color: 'var(--mino-income)', comparison: incomeComparison, spark: makeSparkline('income') },
              { id: 'expense', label: 'EXPENSES', amount: totals.expense, color: 'var(--mino-expense)', comparison: expenseComparison, spark: makeSparkline('expense') },
              { id: 'net', label: 'NET', amount: netAmount, color: 'var(--mino-ink)', comparison: netComparison, spark: makeSparkline('net') },
            ] as const).map((item) => (
              <div key={item.id} className="min-w-0 px-2 first:pl-0 last:pr-0">
                <p className="text-[9px] font-bold tracking-[.12em] text-[var(--mino-muted)]">{item.label}</p>
                <p className="mt-1 truncate text-[13px] font-bold tabular-nums" style={{ color: item.color }}>{item.id === 'income' ? '+' : item.id === 'expense' ? '−' : netAmount > 0 ? '+' : netAmount < 0 ? '−' : ''}{formatMoney(Math.abs(item.amount), currency)}</p>
                {item.spark && <svg viewBox="0 0 100 32" className="mt-1 h-7 w-full" aria-hidden="true"><polyline points={item.spark} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                {item.comparison && <p className={`mt-1 min-h-6 text-[9px] font-semibold leading-tight ${item.comparison.tone === 'good' ? 'text-[var(--mino-income)]' : item.comparison.tone === 'bad' ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-muted)]'}`}>{item.comparison.label}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {totalExpenses <= 0 && (
        <p className="flex flex-wrap items-center gap-x-1 text-[11px] text-[var(--mino-secondary)]">
          No expenses yet — <button type="button" onClick={() => onAddTransaction('expense')} className="min-h-8 font-semibold text-[var(--mino-accent)]">log your first one ›</button>
        </p>
      )}

      {/* CASH FLOW */}
      {hasTrendData && (
        <section className="rounded-[20px] border border-[var(--mino-border)] bg-white p-4 shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]">
          <div className="mb-2">
            <h2 className="mino-section-label">CASH FLOW</h2>
            <p className="mt-1 text-[11px] text-[var(--mino-secondary)]">Money in vs money out</p>
          </div>
          <TrendChart points={trendPoints} currency={currency} period={period} bucketUnit={range.bucketUnit} />
        </section>
      )}

      {/* CATEGORY SPOTLIGHT */}
      {topExpenseCategory && totalExpenses > 0 && (() => {
        const palette = getCategoryColor(topExpenseCategory.category, categories);
        const share = Math.round(topExpenseCategory.amount / totalExpenses * 100);
        return (
          <section className="overflow-hidden rounded-[20px] border border-[var(--mino-border)] p-4 shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]" style={{ backgroundColor: palette.tile }}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-bold tracking-[.15em]" style={{ color: palette.strong }}>CATEGORY SPOTLIGHT</p>
              <span className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-semibold" style={{ color: palette.strong }}>{share}% OF SPENDING</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <CategoryBadge icon={topExpenseCategory.category.icon} type="expense" category={topExpenseCategory.category} categories={categories} size="md" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[18px] font-bold tracking-[-.02em] text-[var(--mino-ink)]">{topExpenseCategory.category.name}</h2>
                <p className="mt-0.5 text-[20px] font-bold tabular-nums text-[var(--mino-expense)]">−{formatMoney(topExpenseCategory.amount, currency)}</p>
              </div>
            </div>
            {spotlightSubtotals.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2">
              {spotlightSubtotals.slice(0, 3).map(([name, amount]) => <div key={name} className="rounded-xl bg-white/65 px-3 py-2"><p className="truncate text-[9px] font-medium text-[var(--mino-secondary)]">{name}</p><p className="mt-0.5 text-[11px] font-semibold tabular-nums text-[var(--mino-expense)]">−{formatMoney(amount, currency)}</p></div>)}
            </div>}
            <button type="button" onClick={() => navigateToCategoryHistory(topExpenseCategory.category.id)} className="mt-4 inline-flex min-h-9 items-center gap-1 text-[11px] font-semibold" style={{ color: palette.strong }}>See all transactions <ChevronDown size={13} className="-rotate-90" /></button>
          </section>
        );
      })()}

      {/* REMAINING EXPENSE CATEGORIES */}
      {expenseCategoryTotals.length > 1 && (
        <section className="rounded-[20px] border border-[var(--mino-border)] bg-white p-4 shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]">
          <h2 className="mino-section-label">WHERE IT WENT</h2>
          <p className="mt-1 text-[11px] text-[var(--mino-secondary)]">Other expense categories</p>
          <div className="mt-3 space-y-3">
            {expenseCategoryTotals.slice(1).map((entry, index) => {
              const palette = getCategoryColor(entry.category, categories);
              const share = totalExpenses > 0 ? entry.amount / totalExpenses * 100 : 0;
              return <button key={entry.category.id} type="button" onClick={() => navigateToCategoryHistory(entry.category.id)} className="block w-full text-left">
                <div className="mb-1 flex items-center gap-2"><span className="w-4 text-[10px] font-semibold text-[var(--mino-muted)]">{index + 2}</span><span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--mino-ink)]">{entry.category.name}</span><span className="text-[11px] font-semibold tabular-nums text-[var(--mino-expense)]">−{formatMoney(entry.amount, currency)}</span><span className="w-9 text-right text-[10px] tabular-nums text-[var(--mino-muted)]">{Math.round(share)}%</span></div>
                <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-[var(--mino-border)]"><div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: palette.strong }} /></div>
              </button>;
            })}
          </div>
        </section>
      )}

      {/* INCOME SOURCES */}
      {incomeCategoryTotals.length > 0 && (
        <section className="rounded-[20px] border border-[var(--mino-border)] bg-white p-4 shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]">
          <h2 className="mino-section-label">WHERE IT CAME FROM</h2>
          <p className="mt-1 text-[11px] text-[var(--mino-secondary)]">Income by source</p>
          <div className="mt-3 space-y-3">
            {incomeCategoryTotals.map((entry) => {
              const palette = getCategoryColor(entry.category, categories);
              const share = totals.income > 0 ? entry.amount / totals.income * 100 : 0;
              return <button key={entry.category.id} type="button" onClick={() => navigateToCategoryHistory(entry.category.id)} className="block w-full text-left">
                <div className="mb-1 flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--mino-ink)]">{entry.category.name}</span><span className="text-[11px] font-semibold tabular-nums text-[var(--mino-income)]">+{formatMoney(entry.amount, currency)}</span><span className="w-9 text-right text-[10px] tabular-nums text-[var(--mino-muted)]">{Math.round(share)}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--mino-border)]"><div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: palette.strong }} /></div>
              </button>;
            })}
          </div>
        </section>
      )}

      {/* CATEGORY EXPLORER */}
      {(expenseCategoryTotals.length > 0 || incomeCategoryTotals.length > 0) && (
        <section className="overflow-hidden rounded-[20px] border border-[var(--mino-border)] bg-white shadow-[0_1px_2px_rgba(20,22,31,.035),0_10px_26px_rgba(75,70,100,.04)]">
          <button type="button" onClick={() => setExplorerOpen((open) => !open)} aria-expanded={explorerOpen} className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 text-left">
            <span><span className="block mino-section-label">EXPLORE</span><span className="mt-1 block text-[15px] font-semibold text-[var(--mino-ink)]">Explore a category</span></span>
            <ChevronDown size={18} className={`text-[var(--mino-secondary)] transition-transform ${explorerOpen ? 'rotate-180' : ''}`} />
          </button>
          {explorerOpen && <div className="border-t border-[var(--mino-border)] p-4">
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-[14px] bg-[var(--mino-field)] p-1" role="group" aria-label="Category type">
              {(['expense', 'income'] as const).map((type) => <button key={type} type="button" aria-pressed={selectedType === type} onClick={() => { setSelectedType(type); setSelectedCategoryId(null); setShowAllTransactions(false); }} className={`min-h-10 rounded-[11px] text-[12px] font-semibold ${selectedType === type ? 'bg-white text-[var(--mino-ink)] shadow-sm' : 'text-[var(--mino-secondary)]'}`}>{type === 'expense' ? 'Expenses' : 'Income'}</button>)}
            </div>
            {categoryTotals.length > 0 && <>
              <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select category">
                {categoryTotals.map((entry) => {
                  const palette = getCategoryColor(entry.category, categories);
                  const selected = selectedCategory?.category.id === entry.category.id;
                  return <button key={entry.category.id} type="button" aria-pressed={selected} onClick={() => { setSelectedCategoryId(entry.category.id); setShowAllTransactions(false); }} className="shrink-0 rounded-full border px-3 py-2 text-[11px] font-medium" style={{ borderColor: selected ? palette.strong : palette.tile, backgroundColor: palette.tile, color: palette.strong }}>{entry.category.name}</button>;
                })}
              </div>
              {selectedCategory && <motion.div key={selectedCategory.category.id} initial={{ opacity: .6, y: 3 }} animate={{ opacity: 1, y: 0 }} className="min-w-0">
                <div className="grid grid-cols-2 gap-4 border-b border-[var(--mino-border)] pb-4">
                  <div><p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--mino-muted)]">Total this period</p><p className={`mt-1 text-[18px] font-bold tabular-nums ${selectedType === 'income' ? 'text-[var(--mino-income)]' : 'text-[var(--mino-expense)]'}`}>{selectedType === 'income' ? '+' : '−'}{formatMoney(selectedCategory.amount, currency)}</p></div>
                  <div><p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--mino-muted)]">Transactions</p><p className="mt-1 text-[18px] font-bold tabular-nums text-[var(--mino-ink)]">{selectedCategory.count}</p></div>
                  <div><p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--mino-muted)]">Previous period</p><p className={`mt-1 text-[13px] font-semibold tabular-nums ${selectedType === 'income' ? 'text-[var(--mino-income)]' : 'text-[var(--mino-expense)]'}`}>{previousCategoryTransactions.length > 0 ? `${selectedType === 'income' ? '+' : '−'}${formatMoney(previousCategoryTotal, currency)}` : '—'}</p></div>
                </div>
                {selectedCategoryTransactions.length > 0 && <div className="pt-4"><p className="mb-2 mino-section-label">TREND OVER TIME</p><TrendChart points={categoryTrendPoints} currency={currency} period={period} bucketUnit={range.bucketUnit} showLegend={false} compact /></div>}
                {categorySubtotals.length > 0 && <div className="mt-4 border-t border-[var(--mino-border)] pt-3"><p className="mb-2 mino-section-label">SUBCATEGORIES</p><div className="space-y-2">{categorySubtotals.map(([name, amount]) => <div key={name} className="flex items-center justify-between gap-3 text-[12px]"><span className="truncate text-[var(--mino-secondary)]">{name}</span><span className={`tabular-nums font-semibold ${selectedType === 'income' ? 'text-[var(--mino-income)]' : 'text-[var(--mino-expense)]'}`}>{selectedType === 'income' ? '+' : '−'}{formatMoney(amount, currency)}</span></div>)}</div></div>}
                {selectedCategoryTransactions.length > 0 && <div className="mt-4 border-t border-[var(--mino-border)] pt-3"><div className="mb-2 flex items-center justify-between"><p className="mino-section-label">RELATED TRANSACTIONS</p><span className="text-[11px] tabular-nums text-[var(--mino-muted)]">{selectedCategoryTransactions.length}</span></div><div className="divide-y divide-[var(--mino-border)]">{visibleTransactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} category={selectedCategory.category} categories={categories} subcategory={subcategories.find((item) => item.id === transaction.subcategoryId)} currency={currency} onSelect={onEditTransaction} />)}</div>{selectedCategoryTransactions.length > 4 && <button type="button" onClick={() => setShowAllTransactions((value) => !value)} className="mt-3 min-h-10 w-full rounded-xl text-[12px] font-semibold text-[var(--mino-accent)] hover:bg-[var(--mino-field)]">{showAllTransactions ? 'Show fewer' : `Show all ${selectedCategoryTransactions.length} transactions`}</button>}</div>}
              </motion.div>}
            </>}
          </div>}
        </section>
      )}
    </div>
  );
};