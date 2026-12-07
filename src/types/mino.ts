export type TransactionType = 'expense' | 'income';

export type PaymentMethod = 'cash' | 'card' | 'bank' | 'wallet';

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
  createdAt: number;
}

export interface TransactionTemplate {
  id: string;
  name: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategoryId?: string;
  description: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
  createdAt: number;
}

export interface MonthlyBudgetRecord {
  month: string;
  budget: number;
}

export type CurrencyCode = 'JPY' | 'USD' | 'EUR' | 'GBP' | 'MMK' | 'SGD' | 'AUD' | 'CAD';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
  decimals: number;
}

export interface MinoSettings {
  currency: CurrencyCode;
  monthlyBudget: number | null;
  darkMode: boolean;
}

export interface MinoBackup {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  subcategories?: Subcategory[];
  transactionTemplates?: TransactionTemplate[];
  budgetHistory?: MonthlyBudgetRecord[];
  settings: MinoSettings;
}

export type TabId = 'home' | 'history' | 'insights' | 'settings';
