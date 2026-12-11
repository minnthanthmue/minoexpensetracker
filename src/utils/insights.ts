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
  formatLocalDateObj,
  getCurrentLocalMonth,
  getDaysInMonth,
  getTodayLocalDate,
  parseLocalDate,
  shiftMonth,
} from './format';
import { computeMonthlyBudgetSnapshot, type MonthlyBudgetSnapshot } from './recurring';

export interface PeriodDelta {
  percent: number | null;
  direction: 'up' | 'down' | 'flat';
  text: string;
  hasPreviousData: boolean;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  shortLabel: string;
  fullLabel: string;
  income: number;
  expense: number;
}

export interface SubcategoryBreakdownItem {
  subcategoryId: string | null;
  name: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface CategoryBreakdownItem {
  category: Category;
  amount: number;
  percentage: number;
  count: number;
  subcategories: SubcategoryBreakdownItem[];
}

export interface PeriodRange {
  period: InsightsPeriod;
  selectedMonth: string; // Used when period === '1M'
  startDate: string;
  endDate: string;
  prevStartDate: string;
  prevEndDate: string;
  label: string;
  previousLabel: string;
  granularity: 'daily' | 'monthly';
  monthKeys: string[];
  dayKeys: string[];
}

function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

function formatMonthShortYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

function formatMonthLongYear(
  monthKey: string,
  dateFormat: DateFormatPreference = 'auto',
  currency = 'JPY'
): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (dateFormat === 'jp' || (dateFormat === 'auto' && currency === 'JPY')) {
    return `${y}年${m}月`;
  }
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getPeriodRange(
  period: InsightsPeriod,
  selectedMonth = getCurrentLocalMonth(),
  todayDate = getTodayLocalDate()
): PeriodRange {
  if (period === '1W') {
    const endDt = parseLocalDate(todayDate);
    const dayKeys: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const dt = new Date(endDt);
      dt.setDate(endDt.getDate() - i);
      dayKeys.push(formatLocalDateObj(dt));
    }
    const prevEndDt = new Date(endDt);
    prevEndDt.setDate(endDt.getDate() - 7);
    const prevStartDt = new Date(endDt);
    prevStartDt.setDate(endDt.getDate() - 13);

    const startLabel = parseLocalDate(dayKeys[0]).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const endLabel = parseLocalDate(dayKeys[dayKeys.length - 1]).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });

    return {
      period,
      selectedMonth: todayDate.slice(0, 7),
      startDate: dayKeys[0],
      endDate: dayKeys[dayKeys.length - 1],
      prevStartDate: formatLocalDateObj(prevStartDt),
      prevEndDate: formatLocalDateObj(prevEndDt),
      label: `${startLabel} – ${endLabel}`,
      previousLabel: 'prior 7 days',
      granularity: 'daily',
      monthKeys: [],
      dayKeys,
    };
  }

  if (period === '1M') {
    const days = getDaysInMonth(selectedMonth);
    const prevMonth = shiftMonth(selectedMonth, -1);
    const prevDays = getDaysInMonth(prevMonth);
    const dayKeys: string[] = [];
    for (let day = 1; day <= days; day += 1) {
      dayKeys.push(`${selectedMonth}-${String(day).padStart(2, '0')}`);
    }

    return {
      period,
      selectedMonth,
      startDate: `${selectedMonth}-01`,
      endDate: `${selectedMonth}-${String(days).padStart(2, '0')}`,
      prevStartDate: `${prevMonth}-01`,
      prevEndDate: `${prevMonth}-${String(prevDays).padStart(2, '0')}`,
      label: formatMonthLongYear(selectedMonth),
      previousLabel: formatMonthShortYear(prevMonth),
      granularity: 'daily',
      monthKeys: [selectedMonth],
      dayKeys,
    };
  }

  const count = period === '3M' ? 3 : period === '6M' ? 6 : 12;
  const endMonth = todayDate.slice(0, 7);
  const monthKeys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    monthKeys.push(shiftMonth(endMonth, -i));
  }
  const startMonth = monthKeys[0];
  const endDays = getDaysInMonth(endMonth);

  const prevEndMonth = shiftMonth(startMonth, -1);
  const prevStartMonth = shiftMonth(startMonth, -count);
  const prevEndDays = getDaysInMonth(prevEndMonth);

  return {
    period,
    selectedMonth: endMonth,
    startDate: `${startMonth}-01`,
    endDate: `${endMonth}-${String(endDays).padStart(2, '0')}`,
    prevStartDate: `${prevStartMonth}-01`,
    prevEndDate: `${prevEndMonth}-${String(prevEndDays).padStart(2, '0')}`,
    label: `${formatMonthShortYear(startMonth)} – ${formatMonthShortYear(endMonth)}`,
    previousLabel: `prior ${count}M`,
    granularity: 'monthly',
    monthKeys,
    dayKeys: [],
  };
}

export function computePeriodDelta(
  current: number,
  previous: number,
  previousTransactionCount: number,
  previousLabel: string
): PeriodDelta {
  if (previousTransactionCount === 0) {
    return {
      percent: null,
      direction: current > 0 ? 'up' : current < 0 ? 'down' : 'flat',
      text: `No data in ${previousLabel}`,
      hasPreviousData: false,
    };
  }

  if (previous === 0) {
    if (current === 0) {
      return {
        percent: 0,
        direction: 'flat',
        text: `0% vs ${previousLabel}`,
        hasPreviousData: true,
      };
    }
    return {
      percent: null,
      direction: current > 0 ? 'up' : 'down',
      text: `From 0 in ${previousLabel}`,
      hasPreviousData: true,
    };
  }

  const rawPercent = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(rawPercent * 10) / 10;
  const formatted = Number.isInteger(rounded) ? String(Math.abs(rounded)) : Math.abs(rounded).toFixed(1);

  if (rounded > 0) {
    return {
      percent: rounded,
      direction: 'up',
      text: `+${formatted}% vs ${previousLabel}`,
      hasPreviousData: true,
    };
  }
  if (rounded < 0) {
    return {
      percent: rounded,
      direction: 'down',
      text: `−${formatted}% vs ${previousLabel}`,
      hasPreviousData: true,
    };
  }
  return {
    percent: 0,
    direction: 'flat',
    text: `0% vs ${previousLabel}`,
    hasPreviousData: true,
  };
}

export interface CadenceSummary {
  daily: { income: number; expense: number };
  weekly: { income: number; expense: number };
  monthly: { income: number; expense: number };
  yearly: { income: number; expense: number };
}

export function buildCadenceSummaries(
  transactions: Transaction[],
  todayDate = getTodayLocalDate()
): CadenceSummary {
  const currentMonth = todayDate.slice(0, 7);
  const currentYear = todayDate.slice(0, 4);
  const endDt = parseLocalDate(todayDate);
  const weekStartDt = new Date(endDt);
  weekStartDt.setDate(endDt.getDate() - 6);
  const weekStart = formatLocalDateObj(weekStartDt);

  const summary: CadenceSummary = {
    daily: { income: 0, expense: 0 },
    weekly: { income: 0, expense: 0 },
    monthly: { income: 0, expense: 0 },
    yearly: { income: 0, expense: 0 },
  };

  for (const tx of transactions) {
    const field = tx.type === 'income' ? 'income' : 'expense';
    if (tx.date === todayDate) {
      summary.daily[field] += tx.amount;
    }
    if (tx.date >= weekStart && tx.date <= todayDate) {
      summary.weekly[field] += tx.amount;
    }
    if (tx.date.startsWith(currentMonth)) {
      summary.monthly[field] += tx.amount;
    }
    if (tx.date.startsWith(currentYear)) {
      summary.yearly[field] += tx.amount;
    }
  }

  return summary;
}

export function buildInsightsSummary(
  transactions: Transaction[],
  categories: Category[],
  subcategories: Subcategory[],
  range: PeriodRange,
  budgets: MonthlyBudget[] = [],
  fallbackMonthlyBudget: number | null = null,
  todayDate = getTodayLocalDate()
) {
  const currentTxs = transactions.filter(
    (tx) => tx.date >= range.startDate && tx.date <= range.endDate
  );
  const previousTxs = transactions.filter(
    (tx) => tx.date >= range.prevStartDate && tx.date <= range.prevEndDate
  );

  let totalIncome = 0;
  let totalExpense = 0;
  const expenseByDay = new Map<string, number>();

  for (const tx of currentTxs) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      expenseByDay.set(tx.date, (expenseByDay.get(tx.date) ?? 0) + tx.amount);
    }
  }
  const netSavings = totalIncome - totalExpense;

  let prevIncome = 0;
  let prevExpense = 0;
  for (const tx of previousTxs) {
    if (tx.type === 'income') prevIncome += tx.amount;
    else prevExpense += tx.amount;
  }
  const prevNet = prevIncome - prevExpense;

  const incomeDelta = computePeriodDelta(
    totalIncome,
    prevIncome,
    previousTxs.length,
    range.previousLabel
  );
  const expenseDelta = computePeriodDelta(
    totalExpense,
    prevExpense,
    previousTxs.length,
    range.previousLabel
  );
  const netDelta = computePeriodDelta(
    netSavings,
    prevNet,
    previousTxs.length,
    range.previousLabel
  );

  // Elapsed days for average daily spending
  let activeDaysCount = 1;
  if (range.period === '1W') {
    activeDaysCount = 7;
  } else if (range.period === '1M') {
    const currentMonth = todayDate.slice(0, 7);
    if (range.selectedMonth === currentMonth) {
      activeDaysCount = Math.max(1, Number(todayDate.slice(8, 10)) || 1);
    } else if (range.selectedMonth > currentMonth) {
      activeDaysCount = 1;
    } else {
      activeDaysCount = getDaysInMonth(range.selectedMonth);
    }
  } else {
    const effectiveEnd = range.endDate < todayDate ? range.endDate : todayDate;
    if (effectiveEnd >= range.startDate) {
      const startMs = parseLocalDate(range.startDate).getTime();
      const endMs = parseLocalDate(effectiveEnd).getTime();
      activeDaysCount = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
    }
  }
  const averageDailySpending = totalExpense > 0 ? totalExpense / activeDaysCount : 0;

  // Highest spending day
  let highestSpendingDay: { date: string; label: string; amount: number } | null = null;
  for (const [date, amount] of expenseByDay.entries()) {
    if (!highestSpendingDay || amount > highestSpendingDay.amount) {
      const parsed = parseLocalDate(date);
      highestSpendingDay = {
        date,
        label: parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        amount,
      };
    }
  }

  // Build time series
  const series: TimeSeriesPoint[] = [];
  if (range.granularity === 'daily') {
    const byDay = new Map<string, { income: number; expense: number }>();
    for (const tx of currentTxs) {
      const bucket = byDay.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') bucket.income += tx.amount;
      else bucket.expense += tx.amount;
      byDay.set(tx.date, bucket);
    }

    for (const key of range.dayKeys) {
      const bucket = byDay.get(key) ?? { income: 0, expense: 0 };
      const parsed = parseLocalDate(key);
      const dayNum = String(parsed.getDate());
      const shortWeekday = parsed.toLocaleDateString('en-US', { weekday: 'short' });
      const fullLabel = parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      series.push({
        key,
        label: range.period === '1W' ? shortWeekday : dayNum,
        shortLabel: range.period === '1W' ? shortWeekday.slice(0, 1) : dayNum,
        fullLabel,
        income: bucket.income,
        expense: bucket.expense,
      });
    }
  } else {
    const byMonth = new Map<string, { income: number; expense: number }>();
    for (const tx of currentTxs) {
      const mKey = tx.date.slice(0, 7);
      const bucket = byMonth.get(mKey) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') bucket.income += tx.amount;
      else bucket.expense += tx.amount;
      byMonth.set(mKey, bucket);
    }

    for (const mKey of range.monthKeys) {
      const bucket = byMonth.get(mKey) ?? { income: 0, expense: 0 };
      const short = formatMonthShort(mKey);
      series.push({
        key: mKey,
        label: short,
        shortLabel: short.slice(0, 1),
        fullLabel: formatMonthLongYear(mKey),
        income: bucket.income,
        expense: bucket.expense,
      });
    }
  }

  // Expense category breakdown + subcategory details
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const subMap = new Map(subcategories.map((s) => [s.id, s]));
  const fallbackExpCat =
    catMap.get('exp-other') ??
    categories.find((c) => c.type === 'expense') ?? {
      id: 'exp-other',
      name: 'Other',
      type: 'expense' as const,
      icon: 'tag' as const,
      isDefault: true,
    };

  const expenseGroups = new Map<
    string,
    {
      category: Category;
      amount: number;
      count: number;
      subTotals: Map<string, { subcategoryId: string | null; name: string; amount: number; count: number }>;
    }
  >();

  for (const tx of currentTxs) {
    if (tx.type !== 'expense') continue;
    const cat = catMap.get(tx.categoryId) ?? fallbackExpCat;
    let group = expenseGroups.get(cat.id);
    if (!group) {
      group = {
        category: cat,
        amount: 0,
        count: 0,
        subTotals: new Map(),
      };
      expenseGroups.set(cat.id, group);
    }
    group.amount += tx.amount;
    group.count += 1;

    const sub = tx.subcategoryId ? subMap.get(tx.subcategoryId) : undefined;
    const subKey = sub ? sub.id : '__none__';
    const subName = sub ? sub.name : 'Unspecified';
    const subEntry = group.subTotals.get(subKey) ?? {
      subcategoryId: sub ? sub.id : null,
      name: subName,
      amount: 0,
      count: 0,
    };
    subEntry.amount += tx.amount;
    subEntry.count += 1;
    group.subTotals.set(subKey, subEntry);
  }

  const expenseBreakdown: CategoryBreakdownItem[] = Array.from(expenseGroups.values())
    .sort((a, b) => b.amount - a.amount)
    .map((group) => {
      const percentage = totalExpense > 0 ? (group.amount / totalExpense) * 100 : 0;
      const subItems: SubcategoryBreakdownItem[] = Array.from(group.subTotals.values())
        .sort((a, b) => b.amount - a.amount)
        .map((sub) => ({
          subcategoryId: sub.subcategoryId,
          name: sub.name,
          amount: sub.amount,
          percentage: group.amount > 0 ? (sub.amount / group.amount) * 100 : 0,
          count: sub.count,
        }));
      return {
        category: group.category,
        amount: group.amount,
        percentage,
        count: group.count,
        subcategories: subItems,
      };
    });

  const highestSpendingCategory = expenseBreakdown.length > 0 ? expenseBreakdown[0] : null;

  const budgetPerformance: MonthlyBudgetSnapshot = computeMonthlyBudgetSnapshot({
    month: range.selectedMonth,
    transactions,
    categories,
    budgets,
    fallbackOverallBudget: fallbackMonthlyBudget,
  });

  return {
    currentTxs,
    previousTxs,
    totalIncome,
    totalExpense,
    netSavings,
    incomeDelta,
    expenseDelta,
    netDelta,
    averageDailySpending,
    highestSpendingCategory,
    highestSpendingDay,
    budgetPerformance,
    series,
    expenseBreakdown,
  };
}

export interface SixMonthCashFlowPoint {
  monthKey: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  net: number;
}

export interface SixMonthCashFlowSummary {
  points: SixMonthCashFlowPoint[];
  rangeLabel: string;
  hasData: boolean;
  hasNegativeNet: boolean;
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
}

export function buildSixMonthCashFlow(
  transactions: Transaction[],
  dateFormat: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY',
  todayDate = getTodayLocalDate()
): SixMonthCashFlowSummary {
  const endMonth = todayDate.slice(0, 7);
  const monthKeys: string[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    monthKeys.push(shiftMonth(endMonth, -i));
  }

  const byMonth = new Map<string, { income: number; expense: number }>();
  for (const key of monthKeys) {
    byMonth.set(key, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const mKey = tx.date.slice(0, 7);
    const bucket = byMonth.get(mKey);
    if (!bucket) continue;
    if (tx.type === 'income') bucket.income += tx.amount;
    else bucket.expense += tx.amount;
  }

  let totalIncome = 0;
  let totalExpense = 0;
  let hasData = false;
  let hasNegativeNet = false;

  const points: SixMonthCashFlowPoint[] = monthKeys.map((monthKey) => {
    const bucket = byMonth.get(monthKey) ?? { income: 0, expense: 0 };
    const net = bucket.income - bucket.expense;
    totalIncome += bucket.income;
    totalExpense += bucket.expense;
    if (bucket.income > 0 || bucket.expense > 0) hasData = true;
    if (net < 0) hasNegativeNet = true;
    return {
      monthKey,
      label: formatMonthShort(monthKey),
      fullLabel: formatMonthLongYear(monthKey, dateFormat, currency),
      income: bucket.income,
      expense: bucket.expense,
      net,
    };
  });

  return {
    points,
    rangeLabel: `${formatMonthShortYear(monthKeys[0])} – ${formatMonthShortYear(endMonth)}`,
    hasData,
    hasNegativeNet,
    totalIncome,
    totalExpense,
    totalNet: totalIncome - totalExpense,
  };
}

export interface SpendingForecastPoint {
  monthKey: string;
  label: string;
  fullLabel: string;
  actual: number | null;
  forecast: number | null;
  isCurrent: boolean;
  isForecast: boolean;
}

export interface SpendingForecastSummary {
  points: SpendingForecastPoint[];
  averageMonthly: number;
  nextMonthForecast: number;
  hasData: boolean;
}

export function buildSpendingForecast(
  transactions: Transaction[],
  dateFormat: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY',
  todayDate = getTodayLocalDate()
): SpendingForecastSummary {
  const currentMonth = todayDate.slice(0, 7);

  // Sum expenses per month across all transactions
  const expenseByMonth = new Map<string, number>();
  let hasAnyExpense = false;
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    hasAnyExpense = true;
    const mKey = tx.date.slice(0, 7);
    expenseByMonth.set(mKey, (expenseByMonth.get(mKey) ?? 0) + tx.amount);
  }

  if (!hasAnyExpense) {
    return {
      points: [],
      averageMonthly: 0,
      nextMonthForecast: 0,
      hasData: false,
    };
  }

  // Look back up to 6 completed prior months for historical average
  const priorMonthKeys: string[] = [];
  for (let i = 6; i >= 1; i -= 1) {
    priorMonthKeys.push(shiftMonth(currentMonth, -i));
  }

  const activePrior = priorMonthKeys
    .map((key, idx) => ({
      key,
      idx,
      amount: expenseByMonth.get(key) ?? 0,
    }))
    .filter((entry) => entry.amount > 0);

  const currentActual = expenseByMonth.get(currentMonth) ?? 0;
  const daysInCurrentMonth = Math.max(1, getDaysInMonth(currentMonth));
  const elapsedDays = Math.min(
    daysInCurrentMonth,
    Math.max(1, Number(todayDate.slice(8, 10)) || 1)
  );

  // Simple historical average (fallback to current month pace if no prior months exist)
  let simpleAverage = 0;
  let weightedAverage = 0;
  let dampedSlope = 0;

  if (activePrior.length > 0) {
    const sum = activePrior.reduce((acc, e) => acc + e.amount, 0);
    simpleAverage = sum / activePrior.length;

    // Recency-weighted average
    let weightSum = 0;
    let weightedTotal = 0;
    activePrior.forEach((entry, orderIdx) => {
      const w = 1 + orderIdx * 0.35;
      weightedTotal += entry.amount * w;
      weightSum += w;
    });
    weightedAverage = weightSum > 0 ? weightedTotal / weightSum : simpleAverage;

    // Gentle damped trend slope if >= 2 prior active months exist
    if (activePrior.length >= 2) {
      const n = activePrior.length;
      const meanX = (n - 1) / 2;
      const meanY = simpleAverage;
      let num = 0;
      let den = 0;
      activePrior.forEach((entry, i) => {
        const dx = i - meanX;
        num += dx * (entry.amount - meanY);
        den += dx * dx;
      });
      const rawSlope = den > 0 ? num / den : 0;
      const maxStep = simpleAverage * 0.1;
      dampedSlope = Math.max(-maxStep, Math.min(maxStep, rawSlope * 0.45));
    }
  } else {
    // Only current-month expenses exist: project from current daily average
    simpleAverage = (currentActual / elapsedDays) * daysInCurrentMonth;
    weightedAverage = simpleAverage;
    dampedSlope = 0;
  }

  const roundAmount = (val: number) =>
    currency === 'JPY' || currency === 'MMK'
      ? Math.max(0, Math.round(val))
      : Math.max(0, Math.round(val * 100) / 100);

  const remainingDays = Math.max(0, daysInCurrentMonth - elapsedDays);
  const dailyHistoricalRate = weightedAverage / daysInCurrentMonth;
  const currentProjected = roundAmount(
    currentActual + dailyHistoricalRate * remainingDays
  );

  // Build seamless 7-month series: 3 prior actuals + current bridge + 3 forecast months
  const points: SpendingForecastPoint[] = [];

  for (let i = 3; i >= 1; i -= 1) {
    const mKey = shiftMonth(currentMonth, -i);
    points.push({
      monthKey: mKey,
      label: formatMonthShort(mKey),
      fullLabel: formatMonthLongYear(mKey, dateFormat, currency),
      actual: expenseByMonth.get(mKey) ?? 0,
      forecast: null,
      isCurrent: false,
      isForecast: false,
    });
  }

  points.push({
    monthKey: currentMonth,
    label: formatMonthShort(currentMonth),
    fullLabel: formatMonthLongYear(currentMonth, dateFormat, currency),
    actual: currentActual,
    forecast: currentProjected,
    isCurrent: true,
    isForecast: false,
  });

  for (let k = 1; k <= 3; k += 1) {
    const mKey = shiftMonth(currentMonth, k);
    const projected = roundAmount(weightedAverage + dampedSlope * k);
    points.push({
      monthKey: mKey,
      label: formatMonthShort(mKey),
      fullLabel: formatMonthLongYear(mKey, dateFormat, currency),
      actual: null,
      forecast: projected,
      isCurrent: false,
      isForecast: true,
    });
  }

  const nextMonthForecast = points.find((p) => p.isForecast)?.forecast ?? roundAmount(weightedAverage);

  return {
    points,
    averageMonthly: roundAmount(simpleAverage),
    nextMonthForecast,
    hasData: true,
  };
}

export function buildCategoryInsights(
  transactions: Transaction[],
  category: Category,
  subcategories: Subcategory[],
  range: PeriodRange
) {
  const currentCatTxs = transactions.filter(
    (tx) =>
      tx.categoryId === category.id &&
      tx.type === category.type &&
      tx.date >= range.startDate &&
      tx.date <= range.endDate
  );

  const prevRangeTxs = transactions.filter(
    (tx) => tx.date >= range.prevStartDate && tx.date <= range.prevEndDate
  );
  const prevCatTxs = prevRangeTxs.filter(
    (tx) => tx.categoryId === category.id && tx.type === category.type
  );

  const totalAmount = currentCatTxs.reduce((sum, tx) => sum + tx.amount, 0);
  const prevAmount = prevCatTxs.reduce((sum, tx) => sum + tx.amount, 0);
  const delta = computePeriodDelta(
    totalAmount,
    prevAmount,
    prevRangeTxs.length,
    range.previousLabel
  );

  // Series
  const series: { key: string; label: string; shortLabel: string; fullLabel: string; amount: number }[] = [];
  if (range.granularity === 'daily') {
    const byDay = new Map<string, number>();
    for (const tx of currentCatTxs) {
      byDay.set(tx.date, (byDay.get(tx.date) ?? 0) + tx.amount);
    }
    for (const key of range.dayKeys) {
      const parsed = parseLocalDate(key);
      const dayNum = String(parsed.getDate());
      const shortWeekday = parsed.toLocaleDateString('en-US', { weekday: 'short' });
      series.push({
        key,
        label: range.period === '1W' ? shortWeekday : dayNum,
        shortLabel: range.period === '1W' ? shortWeekday.slice(0, 1) : dayNum,
        fullLabel: parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        amount: byDay.get(key) ?? 0,
      });
    }
  } else {
    const byMonth = new Map<string, number>();
    for (const tx of currentCatTxs) {
      const mKey = tx.date.slice(0, 7);
      byMonth.set(mKey, (byMonth.get(mKey) ?? 0) + tx.amount);
    }
    for (const mKey of range.monthKeys) {
      const short = formatMonthShort(mKey);
      series.push({
        key: mKey,
        label: short,
        shortLabel: short.slice(0, 1),
        fullLabel: formatMonthLongYear(mKey),
        amount: byMonth.get(mKey) ?? 0,
      });
    }
  }

  // Subcategory breakdown
  const subMap = new Map(subcategories.map((s) => [s.id, s]));
  const subGroups = new Map<string, SubcategoryBreakdownItem>();
  for (const tx of currentCatTxs) {
    const sub = tx.subcategoryId ? subMap.get(tx.subcategoryId) : undefined;
    const key = sub ? sub.id : '__none__';
    const existing = subGroups.get(key) ?? {
      subcategoryId: sub ? sub.id : null,
      name: sub ? sub.name : 'Unspecified',
      amount: 0,
      percentage: 0,
      count: 0,
    };
    existing.amount += tx.amount;
    existing.count += 1;
    subGroups.set(key, existing);
  }

  const subcategoryBreakdown = Array.from(subGroups.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({
      ...item,
      percentage: totalAmount > 0 ? (item.amount / totalAmount) * 100 : 0,
    }));

  const sortedTxs = [...currentCatTxs].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
  );

  return {
    totalAmount,
    previousAmount: prevAmount,
    delta,
    transactionCount: currentCatTxs.length,
    series,
    subcategoryBreakdown,
    transactions: sortedTxs,
  };
}
