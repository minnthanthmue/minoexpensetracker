import type {
  Category,
  MonthlyBudget,
  RecurringFrequency,
  RecurringTransaction,
  Transaction,
} from '../types/mino';
import { getDaysInMonth, getTodayLocalDate, parseLocalDate, shiftMonth } from './format';

/**
 * Advance a YYYY-MM-DD schedule date by one recurrence step, preserving day-of-month clamping.
 */
export function advanceScheduleDate(
  currentDate: string,
  frequency: RecurringFrequency,
  anchorDay?: number
): string {
  const [y, m, d] = currentDate.split('-').map(Number);
  const targetDay = anchorDay ?? (d || 1);

  if (frequency === 'daily') {
    const dt = parseLocalDate(currentDate);
    dt.setDate(dt.getDate() + 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
  }

  if (frequency === 'weekly') {
    const dt = parseLocalDate(currentDate);
    dt.setDate(dt.getDate() + 7);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
  }

  if (frequency === 'monthly') {
    const monthKey = `${y}-${String(m).padStart(2, '0')}`;
    const nextMonth = shiftMonth(monthKey, 1);
    const maxDay = getDaysInMonth(nextMonth);
    const clampedDay = Math.min(targetDay, maxDay);
    return `${nextMonth}-${String(clampedDay).padStart(2, '0')}`;
  }

  // yearly
  const nextYear = y + 1;
  const nextMonthKey = `${nextYear}-${String(m).padStart(2, '0')}`;
  const maxDay = getDaysInMonth(nextMonthKey);
  const clampedDay = Math.min(targetDay, maxDay);
  return `${nextMonthKey}-${String(clampedDay).padStart(2, '0')}`;
}

export interface RecurringGenerationResult {
  generatedTransactions: Transaction[];
  updatedRules: RecurringTransaction[];
}

function makeRecurringTxId(ruleId: string, occDate: string): string {
  return `rec-${ruleId}-${occDate}`;
}

/**
 * Deterministically generate due recurring transactions up to `todayDate` without creating duplicates.
 */
export function generateDueRecurringTransactions(
  rules: RecurringTransaction[],
  existingTransactions: Transaction[],
  todayDate = getTodayLocalDate()
): RecurringGenerationResult {
  const existingKeys = new Set<string>();
  const existingIds = new Set<string>();
  for (const tx of existingTransactions) {
    existingIds.add(tx.id);
    if (tx.recurringId && tx.recurringDate) {
      existingKeys.add(`${tx.recurringId}::${tx.recurringDate}`);
    } else if (tx.recurringId) {
      existingKeys.add(`${tx.recurringId}::${tx.date}`);
    }
  }

  const generatedTransactions: Transaction[] = [];
  const updatedRules: RecurringTransaction[] = [];
  let baseCreatedAt = Date.now();

  for (const rule of rules) {
    if (!rule.enabled) {
      updatedRules.push(rule);
      continue;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(rule.startDate)) {
      updatedRules.push(rule);
      continue;
    }

    const anchorDay = Number(rule.startDate.split('-')[2]) || 1;
    let cursor =
      rule.nextDueDate && /^\d{4}-\d{2}-\d{2}$/.test(rule.nextDueDate)
        ? rule.nextDueDate
        : rule.startDate;
    if (cursor < rule.startDate) {
      cursor = rule.startDate;
    }

    let lastGen = rule.lastGeneratedDate;
    const cutoff = rule.endDate && rule.endDate < todayDate ? rule.endDate : todayDate;

    // Safety cap of 400 steps per rule to prevent accidental infinite loops on malformed dates
    let guard = 0;
    while (cursor <= cutoff && guard < 400) {
      guard += 1;
      const dedupeKey = `${rule.id}::${cursor}`;
      const txId = makeRecurringTxId(rule.id, cursor);

      if (!existingKeys.has(dedupeKey) && !existingIds.has(txId)) {
        existingKeys.add(dedupeKey);
        existingIds.add(txId);
        generatedTransactions.push({
          id: txId,
          type: rule.type,
          amount: rule.amount,
          categoryId: rule.categoryId,
          ...(rule.subcategoryId ? { subcategoryId: rule.subcategoryId } : {}),
          description: rule.name,
          ...(rule.notes ? { notes: rule.notes } : {}),
          ...(rule.paymentMethod ? { paymentMethod: rule.paymentMethod } : {}),
          date: cursor,
          recurringId: rule.id,
          recurringDate: cursor,
          createdAt: baseCreatedAt,
        });
        baseCreatedAt += 1;
      }

      if (!lastGen || cursor > lastGen) {
        lastGen = cursor;
      }

      cursor = advanceScheduleDate(cursor, rule.frequency, anchorDay);
    }

    const stillActive = !rule.endDate || cursor <= rule.endDate;
    updatedRules.push({
      ...rule,
      nextDueDate: cursor,
      ...(lastGen ? { lastGeneratedDate: lastGen } : {}),
      enabled: stillActive ? rule.enabled : false,
    });
  }

  return { generatedTransactions, updatedRules };
}

export interface UpcomingRecurringItem {
  rule: RecurringTransaction;
  dueDate: string;
}

export function getUpcomingRecurring(
  rules: RecurringTransaction[],
  fromDate = getTodayLocalDate(),
  limit = 8
): UpcomingRecurringItem[] {
  const items: UpcomingRecurringItem[] = [];
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const nextDate = rule.nextDueDate || rule.startDate;
    if (rule.endDate && nextDate > rule.endDate) continue;
    if (nextDate >= fromDate) {
      items.push({ rule, dueDate: nextDate });
    }
  }
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, limit);
}

export interface CategoryBudgetProgress {
  category: Category;
  limit: number;
  spent: number;
  remaining: number;
  ratio: number;
  status: 'normal' | 'approaching' | 'exceeded';
}

export interface MonthlyBudgetSnapshot {
  month: string;
  overallLimit: number | null;
  hasExplicitPlan: boolean;
  totalSpent: number;
  remaining: number | null;
  ratio: number;
  status: 'none' | 'normal' | 'approaching' | 'exceeded';
  categoryBudgets: CategoryBudgetProgress[];
}

/**
 * Compute accurate overall + per-category budget progress for a specific YYYY-MM month.
 */
export function computeMonthlyBudgetSnapshot(params: {
  month: string;
  transactions: Transaction[];
  categories: Category[];
  budgets: MonthlyBudget[];
  fallbackOverallBudget: number | null;
}): MonthlyBudgetSnapshot {
  const { month, transactions, categories, budgets, fallbackOverallBudget } = params;

  const explicit = budgets.find((b) => b.month === month);
  const overallLimit = explicit ? explicit.overallLimit : fallbackOverallBudget;
  const categoryLimits = explicit ? explicit.categoryLimits : {};

  let totalSpent = 0;
  const spentByCategory = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.date.startsWith(month)) continue;
    totalSpent += tx.amount;
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const remaining = overallLimit !== null ? overallLimit - totalSpent : null;
  const ratio = overallLimit && overallLimit > 0 ? totalSpent / overallLimit : 0;

  let status: MonthlyBudgetSnapshot['status'] = 'none';
  if (overallLimit !== null && overallLimit > 0) {
    if (totalSpent > overallLimit) status = 'exceeded';
    else if (ratio >= 0.8) status = 'approaching';
    else status = 'normal';
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const categoryBudgets: CategoryBudgetProgress[] = [];

  for (const [categoryId, limit] of Object.entries(categoryLimits)) {
    if (!Number.isFinite(limit) || limit <= 0) continue;
    const category = catMap.get(categoryId);
    if (!category || category.type !== 'expense') continue;
    const spent = spentByCategory.get(categoryId) ?? 0;
    const catRatio = spent / limit;
    const catStatus: CategoryBudgetProgress['status'] =
      spent > limit ? 'exceeded' : catRatio >= 0.8 ? 'approaching' : 'normal';
    categoryBudgets.push({
      category,
      limit,
      spent,
      remaining: limit - spent,
      ratio: catRatio,
      status: catStatus,
    });
  }

  categoryBudgets.sort((a, b) => b.ratio - a.ratio);

  return {
    month,
    overallLimit,
    hasExplicitPlan: Boolean(explicit),
    totalSpent,
    remaining,
    ratio,
    status,
    categoryBudgets,
  };
}
