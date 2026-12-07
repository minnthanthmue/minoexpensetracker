import { CURRENCIES, DEFAULT_CATEGORIES, DEFAULT_SETTINGS, DEFAULT_SUBCATEGORIES } from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  MinoBackup,
  MinoSettings,
  MonthlyBudgetRecord,
  PaymentMethod,
  Subcategory,
  Transaction,
  TransactionTemplate,
} from '../types/mino';
import { isValidLocalDate } from './format';

const KEYS = {
  transactions: 'mino_transactions_v1',
  categories: 'mino_categories_v1',
  subcategories: 'mino_subcategories_v1',
  settings: 'mino_settings_v1',
  transactionTemplates: 'mino_transaction_templates_v1',
  budgetHistory: 'mino_budget_history_v1',
} as const;

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>(['cash', 'card', 'bank', 'wallet']);
const VALID_CATEGORY_ICONS = new Set<CategoryIconName>([
  'utensils', 'train', 'shopping-bag', 'receipt', 'film', 'heart-pulse', 'graduation-cap',
  'tag', 'briefcase', 'laptop', 'gift', 'coffee', 'home', 'car', 'plane', 'music', 'book',
  'wrench', 'wallet', 'smartphone',
]);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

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

  const notes = typeof raw.notes === 'string' && raw.notes.trim() ? raw.notes.trim() : undefined;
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
    description: typeof raw.description === 'string' ? raw.description : '',
    ...(notes ? { notes } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    date: raw.date,
    createdAt: typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

function hasValidTransactionOptionals(item: unknown): boolean {
  if (typeof item !== 'object' || item === null) return false;
  const raw = item as Record<string, unknown>;
  return (
    (!('description' in raw) || typeof raw.description === 'string') &&
    (!('notes' in raw) || typeof raw.notes === 'string') &&
    (!('subcategoryId' in raw) || (typeof raw.subcategoryId === 'string' && Boolean(raw.subcategoryId.trim()))) &&
    (!('paymentMethod' in raw) || (typeof raw.paymentMethod === 'string' && VALID_PAYMENT_METHODS.has(raw.paymentMethod as PaymentMethod))) &&
    (!('createdAt' in raw) || (typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)))
  );
}

function hasValidTemplateOptionals(item: unknown): boolean {
  if (typeof item !== 'object' || item === null) return false;
  const raw = item as Record<string, unknown>;
  return (
    (!('description' in raw) || typeof raw.description === 'string') &&
    (!('notes' in raw) || typeof raw.notes === 'string') &&
    (!('subcategoryId' in raw) || (typeof raw.subcategoryId === 'string' && Boolean(raw.subcategoryId.trim()))) &&
    (!('paymentMethod' in raw) || (typeof raw.paymentMethod === 'string' && VALID_PAYMENT_METHODS.has(raw.paymentMethod as PaymentMethod))) &&
    (!('createdAt' in raw) || (typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)))
  );
}

function sanitizeCategory(item: unknown): Category | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<Category>;
  if (
    typeof raw.id !== 'string' || !raw.id.trim() ||
    typeof raw.name !== 'string' || !raw.name.trim() ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.icon !== 'string' || !VALID_CATEGORY_ICONS.has(raw.icon as CategoryIconName) ||
    (raw.isDefault !== undefined && typeof raw.isDefault !== 'boolean')
  ) {
    return null;
  }
  return {
    id: raw.id,
    name: raw.name.trim(),
    type: raw.type,
    icon: raw.icon as CategoryIconName,
    ...(typeof raw.isDefault === 'boolean' ? { isDefault: raw.isDefault } : {}),
  };
}

function sanitizeSubcategory(item: unknown): Subcategory | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<Subcategory>;
  if (
    typeof raw.id !== 'string' || !raw.id.trim() ||
    typeof raw.categoryId !== 'string' || !raw.categoryId.trim() ||
    typeof raw.name !== 'string' || !raw.name.trim() ||
    (raw.isDefault !== undefined && typeof raw.isDefault !== 'boolean')
  ) {
    return null;
  }
  return {
    id: raw.id,
    categoryId: raw.categoryId,
    name: raw.name.trim(),
    ...(typeof raw.isDefault === 'boolean' ? { isDefault: raw.isDefault } : {}),
  };
}

function sanitizeTemplate(item: unknown): TransactionTemplate | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<TransactionTemplate>;
  if (
    typeof raw.id !== 'string' || !raw.id.trim() ||
    typeof raw.name !== 'string' || !raw.name.trim() ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.amount !== 'number' || !Number.isFinite(raw.amount) || raw.amount <= 0 ||
    typeof raw.categoryId !== 'string' || !raw.categoryId.trim()
  ) {
    return null;
  }
  return {
    id: raw.id,
    name: raw.name.trim(),
    type: raw.type,
    amount: raw.amount,
    categoryId: raw.categoryId,
    ...(typeof raw.subcategoryId === 'string' && raw.subcategoryId.trim()
      ? { subcategoryId: raw.subcategoryId.trim() }
      : {}),
    description: typeof raw.description === 'string' ? raw.description : '',
    ...(typeof raw.notes === 'string' && raw.notes.trim() ? { notes: raw.notes.trim() } : {}),
    ...(typeof raw.paymentMethod === 'string' && VALID_PAYMENT_METHODS.has(raw.paymentMethod as PaymentMethod)
      ? { paymentMethod: raw.paymentMethod as PaymentMethod }
      : {}),
    createdAt: typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

function sanitizeBudgetHistory(item: unknown): MonthlyBudgetRecord | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<MonthlyBudgetRecord>;
  if (
    typeof raw.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.month) ||
    typeof raw.budget !== 'number' || !Number.isFinite(raw.budget) || raw.budget <= 0
  ) {
    return null;
  }
  return { month: raw.month, budget: raw.budget };
}

function mergeDefaultCategories(saved: Category[]): Category[] {
  const existingIds = new Set(saved.map((c) => c.id));
  const missingDefaults = DEFAULT_CATEGORIES.filter((def) => !existingIds.has(def.id));
  if (missingDefaults.length === 0) return saved;

  // Insert missing default expense categories before 'exp-other' to keep logical order
  const result = [...saved];
  for (const def of missingDefaults) {
    if (def.type === 'expense') {
      const otherIdx = result.findIndex((c) => c.id === 'exp-other');
      if (otherIdx !== -1) {
        result.splice(otherIdx, 0, def);
        continue;
      }
    }
    result.push(def);
  }
  return result;
}

function mergeDefaultSubcategories(saved: Subcategory[]): Subcategory[] {
  const existingIds = new Set(saved.map((s) => s.id));
  const missingDefaults = DEFAULT_SUBCATEGORIES.filter((def) => !existingIds.has(def.id));
  if (missingDefaults.length === 0) return saved;
  return [...saved, ...missingDefaults];
}

export function loadTransactions(): Transaction[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.transactions), []);
  if (!Array.isArray(parsed)) return [];
  const valid: Transaction[] = [];
  for (const item of parsed) {
    const tx = sanitizeTransaction(item);
    if (tx) valid.push(tx);
  }
  return valid;
}

export function loadTransactionTemplates(): TransactionTemplate[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.transactionTemplates), []);
  if (!Array.isArray(parsed)) return [];
  const result = new Map<string, TransactionTemplate>();
  for (const item of parsed) {
    const template = sanitizeTemplate(item);
    if (template) result.set(template.id, template);
  }
  return [...result.values()];
}

export function saveTransactionTemplates(templates: TransactionTemplate[]): void {
  localStorage.setItem(KEYS.transactionTemplates, JSON.stringify(templates));
}

export function loadBudgetHistory(): MonthlyBudgetRecord[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.budgetHistory), []);
  if (!Array.isArray(parsed)) return [];
  const result = new Map<string, MonthlyBudgetRecord>();
  for (const item of parsed) {
    const record = sanitizeBudgetHistory(item);
    if (record) result.set(record.month, record);
  }
  return [...result.values()].sort((a, b) => b.month.localeCompare(a.month));
}

export function saveBudgetHistory(history: MonthlyBudgetRecord[]): void {
  localStorage.setItem(KEYS.budgetHistory, JSON.stringify(history));
}

export function saveTransactions(transactions: Transaction[]): void {
  localStorage.setItem(KEYS.transactions, JSON.stringify(transactions));
}

export function loadCategories(): Category[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.categories), null);
  if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CATEGORIES;
  const valid = parsed.map(sanitizeCategory).filter((item): item is Category => item !== null);
  if (valid.length === 0) return DEFAULT_CATEGORIES;
  return mergeDefaultCategories(valid);
}

export function saveCategories(categories: Category[]): void {
  localStorage.setItem(KEYS.categories, JSON.stringify(categories));
}

export function loadSubcategories(): Subcategory[] {
  const raw = localStorage.getItem(KEYS.subcategories);
  if (raw === null) return DEFAULT_SUBCATEGORIES;
  const parsed = safeParse<unknown>(raw, null);
  if (!Array.isArray(parsed)) return DEFAULT_SUBCATEGORIES;
  const valid = parsed.map(sanitizeSubcategory).filter((item): item is Subcategory => item !== null);
  return mergeDefaultSubcategories(valid);
}

export function saveSubcategories(subcategories: Subcategory[]): void {
  localStorage.setItem(KEYS.subcategories, JSON.stringify(subcategories));
}

export function loadSettings(): MinoSettings {
  const parsedValue = safeParse<unknown>(localStorage.getItem(KEYS.settings), {});
  const parsed = typeof parsedValue === 'object' && parsedValue !== null
    ? parsedValue as Partial<MinoSettings>
    : {};
  return {
    currency: CURRENCIES.some((currency) => currency.code === parsed.currency)
      ? parsed.currency as MinoSettings['currency']
      : DEFAULT_SETTINGS.currency,
    monthlyBudget:
      typeof parsed.monthlyBudget === 'number' && Number.isFinite(parsed.monthlyBudget) && parsed.monthlyBudget > 0
        ? parsed.monthlyBudget
        : null,
    darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : DEFAULT_SETTINGS.darkMode,
  };
}

export function saveSettings(settings: MinoSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function validateBackup(data: unknown): MinoBackup | null {
  if (typeof data !== 'object' || data === null) return null;
  const candidate = data as Partial<MinoBackup>;
  if (
    candidate.version !== 1 ||
    !Array.isArray(candidate.transactions) ||
    !Array.isArray(candidate.categories) ||
    (candidate.subcategories !== undefined && !Array.isArray(candidate.subcategories)) ||
    (candidate.transactionTemplates !== undefined && !Array.isArray(candidate.transactionTemplates)) ||
    (candidate.budgetHistory !== undefined && !Array.isArray(candidate.budgetHistory)) ||
    typeof candidate.settings !== 'object' || candidate.settings === null
  ) {
    return null;
  }
  if (
    candidate.transactions.some((item) => !hasValidTransactionOptionals(item)) ||
    (candidate.transactionTemplates ?? []).some((item) => !hasValidTemplateOptionals(item))
  ) return null;

  const validTransactions = candidate.transactions.map(sanitizeTransaction);
  const validCategories = candidate.categories.map(sanitizeCategory);
  const validSubcategories = candidate.subcategories
    ? candidate.subcategories.map(sanitizeSubcategory)
    : [...DEFAULT_SUBCATEGORIES];
  const validTemplates = candidate.transactionTemplates
    ? candidate.transactionTemplates.map(sanitizeTemplate)
    : [];
  const validBudgetHistory = candidate.budgetHistory
    ? candidate.budgetHistory.map(sanitizeBudgetHistory)
    : [];

  if (
    validTransactions.some((item) => item === null) ||
    validCategories.some((item) => item === null) ||
    validSubcategories.some((item) => item === null) ||
    validTemplates.some((item) => item === null) ||
    validBudgetHistory.some((item) => item === null)
  ) return null;

  const transactions = validTransactions as Transaction[];
  const categories = mergeDefaultCategories(validCategories as Category[]);
  const subcategories = mergeDefaultSubcategories(validSubcategories as Subcategory[]);
  const transactionTemplates = validTemplates as TransactionTemplate[];
  const budgetHistory = validBudgetHistory as MonthlyBudgetRecord[];
  const categoryIds = new Set(categories.map((category) => category.id));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const subcategoryById = new Map(subcategories.map((subcategory) => [subcategory.id, subcategory]));
  const hasUniqueIds = (ids: string[]) => new Set(ids).size === ids.length;

  if (
    categories.length === 0 ||
    !hasUniqueIds(transactions.map((transaction) => transaction.id)) ||
    !hasUniqueIds(categories.map((category) => category.id)) ||
    !hasUniqueIds(subcategories.map((subcategory) => subcategory.id)) ||
    !hasUniqueIds(transactionTemplates.map((template) => template.id)) ||
    !hasUniqueIds(budgetHistory.map((record) => record.month)) ||
    subcategories.some((subcategory) => !categoryIds.has(subcategory.categoryId)) ||
    transactions.some((transaction) => {
      const category = categoryById.get(transaction.categoryId);
      const subcategory = transaction.subcategoryId
        ? subcategoryById.get(transaction.subcategoryId)
        : undefined;
      return !category || category.type !== transaction.type ||
        (transaction.subcategoryId && (!subcategory || subcategory.categoryId !== transaction.categoryId));
    }) ||
    transactionTemplates.some((template) => {
      const category = categoryById.get(template.categoryId);
      const subcategory = template.subcategoryId ? subcategoryById.get(template.subcategoryId) : undefined;
      return !category || category.type !== template.type ||
        (template.subcategoryId && (!subcategory || subcategory.categoryId !== template.categoryId));
    })
  ) return null;

  const rawSettings = candidate.settings as Partial<MinoSettings>;
  if (
    !CURRENCIES.some((currency) => currency.code === rawSettings.currency) ||
    typeof rawSettings.darkMode !== 'boolean' ||
    (rawSettings.monthlyBudget !== null &&
      (typeof rawSettings.monthlyBudget !== 'number' || !Number.isFinite(rawSettings.monthlyBudget) || rawSettings.monthlyBudget <= 0))
  ) return null;

  const settings: MinoSettings = {
    currency: rawSettings.currency as MinoSettings['currency'],
    monthlyBudget: rawSettings.monthlyBudget as number | null,
    darkMode: rawSettings.darkMode,
  };

  return {
    version: 1,
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    transactions,
    categories,
    subcategories,
    transactionTemplates,
    budgetHistory,
    settings,
  };
}
