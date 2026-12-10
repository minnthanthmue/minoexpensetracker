import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  DEFAULT_SUBCATEGORIES,
} from '../data/defaults';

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
  TransactionType,
} from '../types/mino';

import {
  getCurrentLocalMonth,
  getTodayLocalDate,
  isValidLocalDate,
} from '../utils/format';

import {
  loadBudgetHistory,
  loadCategories,
  loadSettings,
  loadSubcategories,
  loadTransactions,
  saveBudgetHistory,
  saveCategories,
  saveSettings,
  saveSubcategories,
  saveTransactions,
  validateBackup,
} from '../utils/storage';

import {
  fetchTransactions,
  addTransactionToCloud,
  deleteTransactionFromCloud,
} from '../services/transactionService';

function generateId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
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

function hasValidTransactionFields(
  input: TransactionInput,
  categories: Category[],
  subcategories: Subcategory[]
): boolean {
  const category = categories.find(
    (item) => item.id === input.categoryId
  );

  if (
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    !category ||
    category.type !== input.type
  ) {
    return false;
  }

  return (
    !input.subcategoryId ||
    subcategories.some(
      (subcategory) =>
        subcategory.id === input.subcategoryId &&
        subcategory.categoryId === input.categoryId
    )
  );
}

function roundTransactionAmount(
  amount: number,
  currency: CurrencyCode
): number {
  return currency === 'JPY' || currency === 'MMK'
    ? Math.round(amount)
    : Math.round(amount * 100) / 100;
}

export function useMinoStore(userId: string) {
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => loadTransactions()
  );

  const [categories, setCategories] = useState<Category[]>(
    () => loadCategories()
  );

  const [subcategories, setSubcategories] = useState<Subcategory[]>(
    () => loadSubcategories()
  );

  const [settings, setSettings] = useState<MinoSettings>(
    () => loadSettings()
  );

  const [budgetHistory, setBudgetHistory] = useState<
    MonthlyBudgetRecord[]
  >(() => loadBudgetHistory());

  const [cloudReady, setCloudReady] = useState(false);

  const currentMonth = getCurrentLocalMonth();

  // Keep the latest transactions available to asynchronous operations.
  const transactionsRef = useRef(transactions);
  transactionsRef.current = transactions;

  // Snapshot of transactions already represented in local/cloud storage.
  const syncSnapshotRef = useRef<Map<string, string>>(new Map());

  // Keep cloud operations in order.
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  // Load cloud transactions once for this authenticated account.
  useEffect(() => {
    let cancelled = false;

    setCloudReady(false);

    async function loadCloudTransactions() {
      try {
        const cloudTransactions = await fetchTransactions(userId);

        if (cancelled) return;

        // Start with local transactions.
        // Cloud records replace local records with matching IDs.
        const merged = new Map<string, Transaction>();

        for (const transaction of transactionsRef.current) {
          merged.set(transaction.id, transaction);
        }

        for (const transaction of cloudTransactions) {
          merged.set(transaction.id, transaction);
        }

        const mergedTransactions = Array.from(merged.values());

        // Mark the merged data as the initial baseline.
        // This prevents existing local-only transactions from
        // being uploaded automatically.
        syncSnapshotRef.current = new Map(
          mergedTransactions.map((transaction) => [
            transaction.id,
            JSON.stringify(transaction),
          ])
        );

        setTransactions(mergedTransactions);
        setCloudReady(true);
      } catch (error) {
        console.error(
          'Failed to load transactions from Supabase:',
          error
        );

        // Do not overwrite local data when cloud loading fails.
        // Cloud syncing remains disabled until the next reload.
      }
    }

    loadCloudTransactions();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Detect transaction additions, edits, and deletions.
  // This also handles changes made by CSV import, backup restore,
  // category deletion, subcategory deletion, and clear-all.
  useEffect(() => {
    if (!cloudReady) return;

    const previous = syncSnapshotRef.current;

    const next = new Map(
      transactions.map((transaction) => [
        transaction.id,
        JSON.stringify(transaction),
      ])
    );

    const changedTransactions = transactions.filter(
      (transaction) =>
        previous.get(transaction.id) !==
        JSON.stringify(transaction)
    );

    const deletedIds = Array.from(previous.keys()).filter(
      (id) => !next.has(id)
    );

    // Update the snapshot before starting asynchronous operations.
    syncSnapshotRef.current = next;

    if (
      changedTransactions.length === 0 &&
      deletedIds.length === 0
    ) {
      return;
    }

    syncQueueRef.current = syncQueueRef.current
      .then(async () => {
        await Promise.all([
          ...changedTransactions.map((transaction) =>
            addTransactionToCloud(transaction, userId)
          ),
          ...deletedIds.map((id) =>
            deleteTransactionFromCloud(id, userId)
          ),
        ]);
      })
      .catch((error) => {
        console.error(
          'Failed to synchronize transactions with Supabase:',
          error
        );
      });
  }, [transactions, cloudReady, userId]);

  // Sync dark mode class and theme-color meta tag.
  useEffect(() => {
    const root = document.documentElement;

    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const themeMeta = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        settings.darkMode ? '#15141A' : '#FFFAF8'
      );
    }
  }, [settings.darkMode]);

  // Save local transactions.
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  // Save local categories.
  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  // Save local subcategories.
  useEffect(() => {
    saveSubcategories(subcategories);
  }, [subcategories]);

  // Save local settings.
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Save local budget history.
  useEffect(() => {
    saveBudgetHistory(budgetHistory);
  }, [budgetHistory]);

  // Track monthly budget changes.
  useEffect(() => {
    if (settings.monthlyBudget === null) return;

    setBudgetHistory((previous) => {
      const current = previous.find(
        (record) => record.month === currentMonth
      );

      if (current?.budget === settings.monthlyBudget) {
        return previous;
      }

      return [
        {
          month: currentMonth,
          budget: settings.monthlyBudget!,
        },
        ...previous.filter(
          (record) => record.month !== currentMonth
        ),
      ].sort((a, b) => b.month.localeCompare(a.month));
    });
  }, [settings.monthlyBudget, currentMonth]);

  // Add transaction.
  const addTransaction = useCallback(
    (input: TransactionInput): Transaction | null => {
      if (
        !hasValidTransactionFields(
          input,
          categories,
          subcategories
        ) ||
        !isValidLocalDate(input.date)
      ) {
        return null;
      }

      const amount = roundTransactionAmount(
        input.amount,
        settings.currency
      );

      if (amount <= 0) return null;

      const trimmedNotes = input.notes?.trim();

      const next: Transaction = {
        id: generateId('tx'),
        type: input.type,
        amount,
        categoryId: input.categoryId,
        ...(input.subcategoryId
          ? { subcategoryId: input.subcategoryId }
          : {}),
        description: input.description.trim(),
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        ...(input.paymentMethod
          ? { paymentMethod: input.paymentMethod }
          : {}),
        date: input.date,
        createdAt: Date.now(),
      };

      setTransactions((previous) => [next, ...previous]);

      return next;
    },
    [categories, subcategories, settings.currency]
  );

  // Restore a recently removed transaction with its original ID for Undo.
  const restoreTransaction = useCallback((transaction: Transaction) => {
    setTransactions((previous) =>
      previous.some((item) => item.id === transaction.id)
        ? previous
        : [transaction, ...previous]
    );
  }, []);

  // Update transaction.
  const updateTransaction = useCallback(
    (id: string, updates: TransactionInput): boolean => {
      if (
        !hasValidTransactionFields(
          updates,
          categories,
          subcategories
        ) ||
        !isValidLocalDate(updates.date)
      ) {
        return false;
      }

      const amount = roundTransactionAmount(
        updates.amount,
        settings.currency
      );

      if (
        amount <= 0 ||
        !transactions.some((transaction) => transaction.id === id)
      ) {
        return false;
      }

      const trimmedNotes = updates.notes?.trim();

      setTransactions((previous) =>
        previous.map((tx) => {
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

          if (updates.subcategoryId) {
            next.subcategoryId = updates.subcategoryId;
          }

          if (trimmedNotes) {
            next.notes = trimmedNotes;
          }

          if (updates.paymentMethod) {
            next.paymentMethod = updates.paymentMethod;
          }

          return next;
        })
      );

      return true;
    },
    [transactions, categories, subcategories, settings.currency]
  );

  // Delete transaction.
  const deleteTransaction = useCallback((id: string) => {
    setTransactions((previous) =>
      previous.filter((tx) => tx.id !== id)
    );
  }, []);

  // Add category.
  const addCategory = useCallback(
    (input: {
      name: string;
      type: TransactionType;
      icon: CategoryIconName;
    }) => {
      const trimmed = input.name.trim();

      if (!trimmed) return null;

      const next: Category = {
        id: generateId('cat'),
        name: trimmed,
        type: input.type,
        icon: input.icon,
        isDefault: false,
      };

      setCategories((previous) => [...previous, next]);

      return next;
    },
    []
  );

  // Delete category.
  const deleteCategory = useCallback(
    (id: string) => {
      const target = categories.find((category) => category.id === id);

      if (!target || target.isDefault) return;

      setCategories((previous) =>
        previous.filter((category) => category.id !== id)
      );

      setSubcategories((previous) =>
        previous.filter((subcategory) => subcategory.categoryId !== id)
      );

      // Reassign affected transactions to the default Other category.
      setTransactions((previous) =>
        previous.map((tx) => {
          if (tx.categoryId !== id) return tx;

          const { subcategoryId: _removed, ...rest } = tx;

          return {
            ...rest,
            categoryId:
              tx.type === 'income' ? 'inc-other' : 'exp-other',
          };
        })
      );
    },
    [categories]
  );

  // Add subcategory.
  const addSubcategory = useCallback(
    (input: { categoryId: string; name: string }): Subcategory | null => {
      const trimmed = input.name.trim();

      if (!trimmed || !input.categoryId) return null;

      const duplicate = subcategories.find(
        (subcategory) =>
          subcategory.categoryId === input.categoryId &&
          subcategory.name.toLowerCase() === trimmed.toLowerCase()
      );

      if (duplicate) return duplicate;

      const next: Subcategory = {
        id: generateId('sub'),
        categoryId: input.categoryId,
        name: trimmed,
        isDefault: false,
      };

      setSubcategories((previous) => {
        if (
          previous.some(
            (subcategory) =>
              subcategory.categoryId === input.categoryId &&
              subcategory.name.toLowerCase() === trimmed.toLowerCase()
          )
        ) {
          return previous;
        }

        return [...previous, next];
      });

      return next;
    },
    [subcategories]
  );

  // Rename subcategory.
  const renameSubcategory = useCallback(
    (id: string, name: string): boolean => {
      const trimmed = name.trim();

      if (!trimmed) return false;

      const target = subcategories.find(
        (subcategory) => subcategory.id === id
      );

      if (!target || target.isDefault) return false;

      const duplicate = subcategories.some(
        (subcategory) =>
          subcategory.id !== id &&
          subcategory.categoryId === target.categoryId &&
          subcategory.name.toLowerCase() === trimmed.toLowerCase()
      );

      if (duplicate) return false;

      setSubcategories((previous) =>
        previous.map((subcategory) =>
          subcategory.id === id
            ? { ...subcategory, name: trimmed }
            : subcategory
        )
      );

      return true;
    },
    [subcategories]
  );

  // Delete subcategory.
  const deleteSubcategory = useCallback(
    (id: string, reassignToSubcategoryId?: string) => {
      const target = subcategories.find(
        (subcategory) => subcategory.id === id
      );

      if (!target || target.isDefault) return;

      setSubcategories((previous) =>
        previous.filter((subcategory) => subcategory.id !== id)
      );

      setTransactions((previous) =>
        previous.map((tx) => {
          if (tx.subcategoryId !== id) return tx;

          const { subcategoryId: _removed, ...rest } = tx;

          if (
            reassignToSubcategoryId &&
            reassignToSubcategoryId !== id
          ) {
            return {
              ...rest,
              subcategoryId: reassignToSubcategoryId,
            };
          }

          return rest;
        })
      );
    },
    [subcategories]
  );

  // Update settings.
  const updateSettings = useCallback(
    (partial: Partial<MinoSettings>) => {
      setSettings((previous) => ({
        ...previous,
        ...partial,
      }));
    },
    []
  );

  // Import CSV transactions.
  const importCsvTransactions = useCallback(
    (payload: {
      transactions: Transaction[];
      newCategories: Category[];
      newSubcategories: Subcategory[];
    }) => {
      const allCategories = [
        ...categories,
        ...payload.newCategories,
      ];

      const allSubcategories = [
        ...subcategories,
        ...payload.newSubcategories,
      ];

      const imported = payload.transactions.flatMap((transaction) => {
        if (
          !hasValidTransactionFields(
            transaction,
            allCategories,
            allSubcategories
          ) ||
          !isValidLocalDate(transaction.date)
        ) {
          return [];
        }

        const amount = roundTransactionAmount(
          transaction.amount,
          settings.currency
        );

        return amount > 0
          ? [{ ...transaction, amount }]
          : [];
      });

      if (payload.newCategories.length > 0) {
        setCategories((previous) => [
          ...previous,
          ...payload.newCategories,
        ]);
      }

      if (payload.newSubcategories.length > 0) {
        setSubcategories((previous) => [
          ...previous,
          ...payload.newSubcategories,
        ]);
      }

      if (imported.length > 0) {
        setTransactions((previous) => [
          ...imported,
          ...previous,
        ]);
      }
    },
    [categories, subcategories, settings.currency]
  );

  // Restore backup.
  const restoreBackup = useCallback(
    (backup: MinoBackup): boolean => {
      const validated = validateBackup(backup);

      if (!validated) return false;

      setTransactions(validated.transactions);
      setCategories(validated.categories);
      setSubcategories(
        validated.subcategories ?? DEFAULT_SUBCATEGORIES
      );
      setBudgetHistory(validated.budgetHistory ?? []);
      setSettings(validated.settings);

      return true;
    },
    []
  );

  // Clear all data.
  const clearAllData = useCallback(() => {
    setTransactions([]);
    setCategories(DEFAULT_CATEGORIES);
    setSubcategories(DEFAULT_SUBCATEGORIES);
    setBudgetHistory([]);

    setSettings((previous) => ({
      ...DEFAULT_SETTINGS,
      darkMode: previous.darkMode,
    }));
  }, []);

  // Sort transactions.
  const sortedTransactions = useMemo(
    () =>
      [...transactions].sort((a, b) =>
        a.date === b.date
          ? b.createdAt - a.createdAt
          : b.date.localeCompare(a.date)
      ),
    [transactions]
  );

  // Calculate financial summary.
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
    budgetHistory,
    summary,
    addTransaction,
    restoreTransaction,
    updateTransaction,
    deleteTransaction,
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