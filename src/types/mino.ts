export type TransactionType = 'expense' | 'income';

export type PaymentMethod = string;

export interface PaymentMethodItem {
  id: string;
  label: string;
  isDefault?: boolean;
}

export type CategoryIconName =
  | 'utensils'
  | 'train'
  | 'shopping-bag'
  | 'receipt'
  | 'film'
  | 'heart-pulse'
  | 'graduation-cap'
  | 'tag'
  | 'briefcase'
  | 'laptop'
  | 'gift'
  | 'coffee'
  | 'home'
  | 'car'
  | 'plane'
  | 'music'
  | 'book'
  | 'wrench'
  | 'wallet'
  | 'smartphone';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconName;
  isDefault?: boolean;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategoryId?: string;
  description: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
  date: string; // Local YYYY-MM-DD
  receiptImage?: string;
  recurringId?: string;
  recurringDate?: string;
  createdAt: number;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringTransaction {
  id: string;
  name: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategoryId?: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
  frequency: RecurringFrequency;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  enabled: boolean;
  nextDueDate: string; // YYYY-MM-DD
  lastGeneratedDate?: string; // YYYY-MM-DD
  createdAt: number;
}

export interface MonthlyBudget {
  month: string; // YYYY-MM
  overallLimit: number | null;
  categoryLimits: Record<string, number>;
  updatedAt: number;
}

export interface SavingsContribution {
  id: string;
  amount: number;
  type: 'deposit' | 'withdraw';
  date: string; // YYYY-MM-DD
  note?: string;
  linkedTransactionId?: string;
  createdAt: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string; // YYYY-MM-DD
  contributions: SavingsContribution[];
  createdAt: number;
}

export interface TransactionTemplate {
  id: string;
  name: string;
  type: TransactionType;
  amount?: number;
  categoryId: string;
  subcategoryId?: string;
  paymentMethod?: PaymentMethod;
  description?: string;
  notes?: string;
  createdAt: number;
}

export interface DebtItem {
  id: string;
  person: string;
  type: 'owed_to_me' | 'i_owe';
  amount: number;
  note?: string;
  dueDate?: string;
  settled: boolean;
  createdAt: number;
}

export type CurrencyCode = 'JPY' | 'USD' | 'EUR' | 'GBP' | 'MMK' | 'SGD' | 'AUD' | 'CAD';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
  decimals: number;
}

export type DateFormatPreference = 'auto' | 'jp' | 'us' | 'iso';

export type ProfileAccent = 'lavender' | 'pink' | 'blue';

export interface UserProfile {
  name: string;
  email: string;
  bio: string;
  avatarUrl?: string;
  accent: ProfileAccent;
}

export interface MinoSettings {
  currency: CurrencyCode;
  monthlyBudget: number | null;
  darkMode: boolean;
  dateFormat: DateFormatPreference;
  profile: UserProfile;
}

export interface MinoBackup {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  subcategories?: Subcategory[];
  paymentMethods?: PaymentMethodItem[];
  budgets?: MonthlyBudget[];
  recurringTransactions?: RecurringTransaction[];
  savingsGoals?: SavingsGoal[];
  templates?: TransactionTemplate[];
  debts?: DebtItem[];
  settings: MinoSettings;
}

export type TabId = 'home' | 'history' | 'insights' | 'settings';

export type InsightsPeriod = '1W' | '1M' | '3M' | '6M' | '1Y';
