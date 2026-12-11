import { CURRENCIES, DEFAULT_PAYMENT_METHODS } from '../data/defaults';
import type {
  Category,
  CurrencyCode,
  DateFormatPreference,
  PaymentMethodItem,
  SavingsGoal,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';

export function getCurrencyMeta(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function roundCurrencyAmount(amount: number, currencyCode: CurrencyCode): number {
  const meta = getCurrencyMeta(currencyCode);
  return meta.decimals === 0 ? Math.round(amount) : Math.round(amount * 100) / 100;
}

const LEGACY_PAYMENT_LABELS: Record<string, string> = {
  wallet: 'Digital Wallet',
};

export function getPaymentMethodLabel(
  method?: string,
  paymentMethods: PaymentMethodItem[] = DEFAULT_PAYMENT_METHODS
): string | undefined {
  if (!method) return undefined;
  return (
    paymentMethods.find((m) => m.id === method)?.label ??
    DEFAULT_PAYMENT_METHODS.find((m) => m.id === method)?.label ??
    LEGACY_PAYMENT_LABELS[method]
  );
}

export function formatMoney(amount: number, currencyCode: CurrencyCode): string {
  const meta = getCurrencyMeta(currencyCode);
  const abs = Math.abs(amount);
  const hasFraction = meta.decimals > 0 && Math.round(abs * 100) % 100 !== 0;

  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: meta.decimals,
  }).format(abs);

  return `${amount < 0 ? '−' : ''}${meta.symbol}${formattedNumber}`;
}

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalMonth(): string {
  return getTodayLocalDate().slice(0, 7);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatLocalDateObj(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getEffectiveDateFormat(
  preference: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY'
): 'jp' | 'us' | 'iso' {
  if (preference === 'jp' || preference === 'us' || preference === 'iso') {
    return preference;
  }
  return currency === 'JPY' ? 'jp' : 'us';
}

export function getGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatHeaderDate(
  now = new Date(),
  preference: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY'
): string {
  const fmt = getEffectiveDateFormat(preference, currency);
  if (fmt === 'iso') {
    const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
    return `${formatLocalDateObj(now)} · ${weekday}`;
  }
  if (fmt === 'jp') {
    const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 (${weekday})`;
  }
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(
  dateStr: string,
  preference: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY'
): string {
  const today = getTodayLocalDate();
  if (dateStr === today) return 'Today';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = formatLocalDateObj(yesterdayDate);
  if (dateStr === yesterday) return 'Yesterday';

  const fmt = getEffectiveDateFormat(preference, currency);
  if (fmt === 'iso') return dateStr;

  const d = parseLocalDate(dateStr);
  const sameYear = d.getFullYear() === new Date().getFullYear();

  if (fmt === 'jp') {
    return sameYear
      ? `${d.getMonth() + 1}月${d.getDate()}日`
      : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  }

  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatGroupDate(
  dateStr: string,
  preference: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY'
): string {
  const today = getTodayLocalDate();
  const d = parseLocalDate(dateStr);
  const fmt = getEffectiveDateFormat(preference, currency);

  let base: string;
  if (fmt === 'iso') {
    base = dateStr;
  } else if (fmt === 'jp') {
    const sameYear = d.getFullYear() === new Date().getFullYear();
    base = sameYear
      ? `${d.getMonth() + 1}月${d.getDate()}日`
      : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  } else {
    base = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    });
  }

  if (dateStr === today) return `Today · ${base}`;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = formatLocalDateObj(yesterdayDate);
  if (dateStr === yesterday) return `Yesterday · ${base}`;

  const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
  return `${weekday} · ${base}`;
}

export function formatMonthLabel(
  monthKey: string,
  preference: DateFormatPreference = 'auto',
  currency: CurrencyCode = 'JPY'
): string {
  if (monthKey === 'all') return 'All months';
  const [y, m] = monthKey.split('-').map(Number);
  const fmt = getEffectiveDateFormat(preference, currency);
  if (fmt === 'jp') {
    return `${y}年${m}月`;
  }
  if (fmt === 'iso') {
    return monthKey;
  }
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m || 1, 0).getDate();
}

function escapeCsvCell(val: string): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
  subcategories: Subcategory[],
  currency: CurrencyCode,
  paymentMethods: PaymentMethodItem[] = DEFAULT_PAYMENT_METHODS
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const subMap = new Map(subcategories.map((s) => [s.id, s.name]));

  const header = [
    'Date',
    'Type',
    'Category',
    'Subcategory',
    'Description',
    'Payment Method',
    'Amount',
    'Currency',
    'Notes',
  ];
  const rows = [...transactions]
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)))
    .map((tx) => [
      tx.date,
      tx.type,
      catMap.get(tx.categoryId) ?? 'Other',
      tx.subcategoryId ? subMap.get(tx.subcategoryId) ?? '' : '',
      tx.description,
      getPaymentMethodLabel(tx.paymentMethod, paymentMethods) ?? '',
      String(tx.amount),
      currency,
      tx.notes ?? '',
    ]);

  return '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function buildFinancialSummaryCsv(params: {
  transactions: Transaction[];
  categories: Category[];
  savingsGoals: SavingsGoal[];
  currency: CurrencyCode;
  monthKey?: string;
  monthlyBudgetLimit: number | null;
}): string {
  const {
    transactions,
    categories,
    savingsGoals,
    currency,
    monthKey = getCurrentLocalMonth(),
    monthlyBudgetLimit,
  } = params;

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const monthTxs = transactions.filter((t) => t.date.startsWith(monthKey));

  let monthIncome = 0;
  let monthExpense = 0;
  const byCategory = new Map<string, number>();

  for (const tx of monthTxs) {
    if (tx.type === 'income') {
      monthIncome += tx.amount;
    } else {
      monthExpense += tx.amount;
      byCategory.set(tx.categoryId, (byCategory.get(tx.categoryId) ?? 0) + tx.amount);
    }
  }

  let allIncome = 0;
  let allExpense = 0;
  for (const tx of transactions) {
    if (tx.type === 'income') allIncome += tx.amount;
    else allExpense += tx.amount;
  }

  const totalGoalSaved = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);

  const lines: string[][] = [
    ['Mino Financial Summary', monthKey, currency],
    [],
    ['Overview Metric', 'Value', 'Formatted'],
    ['All-time Net Balance', String(allIncome - allExpense), formatMoney(allIncome - allExpense, currency)],
    ['Selected Month Income', String(monthIncome), formatMoney(monthIncome, currency)],
    ['Selected Month Expenses', String(monthExpense), formatMoney(monthExpense, currency)],
    ['Selected Month Net Savings', String(monthIncome - monthExpense), formatMoney(monthIncome - monthExpense, currency)],
    [
      'Monthly Budget Limit',
      monthlyBudgetLimit !== null ? String(monthlyBudgetLimit) : '',
      monthlyBudgetLimit !== null ? formatMoney(monthlyBudgetLimit, currency) : 'Not set',
    ],
    [
      'Total Saved Across Goals',
      String(totalGoalSaved),
      formatMoney(totalGoalSaved, currency),
    ],
    [],
    ['Expense Category', 'Spent', 'Share (%)'],
  ];

  const sortedCats = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
  for (const [catId, amount] of sortedCats) {
    const name = catMap.get(catId)?.name ?? 'Other';
    const share = monthExpense > 0 ? ((amount / monthExpense) * 100).toFixed(1) : '0';
    lines.push([name, String(amount), `${share}%`]);
  }

  if (savingsGoals.length > 0) {
    lines.push([], ['Savings Goal', 'Current', 'Target', 'Progress (%)']);
    for (const g of savingsGoals) {
      const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
      lines.push([g.name, String(g.currentAmount), String(g.targetAmount), `${pct}%`]);
    }
  }

  return '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

function parseCsvRows(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function parsePaymentMethodFromCsv(
  raw: string | undefined,
  paymentMethods: PaymentMethodItem[]
): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return undefined;
  const matched = paymentMethods.find(
    (m) => m.label.toLowerCase() === normalized || m.id.toLowerCase() === normalized
  );
  if (matched) return matched.id;
  if (normalized === 'card') return 'card';
  if (normalized === 'bank' || normalized === 'bank transfer') return 'bank';
  if (normalized === 'wallet' || normalized === 'digital wallet') return 'wallet';
  return undefined;
}

function makeCsvId(prefix: string, index: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CsvImportResult {
  transactions: Transaction[];
  newCategories: Category[];
  newSubcategories: Subcategory[];
}

export function parseTransactionsCsv(
  rawCsv: string,
  existingCategories: Category[],
  existingSubcategories: Subcategory[],
  paymentMethods: PaymentMethodItem[] = DEFAULT_PAYMENT_METHODS
): CsvImportResult | null {
  const rows = parseCsvRows(rawCsv);
  if (rows.length < 2) return null;

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idx = {
    date: headers.indexOf('date'),
    type: headers.indexOf('type'),
    category: headers.indexOf('category'),
    subcategory: headers.indexOf('subcategory'),
    description: headers.indexOf('description'),
    paymentMethod: headers.indexOf('payment method'),
    amount: headers.indexOf('amount'),
    notes: headers.indexOf('notes'),
  };

  if (idx.date === -1 || idx.type === -1 || idx.amount === -1) {
    return null;
  }

  const allCategories = [...existingCategories];
  const allSubcategories = [...existingSubcategories];
  const newCategories: Category[] = [];
  const newSubcategories: Subcategory[] = [];
  const imported: Transaction[] = [];

  const now = Date.now();

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const dateVal = (cells[idx.date] ?? '').trim();
    const typeRaw = (cells[idx.type] ?? '').trim().toLowerCase();
    const amountRaw = (cells[idx.amount] ?? '').trim().replace(/,/g, '');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) continue;
    if (typeRaw !== 'expense' && typeRaw !== 'income') continue;
    const amount = Number.parseFloat(amountRaw);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const txType: TransactionType = typeRaw;
    const catName = idx.category !== -1 ? (cells[idx.category] ?? '').trim() : '';

    let category = allCategories.find(
      (c) => c.type === txType && c.name.toLowerCase() === catName.toLowerCase()
    );
    if (!category) {
      if (catName) {
        category = {
          id: makeCsvId('cat', r),
          name: catName.slice(0, 24),
          type: txType,
          icon: 'tag',
          isDefault: false,
        };
        allCategories.push(category);
        newCategories.push(category);
      } else {
        category =
          allCategories.find((c) => c.id === (txType === 'income' ? 'inc-other' : 'exp-other')) ??
          allCategories.find((c) => c.type === txType);
      }
    }
    if (!category) continue;

    let subcategoryId: string | undefined;
    const subName = idx.subcategory !== -1 ? (cells[idx.subcategory] ?? '').trim() : '';
    if (subName) {
      let sub = allSubcategories.find(
        (s) => s.categoryId === category.id && s.name.toLowerCase() === subName.toLowerCase()
      );
      if (!sub) {
        sub = {
          id: makeCsvId('sub', r),
          categoryId: category.id,
          name: subName.slice(0, 32),
          isDefault: false,
        };
        allSubcategories.push(sub);
        newSubcategories.push(sub);
      }
      subcategoryId = sub.id;
    }

    const description = idx.description !== -1 ? (cells[idx.description] ?? '').trim() : '';
    const notesRaw = idx.notes !== -1 ? (cells[idx.notes] ?? '').trim() : '';
    const paymentMethod =
      idx.paymentMethod !== -1
        ? parsePaymentMethodFromCsv(cells[idx.paymentMethod], paymentMethods)
        : undefined;

    imported.push({
      id: makeCsvId('tx', r),
      type: txType,
      amount,
      categoryId: category.id,
      ...(subcategoryId ? { subcategoryId } : {}),
      description,
      ...(notesRaw ? { notes: notesRaw } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
      date: dateVal,
      createdAt: now - r,
    });
  }

  return imported.length > 0 ? { transactions: imported, newCategories, newSubcategories } : null;
}
