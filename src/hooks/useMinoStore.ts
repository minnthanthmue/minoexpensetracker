import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, DEFAULT_SUBCATEGORIES } from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  CurrencyCode,
  MinoBackup,
  MinoSettings,
  MonthlyBudgetRecord,
  PaymentMethod,
  Subcategory,
  Transaction,
  TransactionTemplate,
  TransactionType,
} from '../types/mino';
import { getCurrentLocalMonth, getTodayLocalDate, isValidLocalDate } from '../utils/format';
import {
  loadBudgetHistory,
  loadCategories,
  loadSettings,
  loadSubcategories,
  loadTransactionTemplates,
  loadTransactions,
  saveBudgetHistory,
  saveCategories,
  saveSettings,
  saveSubcategories,
  saveTransactionTemplates,
  saveTransactions,
  validateBackup,
} from '../utils/storage';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategoryId?: string;
  description: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
  date: string;
}

export type TransactionTemplateInput = Omit<TransactionInput, 'date'>;

function hasValidTransactionFields(
  input: TransactionTemplateInput,
  categories: Category[],
  subcategories: Subcategory[]
): boolean {
  const category = categories.find((item) => item.id === input.categoryId);
  if (
    !Number.isFinite(input.amount) || input.amount <= 0 ||
    !category || category.type !== input.type
  ) return false;
  return !input.subcategoryId || subcategories.some(
    (subcategory) => subcategory.id === input.subcategoryId && subcategory.categoryId === input.categoryId
  );
}

function roundTransactionAmount(amount: number, currency: CurrencyCode): number {
  return currency === 'JPY' || currency === 'MMK'
    ? Math.round(amount)
    : Math.round(amount * 100) / 100;
}

export function useMinoStore() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [categories, setCategories] = useState<Category[]>(() => loadCategories());
  const [subcategories, setSubcategories] = useState<Subcategory[]>(() => loadSubcategories());
  const [settings, setSettings] = useState<MinoSettings>(() => loadSettings());
  const [transactionTemplates, setTransactionTemplates] = useState<TransactionTemplate[]>(() => loadTransactionTemplates());
  const [budgetHistory, setBudgetHistory] = useState<MonthlyBudgetRecord[]>(() => loadBudgetHistory());
  const currentMonth = getCurrentLocalMonth();

  // Sync dark mode class and theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.darkMode ? '#15141A' : '#FFFAF8');
    }
  }, [settings.darkMode]);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  useEffect(() => {
    saveSubcategories(subcategories);
  }, [subcategories]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveTransactionTemplates(transactionTemplates);
  }, [transactionTemplates]);

  useEffect(() => {
    saveBudgetHistory(budgetHistory);
  }, [budgetHistory]);

  useEffect(() => {
    if (settings.monthlyBudget === null) return;
    setBudgetHistory((previous) => {
      const current = previous.find((record) => record.month === currentMonth);
      if (current?.budget === settings.monthlyBudget) return previous;
      return [
        { month: currentMonth, budget: settings.monthlyBudget! },
        ...previous.filter((record) => record.month !== currentMonth),
      ].sort((a, b) => b.month.localeCompare(a.month));
    });
  }, [settings.monthlyBudget, currentMonth]);

  const addTransaction = useCallback((input: TransactionInput): Transaction | null => {
    if (!hasValidTransactionFields(input, categories, subcategories) || !isValidLocalDate(input.date)) {
      return null;
    }
    const amount = roundTransactionAmount(input.amount, settings.currency);
    if (amount <= 0) return null;
    const trimmedNotes = input.notes?.trim();
    const next: Transaction = {
      id: generateId('tx'),
      type: input.type,
      amount,
      categoryId: input.categoryId,
      ...(input.subcategoryId ? { subcategoryId: input.subcategoryId } : {}),
      description: input.description.trim(),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(input.paymentMethod ? { paymentMethod: input.paymentMethod } : {}),
      date: input.date,
      createdAt: Date.now(),
    };
    setTransactions((prev) => [next, ...prev]);
    return next;
  }, [categories, subcategories, settings.currency]);

  const updateTransaction = useCallback((id: string, updates: TransactionInput): boolean => {
    if (!hasValidTransactionFields(updates, categories, subcategories) || !isValidLocalDate(updates.date)) {
      return false;
    }
    const amount = roundTransactionAmount(updates.amount, settings.currency);
    if (amount <= 0 || !transactions.some((transaction) => transaction.id === id)) return false;
    const trimmedNotes = updates.notes?.trim();
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== id) return tx;
        const next: Transaction = {
          id: tx.id,
          type: updates.type,
          amount,
          categoryId: updates.categoryId,
          description: updates.description.trim(),
          date: updates.date,
          createdAt: tx.createdAt,
        };
        if (updates.subcategoryId) next.subcategoryId = updates.subcategoryId;
        if (trimmedNotes) next.notes = trimmedNotes;
        if (updates.paymentMethod) next.paymentMethod = updates.paymentMethod;
        return next;
      })
    );
    return true;
  }, [transactions, categories, subcategories, settings.currency]);

  const addTransactionTemplate = useCallback((input: TransactionTemplateInput) => {
    if (!hasValidTransactionFields(input, categories, subcategories)) return null;
    const amount = roundTransactionAmount(input.amount, settings.currency);
    if (amount <= 0) return null;
    const category = categories.find((item) => item.id === input.categoryId);
    if (!category) return null;
    const template: TransactionTemplate = {
      id: generateId('template'),
      name: input.description.trim() || category.name,
      type: input.type,
      amount,
      categoryId: input.categoryId,
      ...(input.subcategoryId ? { subcategoryId: input.subcategoryId } : {}),
      description: input.description.trim(),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      ...(input.paymentMethod ? { paymentMethod: input.paymentMethod } : {}),
      createdAt: Date.now(),
    };
    setTransactionTemplates((previous) => [template, ...previous]);
    return template;
  }, [categories, subcategories, settings.currency]);

  const deleteTransactionTemplate = useCallback((id: string) => {
    setTransactionTemplates((previous) => previous.filter((template) => template.id !== id));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }, []);

  const addCategory = useCallback(
    (input: { name: string; type: TransactionType; icon: CategoryIconName }) => {
      const trimmed = input.name.trim();
      if (!trimmed) return null;
      const next: Category = {
        id: generateId('cat'),
        name: trimmed,
        type: input.type,
        icon: input.icon,
        isDefault: false,
      };
      setCategories((prev) => [...prev, next]);
      return next;
    },
    []
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const target = categories.find((c) => c.id === id);
      if (!target || target.isDefault) return;

      setCategories((prev) => prev.filter((c) => c.id !== id));
      setSubcategories((prev) => prev.filter((s) => s.categoryId !== id));
      // Reassign orphaned transactions to default 'Other' category for that type and clear stale subcategory
      setTransactions((prev) =>
        prev.map((tx) => {
          if (tx.categoryId !== id) return tx;
          const { subcategoryId: _removed, ...rest } = tx;
          return {
            ...rest,
            categoryId: tx.type === 'income' ? 'inc-other' : 'exp-other',
          };
        })
      );
      setTransactionTemplates((prev) => prev.map((template) => {
        if (template.categoryId !== id) return template;
        const { subcategoryId: _removed, ...rest } = template;
        return { ...rest, categoryId: template.type === 'income' ? 'inc-other' : 'exp-other' };
      }));
    },
    [categories]
  );

  const addSubcategory = useCallback(
    (input: { categoryId: string; name: string }): Subcategory | null => {
      const trimmed = input.name.trim();
      if (!trimmed || !input.categoryId) return null;

      const duplicate = subcategories.find(
        (s) =>
          s.categoryId === input.categoryId &&
          s.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return duplicate;
      }

      const next: Subcategory = {
        id: generateId('sub'),
        categoryId: input.categoryId,
        name: trimmed,
        isDefault: false,
      };
      setSubcategories((prev) => {
        if (
          prev.some(
            (s) =>
              s.categoryId === input.categoryId &&
              s.name.toLowerCase() === trimmed.toLowerCase()
          )
        ) {
          return prev;
        }
        return [...prev, next];
      });
      return next;
    },
    [subcategories]
  );

  const renameSubcategory = useCallback(
    (id: string, name: string): boolean => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const target = subcategories.find((s) => s.id === id);
      if (!target || target.isDefault) return false;
      const duplicate = subcategories.some(
        (s) =>
          s.id !== id &&
          s.categoryId === target.categoryId &&
          s.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) return false;

      setSubcategories((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name: trimmed } : s))
      );
      return true;
    },
    [subcategories]
  );

  const deleteSubcategory = useCallback((id: string, reassignToSubcategoryId?: string) => {
    const target = subcategories.find((s) => s.id === id);
    if (!target || target.isDefault) return;

    setSubcategories((prev) => prev.filter((s) => s.id !== id));
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.subcategoryId !== id) return tx;
        const { subcategoryId: _removed, ...rest } = tx;
        if (reassignToSubcategoryId && reassignToSubcategoryId !== id) {
          return { ...rest, subcategoryId: reassignToSubcategoryId };
        }
        return rest;
      })
    );
    setTransactionTemplates((prev) => prev.map((template) => {
      if (template.subcategoryId !== id) return template;
      const { subcategoryId: _removed, ...rest } = template;
      if (reassignToSubcategoryId && reassignToSubcategoryId !== id) {
        return { ...rest, subcategoryId: reassignToSubcategoryId };
      }
      return rest;
    }));
  }, [subcategories]);

  const updateSettings = useCallback((partial: Partial<MinoSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const importCsvTransactions = useCallback(
    (payload: {
      transactions: Transaction[];
      newCategories: Category[];
      newSubcategories: Subcategory[];
    }) => {
      const allCategories = [...categories, ...payload.newCategories];
      const allSubcategories = [...subcategories, ...payload.newSubcategories];
      const imported = payload.transactions.flatMap((transaction) => {
        if (
          !hasValidTransactionFields(transaction, allCategories, allSubcategories) ||
          !isValidLocalDate(transaction.date)
        ) return [];
        const amount = roundTransactionAmount(transaction.amount, settings.currency);
        return amount > 0 ? [{ ...transaction, amount }] : [];
      });
      if (payload.newCategories.length > 0) {
        setCategories((prev) => [...prev, ...payload.newCategories]);
      }
      if (payload.newSubcategories.length > 0) {
        setSubcategories((prev) => [...prev, ...payload.newSubcategories]);
      }
      if (imported.length > 0) {
        setTransactions((prev) => [...imported, ...prev]);
      }
    },
    [categories, subcategories, settings.currency]
  );

  const restoreBackup = useCallback((backup: MinoBackup): boolean => {
    const validated = validateBackup(backup);
    if (!validated) return false;
    setTransactions(validated.transactions);
    setCategories(validated.categories);
    setSubcategories(validated.subcategories ?? DEFAULT_SUBCATEGORIES);
    setTransactionTemplates(validated.transactionTemplates ?? []);
    setBudgetHistory(validated.budgetHistory ?? []);
    setSettings(validated.settings);
    return true;
  }, []);

  const clearAllData = useCallback(() => {
    setTransactions([]);
    setCategories(DEFAULT_CATEGORIES);
    setSubcategories(DEFAULT_SUBCATEGORIES);
    setTransactionTemplates([]);
    setBudgetHistory([]);
    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      darkMode: prev.darkMode,
    }));
  }, []);

  const sortedTransactions = useMemo(
    () =>
      [...transactions].sort((a, b) =>
        a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
      ),
    [transactions]
  );

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        if (tx.date.startsWith(currentMonth)) {
          monthIncome += tx.amount;
        }
      } else {
        totalExpense += tx.amount;
        if (tx.date.startsWith(currentMonth)) {
          monthExpense += tx.amount;
        }
      }
    }

    return {
      totalBalance: totalIncome - totalExpense,
      monthIncome,
      monthExpense,
    };
  }, [transactions, currentMonth]);

  return {
    transactions: sortedTransactions,
    categories,
    subcategories,
    settings,
    transactionTemplates,
    budgetHistory,
    summary,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addTransactionTemplate,
    deleteTransactionTemplate,
    addCategory,
    deleteCategory,
    addSubcategory,
    renameSubcategory,
    deleteSubcategory,
    importCsvTransactions,
    updateSettings,
    restoreBackup,
    clearAllData,
  };
}
