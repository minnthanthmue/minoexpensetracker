import {
  DEFAULT_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  DEFAULT_SUBCATEGORIES,
} from '../data/defaults';
import type {
  Category,
  DebtItem,
  MinoBackup,
  MinoSettings,
  MonthlyBudget,
  PaymentMethodItem,
  ProfileAccent,
  RecurringFrequency,
  RecurringTransaction,
  SavingsContribution,
  SavingsGoal,
  Subcategory,
  Transaction,
  TransactionTemplate,
  UserProfile,
} from '../types/mino';

const KEYS = {
  transactions: 'mino_transactions_v1',
  categories: 'mino_categories_v1',
  subcategories: 'mino_subcategories_v1',
  paymentMethods: 'mino_payment_methods_v1',
  budgets: 'mino_budgets_v1',
  recurring: 'mino_recurring_v1',
  savingsGoals: 'mino_savings_goals_v1',
  templates: 'mino_templates_v1',
  debts: 'mino_debts_v1',
  settings: 'mino_settings_v1',
} as const;

const VALID_ACCENTS = new Set<ProfileAccent>(['lavender', 'pink', 'blue']);
const VALID_FREQUENCIES = new Set<RecurringFrequency>(['daily', 'weekly', 'monthly', 'yearly']);
const VALID_DATE_FORMATS = new Set(['auto', 'jp', 'us', 'iso']);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeProfile(raw: unknown): UserProfile {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_PROFILE };
  const candidate = raw as Partial<UserProfile>;
  const avatarUrl =
    typeof candidate.avatarUrl === 'string' && candidate.avatarUrl.startsWith('data:image/')
      ? candidate.avatarUrl
      : undefined;
  return {
    name: typeof candidate.name === 'string' ? candidate.name.slice(0, 40) : '',
    email: typeof candidate.email === 'string' ? candidate.email.slice(0, 64) : '',
    bio: typeof candidate.bio === 'string' ? candidate.bio.slice(0, 80) : '',
    ...(avatarUrl ? { avatarUrl } : {}),
    accent:
      typeof candidate.accent === 'string' && VALID_ACCENTS.has(candidate.accent as ProfileAccent)
        ? (candidate.accent as ProfileAccent)
        : 'lavender',
  };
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
    typeof raw.date !== 'string'
  ) {
    return null;
  }

  const notes = typeof raw.notes === 'string' && raw.notes.trim() ? raw.notes.trim() : undefined;
  const subcategoryId =
    typeof raw.subcategoryId === 'string' && raw.subcategoryId.trim()
      ? raw.subcategoryId.trim()
      : undefined;
  const paymentMethod =
    typeof raw.paymentMethod === 'string' && raw.paymentMethod.trim()
      ? raw.paymentMethod.trim()
      : undefined;
  const receiptImage =
    typeof raw.receiptImage === 'string' && raw.receiptImage.startsWith('data:image/')
      ? raw.receiptImage
      : undefined;
  const recurringId =
    typeof raw.recurringId === 'string' && raw.recurringId.trim()
      ? raw.recurringId.trim()
      : undefined;
  const recurringDate =
    typeof raw.recurringDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.recurringDate)
      ? raw.recurringDate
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
    ...(receiptImage ? { receiptImage } : {}),
    ...(recurringId ? { recurringId } : {}),
    ...(recurringDate ? { recurringDate } : {}),
    date: raw.date,
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function mergeDefaultCategories(saved: Category[]): Category[] {
  const existingIds = new Set(saved.map((c) => c.id));
  const missingDefaults = DEFAULT_CATEGORIES.filter((def) => !existingIds.has(def.id));
  if (missingDefaults.length === 0) return saved;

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

function mergeDefaultPaymentMethods(saved: PaymentMethodItem[]): PaymentMethodItem[] {
  const existingIds = new Set(saved.map((p) => p.id));
  const missingDefaults = DEFAULT_PAYMENT_METHODS.filter((def) => !existingIds.has(def.id));
  if (missingDefaults.length === 0) return saved;
  return [...saved, ...missingDefaults];
}

function sanitizePaymentMethod(item: unknown): PaymentMethodItem | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<PaymentMethodItem>;
  if (typeof raw.id !== 'string' || typeof raw.label !== 'string' || !raw.label.trim()) {
    return null;
  }
  return {
    id: raw.id,
    label: raw.label.trim().slice(0, 28),
    isDefault: Boolean(raw.isDefault),
  };
}

function sanitizeMonthlyBudget(item: unknown): MonthlyBudget | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<MonthlyBudget>;
  if (typeof raw.month !== 'string' || !/^\d{4}-\d{2}$/.test(raw.month)) return null;
  const overallLimit =
    typeof raw.overallLimit === 'number' && Number.isFinite(raw.overallLimit) && raw.overallLimit > 0
      ? raw.overallLimit
      : null;

  const categoryLimits: Record<string, number> = {};
  if (raw.categoryLimits && typeof raw.categoryLimits === 'object') {
    for (const [catId, val] of Object.entries(raw.categoryLimits)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        categoryLimits[catId] = val;
      }
    }
  }

  return {
    month: raw.month,
    overallLimit,
    categoryLimits,
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : Date.now(),
  };
}

function sanitizeRecurring(item: unknown): RecurringTransaction | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<RecurringTransaction>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.amount !== 'number' ||
    !Number.isFinite(raw.amount) ||
    raw.amount <= 0 ||
    typeof raw.categoryId !== 'string' ||
    typeof raw.frequency !== 'string' ||
    !VALID_FREQUENCIES.has(raw.frequency as RecurringFrequency) ||
    typeof raw.startDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name.trim().slice(0, 60),
    type: raw.type,
    amount: raw.amount,
    categoryId: raw.categoryId,
    ...(typeof raw.subcategoryId === 'string' && raw.subcategoryId ? { subcategoryId: raw.subcategoryId } : {}),
    ...(typeof raw.paymentMethod === 'string' && raw.paymentMethod ? { paymentMethod: raw.paymentMethod } : {}),
    ...(typeof raw.notes === 'string' && raw.notes.trim() ? { notes: raw.notes.trim().slice(0, 240) } : {}),
    frequency: raw.frequency as RecurringFrequency,
    startDate: raw.startDate,
    ...(typeof raw.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate)
      ? { endDate: raw.endDate }
      : {}),
    enabled: raw.enabled !== false,
    nextDueDate:
      typeof raw.nextDueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.nextDueDate)
        ? raw.nextDueDate
        : raw.startDate,
    ...(typeof raw.lastGeneratedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastGeneratedDate)
      ? { lastGeneratedDate: raw.lastGeneratedDate }
      : {}),
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function sanitizeSavingsGoal(item: unknown): SavingsGoal | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<SavingsGoal>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    typeof raw.targetAmount !== 'number' ||
    !Number.isFinite(raw.targetAmount) ||
    raw.targetAmount <= 0
  ) {
    return null;
  }

  const contributions: SavingsContribution[] = [];
  if (Array.isArray(raw.contributions)) {
    for (const c of raw.contributions) {
      if (
        typeof c === 'object' &&
        c !== null &&
        typeof c.id === 'string' &&
        typeof c.amount === 'number' &&
        Number.isFinite(c.amount) &&
        c.amount > 0 &&
        (c.type === 'deposit' || c.type === 'withdraw') &&
        typeof c.date === 'string'
      ) {
        contributions.push({
          id: c.id,
          amount: c.amount,
          type: c.type,
          date: c.date,
          ...(typeof c.note === 'string' && c.note.trim() ? { note: c.note.trim() } : {}),
          ...(typeof c.linkedTransactionId === 'string' ? { linkedTransactionId: c.linkedTransactionId } : {}),
          createdAt:
            typeof c.createdAt === 'number' && Number.isFinite(c.createdAt)
              ? c.createdAt
              : Date.now(),
        });
      }
    }
  }

  const currentAmount =
    typeof raw.currentAmount === 'number' && Number.isFinite(raw.currentAmount)
      ? Math.max(0, raw.currentAmount)
      : 0;

  return {
    id: raw.id,
    name: raw.name.trim().slice(0, 48),
    targetAmount: raw.targetAmount,
    currentAmount,
    ...(typeof raw.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate)
      ? { targetDate: raw.targetDate }
      : {}),
    contributions,
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function sanitizeTemplate(item: unknown): TransactionTemplate | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<TransactionTemplate>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    (raw.type !== 'expense' && raw.type !== 'income') ||
    typeof raw.categoryId !== 'string'
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name.trim().slice(0, 36),
    type: raw.type,
    ...(typeof raw.amount === 'number' && Number.isFinite(raw.amount) && raw.amount > 0
      ? { amount: raw.amount }
      : {}),
    categoryId: raw.categoryId,
    ...(typeof raw.subcategoryId === 'string' && raw.subcategoryId ? { subcategoryId: raw.subcategoryId } : {}),
    ...(typeof raw.paymentMethod === 'string' && raw.paymentMethod ? { paymentMethod: raw.paymentMethod } : {}),
    ...(typeof raw.description === 'string' && raw.description.trim() ? { description: raw.description.trim() } : {}),
    ...(typeof raw.notes === 'string' && raw.notes.trim() ? { notes: raw.notes.trim() } : {}),
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function sanitizeDebt(item: unknown): DebtItem | null {
  if (typeof item !== 'object' || item === null) return null;
  const raw = item as Partial<DebtItem>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.person !== 'string' ||
    !raw.person.trim() ||
    (raw.type !== 'owed_to_me' && raw.type !== 'i_owe') ||
    typeof raw.amount !== 'number' ||
    !Number.isFinite(raw.amount) ||
    raw.amount <= 0
  ) {
    return null;
  }
  return {
    id: raw.id,
    person: raw.person.trim().slice(0, 40),
    type: raw.type,
    amount: raw.amount,
    ...(typeof raw.note === 'string' && raw.note.trim() ? { note: raw.note.trim().slice(0, 120) } : {}),
    ...(typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate)
      ? { dueDate: raw.dueDate }
      : {}),
    settled: Boolean(raw.settled),
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function loadTransactions(): Transaction[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.transactions), []);
  if (!Array.isArray(parsed)) return [];
  const valid: Transaction[] = [];
  for (const item of parsed) {
    const tx = sanitizeTransaction(item);
    if (tx) valid.push(tx);
  }
  return dedupeById(valid);
}

export function saveTransactions(transactions: Transaction[]): void {
  localStorage.setItem(KEYS.transactions, JSON.stringify(transactions));
}

export function loadCategories(): Category[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.categories), null);
  if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CATEGORIES;
  const valid = parsed.filter(
    (item): item is Category =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      (item.type === 'expense' || item.type === 'income') &&
      typeof item.icon === 'string'
  );
  if (valid.length === 0) return DEFAULT_CATEGORIES;
  return mergeDefaultCategories(dedupeById(valid));
}

export function saveCategories(categories: Category[]): void {
  localStorage.setItem(KEYS.categories, JSON.stringify(categories));
}

export function loadSubcategories(): Subcategory[] {
  const raw = localStorage.getItem(KEYS.subcategories);
  if (raw === null) return DEFAULT_SUBCATEGORIES;
  const parsed = safeParse<unknown>(raw, null);
  if (!Array.isArray(parsed)) return DEFAULT_SUBCATEGORIES;
  const valid = parsed.filter(
    (item): item is Subcategory =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.categoryId === 'string' &&
      typeof item.name === 'string' &&
      item.name.trim().length > 0
  );
  return mergeDefaultSubcategories(dedupeById(valid));
}

export function saveSubcategories(subcategories: Subcategory[]): void {
  localStorage.setItem(KEYS.subcategories, JSON.stringify(subcategories));
}

export function loadPaymentMethods(): PaymentMethodItem[] {
  const raw = localStorage.getItem(KEYS.paymentMethods);
  if (raw === null) return DEFAULT_PAYMENT_METHODS;
  const parsed = safeParse<unknown>(raw, null);
  if (!Array.isArray(parsed)) return DEFAULT_PAYMENT_METHODS;
  const valid: PaymentMethodItem[] = [];
  for (const item of parsed) {
    const pm = sanitizePaymentMethod(item);
    if (pm && !(pm.id === 'wallet' && pm.isDefault)) valid.push(pm);
  }
  if (valid.length === 0) return DEFAULT_PAYMENT_METHODS;
  return mergeDefaultPaymentMethods(dedupeById(valid));
}

export function savePaymentMethods(methods: PaymentMethodItem[]): void {
  localStorage.setItem(KEYS.paymentMethods, JSON.stringify(methods));
}

export function loadBudgets(): MonthlyBudget[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.budgets), []);
  if (!Array.isArray(parsed)) return [];
  const byMonth = new Map<string, MonthlyBudget>();
  for (const item of parsed) {
    const b = sanitizeMonthlyBudget(item);
    if (b) byMonth.set(b.month, b);
  }
  return Array.from(byMonth.values());
}

export function saveBudgets(budgets: MonthlyBudget[]): void {
  localStorage.setItem(KEYS.budgets, JSON.stringify(budgets));
}

export function loadRecurring(): RecurringTransaction[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.recurring), []);
  if (!Array.isArray(parsed)) return [];
  const valid: RecurringTransaction[] = [];
  for (const item of parsed) {
    const r = sanitizeRecurring(item);
    if (r) valid.push(r);
  }
  return dedupeById(valid);
}

export function saveRecurring(rules: RecurringTransaction[]): void {
  localStorage.setItem(KEYS.recurring, JSON.stringify(rules));
}

export function loadSavingsGoals(): SavingsGoal[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.savingsGoals), []);
  if (!Array.isArray(parsed)) return [];
  const valid: SavingsGoal[] = [];
  for (const item of parsed) {
    const g = sanitizeSavingsGoal(item);
    if (g) valid.push(g);
  }
  return dedupeById(valid);
}

export function saveSavingsGoals(goals: SavingsGoal[]): void {
  localStorage.setItem(KEYS.savingsGoals, JSON.stringify(goals));
}

export function loadTemplates(): TransactionTemplate[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.templates), []);
  if (!Array.isArray(parsed)) return [];
  const valid: TransactionTemplate[] = [];
  for (const item of parsed) {
    const t = sanitizeTemplate(item);
    if (t) valid.push(t);
  }
  return dedupeById(valid);
}

export function saveTemplates(templates: TransactionTemplate[]): void {
  localStorage.setItem(KEYS.templates, JSON.stringify(templates));
}

export function loadDebts(): DebtItem[] {
  const parsed = safeParse<unknown>(localStorage.getItem(KEYS.debts), []);
  if (!Array.isArray(parsed)) return [];
  const valid: DebtItem[] = [];
  for (const item of parsed) {
    const d = sanitizeDebt(item);
    if (d) valid.push(d);
  }
  return dedupeById(valid);
}

export function saveDebts(debts: DebtItem[]): void {
  localStorage.setItem(KEYS.debts, JSON.stringify(debts));
}

export function loadSettings(): MinoSettings {
  const parsed = safeParse<Partial<MinoSettings>>(localStorage.getItem(KEYS.settings), {});
  return {
    currency: parsed.currency ?? DEFAULT_SETTINGS.currency,
    monthlyBudget:
      typeof parsed.monthlyBudget === 'number' && parsed.monthlyBudget > 0
        ? parsed.monthlyBudget
        : null,
    darkMode: Boolean(parsed.darkMode),
    dateFormat:
      typeof parsed.dateFormat === 'string' && VALID_DATE_FORMATS.has(parsed.dateFormat)
        ? parsed.dateFormat
        : 'auto',
    profile: sanitizeProfile(parsed.profile),
  };
}

export function saveSettings(settings: MinoSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function validateBackup(data: unknown): MinoBackup | null {
  if (typeof data !== 'object' || data === null) return null;
  const candidate = data as Partial<MinoBackup>;
  if (!Array.isArray(candidate.transactions) || !Array.isArray(candidate.categories)) {
    return null;
  }

  const validTransactions: Transaction[] = [];
  for (const item of candidate.transactions) {
    const tx = sanitizeTransaction(item);
    if (tx) validTransactions.push(tx);
  }

  const validCategories = candidate.categories.filter(
    (item): item is Category =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      (item.type === 'expense' || item.type === 'income') &&
      typeof item.icon === 'string'
  );

  const validSubcategories = Array.isArray(candidate.subcategories)
    ? mergeDefaultSubcategories(
        dedupeById(
          candidate.subcategories.filter(
            (item): item is Subcategory =>
              typeof item === 'object' &&
              item !== null &&
              typeof item.id === 'string' &&
              typeof item.categoryId === 'string' &&
              typeof item.name === 'string' &&
              item.name.trim().length > 0
          )
        )
      )
    : DEFAULT_SUBCATEGORIES;

  const validPaymentMethods = Array.isArray(candidate.paymentMethods)
    ? mergeDefaultPaymentMethods(
        dedupeById(
          candidate.paymentMethods
            .map(sanitizePaymentMethod)
            .filter((x): x is PaymentMethodItem => x !== null)
        )
      )
    : DEFAULT_PAYMENT_METHODS;

  const validBudgets: MonthlyBudget[] = [];
  if (Array.isArray(candidate.budgets)) {
    const seenMonths = new Set<string>();
    for (const item of candidate.budgets) {
      const b = sanitizeMonthlyBudget(item);
      if (b && !seenMonths.has(b.month)) {
        seenMonths.add(b.month);
        validBudgets.push(b);
      }
    }
  }

  const validRecurring = Array.isArray(candidate.recurringTransactions)
    ? dedupeById(
        candidate.recurringTransactions
          .map(sanitizeRecurring)
          .filter((x): x is RecurringTransaction => x !== null)
      )
    : [];

  const validGoals = Array.isArray(candidate.savingsGoals)
    ? dedupeById(
        candidate.savingsGoals
          .map(sanitizeSavingsGoal)
          .filter((x): x is SavingsGoal => x !== null)
      )
    : [];

  const validTemplates = Array.isArray(candidate.templates)
    ? dedupeById(
        candidate.templates
          .map(sanitizeTemplate)
          .filter((x): x is TransactionTemplate => x !== null)
      )
    : [];

  const validDebts = Array.isArray(candidate.debts)
    ? dedupeById(
        candidate.debts
          .map(sanitizeDebt)
          .filter((x): x is DebtItem => x !== null)
      )
    : [];

  const rawSettings = (candidate.settings ?? {}) as Partial<MinoSettings>;
  const settings: MinoSettings = {
    currency: rawSettings.currency ?? DEFAULT_SETTINGS.currency,
    monthlyBudget:
      typeof rawSettings.monthlyBudget === 'number' && rawSettings.monthlyBudget > 0
        ? rawSettings.monthlyBudget
        : null,
    darkMode: Boolean(rawSettings.darkMode),
    dateFormat:
      typeof rawSettings.dateFormat === 'string' && VALID_DATE_FORMATS.has(rawSettings.dateFormat)
        ? rawSettings.dateFormat
        : 'auto',
    profile: sanitizeProfile(rawSettings.profile),
  };

  return {
    version: 1,
    exportedAt:
      typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    transactions: dedupeById(validTransactions),
    categories:
      validCategories.length > 0 ? mergeDefaultCategories(dedupeById(validCategories)) : DEFAULT_CATEGORIES,
    subcategories: validSubcategories,
    paymentMethods: validPaymentMethods,
    budgets: validBudgets,
    recurringTransactions: validRecurring,
    savingsGoals: validGoals,
    templates: validTemplates,
    debts: validDebts,
    settings,
  };
}
