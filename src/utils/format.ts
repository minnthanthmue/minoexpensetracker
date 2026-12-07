import { CURRENCIES, PAYMENT_METHODS } from '../data/defaults';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';

export function getCurrencyMeta(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function getPaymentMethodLabel(method?: PaymentMethod): string | undefined {
  if (!method) return undefined;
  return PAYMENT_METHODS.find((m) => m.id === method)?.label;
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

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function getCurrentLocalMonth(): string {
  return getTodayLocalDate().slice(0, 7);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatHeaderDate(now = new Date()): string {
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  const today = getTodayLocalDate();
  if (dateStr === today) return 'Today';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (dateStr === yesterday) return 'Yesterday';

  const d = parseLocalDate(dateStr);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatGroupDate(dateStr: string): string {
  const today = getTodayLocalDate();
  const d = parseLocalDate(dateStr);
  const base = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });

  if (dateStr === today) return `Today · ${base}`;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (dateStr === yesterday) return `Yesterday · ${base}`;

  const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
  return `${weekday} · ${base}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return 'All months';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
  subcategories: Subcategory[],
  currency: CurrencyCode
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const subMap = new Map(subcategories.map((s) => [s.id, s.name]));
  const escape = (val: string) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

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
      getPaymentMethodLabel(tx.paymentMethod) ?? '',
      String(tx.amount),
      currency,
      tx.notes ?? '',
    ]);

  return '\uFEFF' + [header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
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

function parsePaymentMethodFromCsv(raw: string | undefined): PaymentMethod | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return undefined;
  if (normalized === 'cash') return 'cash';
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
  existingSubcategories: Subcategory[]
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

    if (!isValidLocalDate(dateVal)) continue;
    if (typeRaw !== 'expense' && typeRaw !== 'income') continue;
    const amount = Number(amountRaw);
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
      idx.paymentMethod !== -1 ? parsePaymentMethodFromCsv(cells[idx.paymentMethod]) : undefined;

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
