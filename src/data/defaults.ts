import type {
  Category,
  CurrencyOption,
  MinoSettings,
  PaymentMethod,
  Subcategory,
} from '../types/mino';

export const CURRENCIES: CurrencyOption[] = [
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'MMK', symbol: 'K', name: 'Myanmar Kyat', decimals: 0 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', decimals: 2 },
];

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'bank', label: 'Bank transfer' },
  { id: 'wallet', label: 'Digital wallet' },
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'exp-food', name: 'Food', type: 'expense', icon: 'utensils', isDefault: true },
  { id: 'exp-transport', name: 'Transport', type: 'expense', icon: 'train', isDefault: true },
  { id: 'exp-shopping', name: 'Shopping', type: 'expense', icon: 'shopping-bag', isDefault: true },
  { id: 'exp-housing', name: 'Housing', type: 'expense', icon: 'home', isDefault: true },
  { id: 'exp-bills', name: 'Bills', type: 'expense', icon: 'receipt', isDefault: true },
  { id: 'exp-entertainment', name: 'Entertainment', type: 'expense', icon: 'film', isDefault: true },
  { id: 'exp-health', name: 'Health', type: 'expense', icon: 'heart-pulse', isDefault: true },
  { id: 'exp-education', name: 'Education', type: 'expense', icon: 'graduation-cap', isDefault: true },
  { id: 'exp-other', name: 'Other', type: 'expense', icon: 'tag', isDefault: true },
  { id: 'inc-salary', name: 'Salary', type: 'income', icon: 'briefcase', isDefault: true },
  { id: 'inc-freelance', name: 'Freelance', type: 'income', icon: 'laptop', isDefault: true },
  { id: 'inc-gift', name: 'Gift', type: 'income', icon: 'gift', isDefault: true },
  { id: 'inc-other', name: 'Other', type: 'income', icon: 'wallet', isDefault: true },
];

export const DEFAULT_SUBCATEGORIES: Subcategory[] = [
  // Food
  { id: 'sub-food-groceries', categoryId: 'exp-food', name: 'Groceries', isDefault: true },
  { id: 'sub-food-restaurants', categoryId: 'exp-food', name: 'Restaurants', isDefault: true },
  { id: 'sub-food-cafe', categoryId: 'exp-food', name: 'Cafe', isDefault: true },
  { id: 'sub-food-takeaway', categoryId: 'exp-food', name: 'Takeaway', isDefault: true },

  // Transport
  { id: 'sub-transport-train', categoryId: 'exp-transport', name: 'Train', isDefault: true },
  { id: 'sub-transport-bus', categoryId: 'exp-transport', name: 'Bus', isDefault: true },
  { id: 'sub-transport-taxi', categoryId: 'exp-transport', name: 'Taxi', isDefault: true },
  { id: 'sub-transport-fuel', categoryId: 'exp-transport', name: 'Fuel', isDefault: true },
  { id: 'sub-transport-other', categoryId: 'exp-transport', name: 'Other', isDefault: true },

  // Shopping
  { id: 'sub-shopping-clothes', categoryId: 'exp-shopping', name: 'Clothes', isDefault: true },
  { id: 'sub-shopping-electronics', categoryId: 'exp-shopping', name: 'Electronics', isDefault: true },
  { id: 'sub-shopping-daily', categoryId: 'exp-shopping', name: 'Daily Items', isDefault: true },
  { id: 'sub-shopping-online', categoryId: 'exp-shopping', name: 'Online Shopping', isDefault: true },

  // Housing
  { id: 'sub-housing-rent', categoryId: 'exp-housing', name: 'Rent', isDefault: true },
  { id: 'sub-housing-utilities', categoryId: 'exp-housing', name: 'Utilities', isDefault: true },
  { id: 'sub-housing-furniture', categoryId: 'exp-housing', name: 'Furniture', isDefault: true },
  { id: 'sub-housing-maintenance', categoryId: 'exp-housing', name: 'Maintenance', isDefault: true },

  // Bills
  { id: 'sub-bills-phone', categoryId: 'exp-bills', name: 'Phone', isDefault: true },
  { id: 'sub-bills-internet', categoryId: 'exp-bills', name: 'Internet', isDefault: true },
  { id: 'sub-bills-electricity', categoryId: 'exp-bills', name: 'Electricity', isDefault: true },
  { id: 'sub-bills-water', categoryId: 'exp-bills', name: 'Water', isDefault: true },
  { id: 'sub-bills-other', categoryId: 'exp-bills', name: 'Other', isDefault: true },

  // Entertainment
  { id: 'sub-ent-movies', categoryId: 'exp-entertainment', name: 'Movies', isDefault: true },
  { id: 'sub-ent-games', categoryId: 'exp-entertainment', name: 'Games', isDefault: true },
  { id: 'sub-ent-events', categoryId: 'exp-entertainment', name: 'Events', isDefault: true },
  { id: 'sub-ent-subs', categoryId: 'exp-entertainment', name: 'Subscriptions', isDefault: true },

  // Health
  { id: 'sub-health-medicine', categoryId: 'exp-health', name: 'Medicine', isDefault: true },
  { id: 'sub-health-clinic', categoryId: 'exp-health', name: 'Clinic', isDefault: true },
  { id: 'sub-health-fitness', categoryId: 'exp-health', name: 'Fitness', isDefault: true },
  { id: 'sub-health-care', categoryId: 'exp-health', name: 'Personal Care', isDefault: true },

  // Education
  { id: 'sub-edu-tuition', categoryId: 'exp-education', name: 'Tuition', isDefault: true },
  { id: 'sub-edu-books', categoryId: 'exp-education', name: 'Books', isDefault: true },
  { id: 'sub-edu-courses', categoryId: 'exp-education', name: 'Courses', isDefault: true },
  { id: 'sub-edu-supplies', categoryId: 'exp-education', name: 'Supplies', isDefault: true },

  // Other
  { id: 'sub-other-misc', categoryId: 'exp-other', name: 'Miscellaneous', isDefault: true },
];

export const DEFAULT_SETTINGS: MinoSettings = {
  currency: 'JPY',
  monthlyBudget: null,
  darkMode: false,
};
