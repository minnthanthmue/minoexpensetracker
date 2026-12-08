import {
  CURRENCIES,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  DEFAULT_SUBCATEGORIES,
} from '../data/defaults';

import type {
  Category,
  CategoryIconName,
  MinoBackup,
  MinoSettings,
  MonthlyBudgetRecord,
  PaymentMethod,
  Subcategory,
  Transaction,
} from '../types/mino';

import { isValidLocalDate } from './format';

const KEYS = {
  transactions: 'mino_transactions_v1',
  categories: 'mino_categories_v1',
  subcategories: 'mino_subcategories_v1',
  settings: 'mino_settings_v1',
  budgetHistory: 'mino_budget_history_v1',
} as const;

// Account-specific local storage
let activeUserId: string | null = null;

export function setStorageUser(userId: string | null): void {
  activeUserId = userId;
}

function getStorageKey(key: string): string {
  return activeUserId ? `${key}_${activeUserId}` : key;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>([
  'cash',
  'card',
  'bank',
  'wallet',
]);

const VALID_CATEGORY_ICONS = new Set<CategoryIconName>([
  'utensils',
  'train',
  'shopping-bag',
  'receipt',
  'film',
  'heart-pulse',
  'graduation-cap',
  'tag',
  'briefcase',
  'laptop',
  'gift',
  'coffee',
  'home',
  'car',
  'plane',
  'music',
  'book',
  'wrench',
  'wallet',
  'smartphone',
]);

function sanitizeTransaction(item: unknown): Transaction | null {
  if (typeof item !== 'object' || item === null) return null;

  const raw = item as Partial<Transaction>;

  if (
    typeof raw.id !== 'string' ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.amount !== 'number' ||
    !Number.isFinite(raw.amount) ||
    raw.amount <= 0 ||
    typeof raw.categoryId !== 'string' ||
    typeof raw.date !== 'string' ||
    !isValidLocalDate(raw.date)
  ) {
    return null;
  }

  const notes =
    typeof raw.notes === 'string' && raw.notes.trim()
      ? raw.notes.trim()
      : undefined;

  const subcategoryId =
    typeof raw.subcategoryId === 'string' && raw.subcategoryId.trim()
      ? raw.subcategoryId.trim()
      : undefined;

  const paymentMethod =
    typeof raw.paymentMethod === 'string' &&
    VALID_PAYMENT_METHODS.has(raw.paymentMethod as PaymentMethod)
      ? (raw.paymentMethod as PaymentMethod)
      : undefined;

  return {
    id: raw.id,
    type: raw.type,
    amount: raw.amount,
    categoryId: raw.categoryId,
    ...(subcategoryId ? { subcategoryId } : {}),
    description:
      typeof raw.description === 'string' ? raw.description : '',
    ...(notes ? { notes } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    date: raw.date,
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function hasValidTransactionOptionals(item: unknown): boolean {
  if (typeof item !== 'object' || item === null) return false;

  const raw = item as Record<string, unknown>;

  return (
    (!('description' in raw) || typeof raw.description === 'string') &&
    (!('notes' in raw) || typeof raw.notes === 'string') &&
    (!('subcategoryId' in raw) ||
      (typeof raw.subcategoryId === 'string' &&
        Boolean(raw.subcategoryId.trim()))) &&
    (!('paymentMethod' in raw) ||
      (typeof raw.paymentMethod === 'string' &&
        VALID_PAYMENT_METHODS.has(raw.paymentMethod as PaymentMethod))) &&
    (!('createdAt' in raw) ||
      (typeof raw.createdAt === 'number' &&
        Number.isFinite(raw.createdAt)))
  );
}

function sanitizeCategory(item: unknown): Category | null {
  if (typeof item !== 'object' || item === null) return null;

  const raw = item as Partial<Category>;

  if (
    typeof raw.id !== 'string' ||
    !raw.id.trim() ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.icon !== 'string' ||
    !VALID_CATEGORY_ICONS.has(raw.icon as CategoryIconName) ||
    (raw.isDefault !== undefined && typeof raw.isDefault !== 'boolean')
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name.trim(),
    type: raw.type,
    icon: raw.icon as CategoryIconName,
    ...(typeof raw.isDefault === 'boolean'
      ? { isDefault: raw.isDefault }
      : {}),
  };
}

function sanitizeSubcategory(item: unknown): Subcategory | null {
  if (typeof item !== 'object' || item === null) return null;

  const raw = item as Partial<Subcategory>;

  if (
    typeof raw.id !== 'string' ||
    !raw.id.trim() ||
    typeof raw.categoryId !== 'string' ||
    !raw.categoryId.trim() ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    (raw.isDefault !== undefined && typeof raw.isDefault !== 'boolean')
  ) {
    return null;
  }

  return {
    id: raw.id,
    categoryId: raw.categoryId,
    name: raw.name.trim(),
    ...(typeof raw.isDefault === 'boolean'
      ? { isDefault: raw.isDefault }
      : {}),
  };
}

function sanitizeBudgetHistory(
  item: unknown
): MonthlyBudgetRecord | null {
  if (typeof item !== 'object' || item === null) return null;

  const raw = item as Partial<MonthlyBudgetRecord>;

  if (
    typeof raw.month !== 'string' ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.month) ||
    typeof raw.budget !== 'number' ||
    !Number.isFinite(raw.budget) ||
    raw.budget <= 0
  ) {
    return null;
  }

  return {
    month: raw.month,
    budget: raw.budget,
  };
}

function mergeDefaultCategories(saved: Category[]): Category[] {
  const existingIds = new Set(saved.map((category) => category.id));

  const missingDefaults = DEFAULT_CATEGORIES.filter(
    (category) => !existingIds.has(category.id)
  );

  if (missingDefaults.length === 0) return saved;

  const result = [...saved];

  for (const category of missingDefaults) {
    if (category.type === 'expense') {
      const otherIndex = result.findIndex(
        (item) => item.id === 'exp-other'
      );

      if (otherIndex !== -1) {
        result.splice(otherIndex, 0, category);
        continue;
      }
    }

    result.push(category);
  }

  return result;
}

function mergeDefaultSubcategories(
  saved: Subcategory[]
): Subcategory[] {
  const existingIds = new Set(saved.map((item) => item.id));

  const missingDefaults = DEFAULT_SUBCATEGORIES.filter(
    (item) => !existingIds.has(item.id)
  );

  if (missingDefaults.length === 0) return saved;

  return [...saved, ...missingDefaults];
}

// Transactions
export function loadTransactions(): Transaction[] {
  const key = getStorageKey(KEYS.transactions);
  const parsed = safeParse<unknown>(localStorage.getItem(key), []);

  if (!Array.isArray(parsed)) return [];

  const valid: Transaction[] = [];

  for (const item of parsed) {
    const transaction = sanitizeTransaction(item);

    if (transaction) valid.push(transaction);
  }

  return valid;
}

export function saveTransactions(transactions: Transaction[]): void {
  localStorage.setItem(
    getStorageKey(KEYS.transactions),
    JSON.stringify(transactions)
  );
}

// Budget history
export function loadBudgetHistory(): MonthlyBudgetRecord[] {
  const parsed = safeParse<unknown>(
    localStorage.getItem(getStorageKey(KEYS.budgetHistory)),
    []
  );

  if (!Array.isArray(parsed)) return [];

  const result = new Map<string, MonthlyBudgetRecord>();

  for (const item of parsed) {
    const record = sanitizeBudgetHistory(item);

    if (record) result.set(record.month, record);
  }

  return [...result.values()].sort((a, b) =>
    b.month.localeCompare(a.month)
  );
}

export function saveBudgetHistory(
  history: MonthlyBudgetRecord[]
): void {
  localStorage.setItem(
    getStorageKey(KEYS.budgetHistory),
    JSON.stringify(history)
  );
}

// Categories
export function loadCategories(): Category[] {
  const parsed = safeParse<unknown>(
    localStorage.getItem(getStorageKey(KEYS.categories)),
    null
  );

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return DEFAULT_CATEGORIES;
  }

  const valid = parsed
    .map(sanitizeCategory)
    .filter((item): item is Category => item !== null);

  if (valid.length === 0) return DEFAULT_CATEGORIES;

  return mergeDefaultCategories(valid);
}

export function saveCategories(categories: Category[]): void {
  localStorage.setItem(
    getStorageKey(KEYS.categories),
    JSON.stringify(categories)
  );
}

// Subcategories
export function loadSubcategories(): Subcategory[] {
  const raw = localStorage.getItem(
    getStorageKey(KEYS.subcategories)
  );

  if (raw === null) return DEFAULT_SUBCATEGORIES;

  const parsed = safeParse<unknown>(raw, null);

  if (!Array.isArray(parsed)) return DEFAULT_SUBCATEGORIES;

  const valid = parsed
    .map(sanitizeSubcategory)
    .filter((item): item is Subcategory => item !== null);

  return mergeDefaultSubcategories(valid);
}

export function saveSubcategories(
  subcategories: Subcategory[]
): void {
  localStorage.setItem(
    getStorageKey(KEYS.subcategories),
    JSON.stringify(subcategories)
  );
}

// Settings
export function loadSettings(): MinoSettings {
  const parsedValue = safeParse<unknown>(
    localStorage.getItem(getStorageKey(KEYS.settings)),
    {}
  );

  const parsed =
    typeof parsedValue === 'object' && parsedValue !== null
      ? (parsedValue as Partial<MinoSettings>)
      : {};

  return {
    currency: CURRENCIES.some(
      (currency) => currency.code === parsed.currency
    )
      ? (parsed.currency as MinoSettings['currency'])
      : DEFAULT_SETTINGS.currency,

    monthlyBudget:
      typeof parsed.monthlyBudget === 'number' &&
      Number.isFinite(parsed.monthlyBudget) &&
      parsed.monthlyBudget > 0
        ? parsed.monthlyBudget
        : null,

    darkMode:
      typeof parsed.darkMode === 'boolean'
        ? parsed.darkMode
        : DEFAULT_SETTINGS.darkMode,
  };
}

export function saveSettings(settings: MinoSettings): void {
  localStorage.setItem(
    getStorageKey(KEYS.settings),
    JSON.stringify(settings)
  );
}

// Backup validation
export function validateBackup(data: unknown): MinoBackup | null {
  if (typeof data !== 'object' || data === null) return null;

  const candidate = data as Partial<MinoBackup>;

  if (
    candidate.version !== 1 ||
    !Array.isArray(candidate.transactions) ||
    !Array.isArray(candidate.categories) ||
    (candidate.subcategories !== undefined &&
      !Array.isArray(candidate.subcategories)) ||
    (candidate.budgetHistory !== undefined &&
      !Array.isArray(candidate.budgetHistory)) ||
    typeof candidate.settings !== 'object' ||
    candidate.settings === null
  ) {
    return null;
  }

  if (
    candidate.transactions.some(
      (item) => !hasValidTransactionOptionals(item)
    )
  ) {
    return null;
  }

  const validTransactions =
    candidate.transactions.map(sanitizeTransaction);

  const validCategories =
    candidate.categories.map(sanitizeCategory);

  const validSubcategories = candidate.subcategories
    ? candidate.subcategories.map(sanitizeSubcategory)
    : [...DEFAULT_SUBCATEGORIES];

  const validBudgetHistory = candidate.budgetHistory
    ? candidate.budgetHistory.map(sanitizeBudgetHistory)
    : [];

  if (
    validTransactions.some((item) => item === null) ||
    validCategories.some((item) => item === null) ||
    validSubcategories.some((item) => item === null) ||
    validBudgetHistory.some((item) => item === null)
  ) {
    return null;
  }

  const transactions = validTransactions as Transaction[];
  const categories = mergeDefaultCategories(
    validCategories as Category[]
  );
  const subcategories = mergeDefaultSubcategories(
    validSubcategories as Subcategory[]
  );
  const budgetHistory =
    validBudgetHistory as MonthlyBudgetRecord[];

  const categoryIds = new Set(
    categories.map((category) => category.id)
  );

  const categoryById = new Map(
    categories.map((category) => [category.id, category])
  );

  const subcategoryById = new Map(
    subcategories.map((subcategory) => [
      subcategory.id,
      subcategory,
    ])
  );

  const hasUniqueIds = (ids: string[]) =>
    new Set(ids).size === ids.length;

  if (
    categories.length === 0 ||
    !hasUniqueIds(transactions.map((item) => item.id)) ||
    !hasUniqueIds(categories.map((item) => item.id)) ||
    !hasUniqueIds(subcategories.map((item) => item.id)) ||
    !hasUniqueIds(budgetHistory.map((item) => item.month)) ||
    subcategories.some(
      (item) => !categoryIds.has(item.categoryId)
    ) ||
    transactions.some((transaction) => {
      const category = categoryById.get(
        transaction.categoryId
      );

      const subcategory = transaction.subcategoryId
        ? subcategoryById.get(transaction.subcategoryId)
        : undefined;

      return (
        !category ||
        category.type !== transaction.type ||
        (transaction.subcategoryId &&
          (!subcategory ||
            subcategory.categoryId !== transaction.categoryId))
      );
    })
  ) {
    return null;
  }

  const rawSettings =
    candidate.settings as Partial<MinoSettings>;

  if (
    !CURRENCIES.some(
      (currency) => currency.code === rawSettings.currency
    ) ||
    typeof rawSettings.darkMode !== 'boolean' ||
    (rawSettings.monthlyBudget !== null &&
      (typeof rawSettings.monthlyBudget !== 'number' ||
        !Number.isFinite(rawSettings.monthlyBudget) ||
        rawSettings.monthlyBudget <= 0))
  ) {
    return null;
  }

  const settings: MinoSettings = {
    currency: rawSettings.currency as MinoSettings['currency'],
    monthlyBudget: rawSettings.monthlyBudget as number | null,
    darkMode: rawSettings.darkMode,
  };

  return {
    version: 1,
    exportedAt:
      typeof candidate.exportedAt === 'string'
        ? candidate.exportedAt
        : new Date().toISOString(),
    transactions,
    categories,
    subcategories,
    budgetHistory,
    settings,
  };
}