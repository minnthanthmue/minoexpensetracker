import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SETTINGS,
  DEFAULT_SUBCATEGORIES,
} from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  DebtItem,
  MinoBackup,
  MinoSettings,
  MonthlyBudget,
  PaymentMethod,
  PaymentMethodItem,
  RecurringFrequency,
  RecurringTransaction,
  SavingsGoal,
  Subcategory,
  Transaction,
  TransactionTemplate,
  TransactionType,
} from '../types/mino';
import { getCurrentLocalMonth, getTodayLocalDate, roundCurrencyAmount } from '../utils/format';
import {
  computeMonthlyBudgetSnapshot,
  generateDueRecurringTransactions,
  getUpcomingRecurring,
} from '../utils/recurring';
import {
  loadBudgets,
  loadCategories,
  loadDebts,
  loadPaymentMethods,
  loadRecurring,
  loadSavingsGoals,
  loadSettings,
  loadSubcategories,
  loadTemplates,
  loadTransactions,
  saveBudgets,
  saveCategories,
  saveDebts,
  savePaymentMethods,
  saveRecurring,
  saveSavingsGoals,
  saveSettings,
  saveSubcategories,
  saveTemplates,
  saveTransactions,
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
  receiptImage?: string;
}

export interface RecurringInput {
  name: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategoryId?: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
  frequency: RecurringFrequency;
  startDate: string;
  endDate?: string;
  enabled?: boolean;
}

export function useMinoStore() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [categories, setCategories] = useState<Category[]>(() => loadCategories());
  const [subcategories, setSubcategories] = useState<Subcategory[]>(() => loadSubcategories());
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>(() =>
    loadPaymentMethods()
  );
  const [budgets, setBudgets] = useState<MonthlyBudget[]>(() => loadBudgets());
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>(() =>
    loadRecurring()
  );
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() => loadSavingsGoals());
  const [templates, setTemplates] = useState<TransactionTemplate[]>(() => loadTemplates());
  const [debts, setDebts] = useState<DebtItem[]>(() => loadDebts());
  const [settings, setSettings] = useState<MinoSettings>(() => loadSettings());

  // Keep light theme active
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', '#FFFAF8');
    }
  }, []);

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
    savePaymentMethods(paymentMethods);
  }, [paymentMethods]);

  useEffect(() => {
    saveBudgets(budgets);
  }, [budgets]);

  useEffect(() => {
    saveRecurring(recurringRules);
  }, [recurringRules]);

  useEffect(() => {
    saveSavingsGoals(savingsGoals);
  }, [savingsGoals]);

  useEffect(() => {
    saveTemplates(templates);
  }, [templates]);

  useEffect(() => {
    saveDebts(debts);
  }, [debts]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Reliable, duplicate-safe recurring transaction generation on load and when rules update
  useEffect(() => {
    const today = getTodayLocalDate();
    const { generatedTransactions, updatedRules } = generateDueRecurringTransactions(
      recurringRules,
      transactions,
      today
    );

    if (generatedTransactions.length > 0) {
      setTransactions((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const fresh = generatedTransactions.filter((t) => !existingIds.has(t.id));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
    }

    const rulesChanged = updatedRules.some((r, idx) => {
      const prev = recurringRules[idx];
      return (
        !prev ||
        r.nextDueDate !== prev.nextDueDate ||
        r.lastGeneratedDate !== prev.lastGeneratedDate ||
        r.enabled !== prev.enabled
      );
    });
    if (rulesChanged) {
      setRecurringRules(updatedRules);
    }
  }, [recurringRules, transactions]);

  const addTransaction = useCallback((input: TransactionInput) => {
    const trimmedNotes = input.notes?.trim();
    const next: Transaction = {
      id: generateId('tx'),
      type: input.type,
      amount: input.amount,
      categoryId: input.categoryId,
      ...(input.subcategoryId ? { subcategoryId: input.subcategoryId } : {}),
      description: input.description.trim(),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(input.paymentMethod ? { paymentMethod: input.paymentMethod } : {}),
      ...(input.receiptImage ? { receiptImage: input.receiptImage } : {}),
      date: input.date,
      createdAt: Date.now(),
    };
    setTransactions((prev) => [next, ...prev]);
    return next;
  }, []);

  const updateTransaction = useCallback((id: string, updates: TransactionInput) => {
    const trimmedNotes = updates.notes?.trim();
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== id) return tx;
        const next: Transaction = {
          id: tx.id,
          type: updates.type,
          amount: updates.amount,
          categoryId: updates.categoryId,
          description: updates.description.trim(),
          date: updates.date,
          createdAt: tx.createdAt,
          ...(tx.recurringId ? { recurringId: tx.recurringId } : {}),
          ...(tx.recurringDate ? { recurringDate: tx.recurringDate } : {}),
        };
        if (updates.subcategoryId) next.subcategoryId = updates.subcategoryId;
        if (trimmedNotes) next.notes = trimmedNotes;
        if (updates.paymentMethod) next.paymentMethod = updates.paymentMethod;
        if (updates.receiptImage) next.receiptImage = updates.receiptImage;
        return next;
      })
    );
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
      setBudgets((prev) =>
        prev.map((b) => {
          if (!(id in b.categoryLimits)) return b;
          const { [id]: _removed, ...restLimits } = b.categoryLimits;
          return { ...b, categoryLimits: restLimits, updatedAt: Date.now() };
        })
      );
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
      if (duplicate) return duplicate;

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

  const deleteSubcategory = useCallback(
    (id: string, reassignToSubcategoryId?: string) => {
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
    },
    [subcategories]
  );

  // Payment methods management
  const addPaymentMethod = useCallback(
    (label: string): PaymentMethodItem | null => {
      const trimmed = label.trim().slice(0, 28);
      if (!trimmed) return null;
      const duplicate = paymentMethods.find(
        (m) => m.label.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) return null;
      const next: PaymentMethodItem = {
        id: generateId('pm'),
        label: trimmed,
        isDefault: false,
      };
      setPaymentMethods((prev) => [...prev, next]);
      return next;
    },
    [paymentMethods]
  );

  const renamePaymentMethod = useCallback(
    (id: string, label: string): boolean => {
      const trimmed = label.trim().slice(0, 28);
      if (!trimmed) return false;
      const duplicate = paymentMethods.some(
        (m) => m.id !== id && m.label.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) return false;
      setPaymentMethods((prev) =>
        prev.map((m) => (m.id === id ? { ...m, label: trimmed } : m))
      );
      return true;
    },
    [paymentMethods]
  );

  const deletePaymentMethod = useCallback(
    (id: string) => {
      const target = paymentMethods.find((m) => m.id === id);
      if (!target || target.isDefault) return;
      setPaymentMethods((prev) => prev.filter((m) => m.id !== id));
      setTransactions((prev) =>
        prev.map((tx) => {
          if (tx.paymentMethod !== id) return tx;
          const { paymentMethod: _removed, ...rest } = tx;
          return rest;
        })
      );
      setRecurringRules((prev) =>
        prev.map((r) => {
          if (r.paymentMethod !== id) return r;
          const { paymentMethod: _removed, ...rest } = r;
          return rest;
        })
      );
      setTemplates((prev) =>
        prev.map((t) => {
          if (t.paymentMethod !== id) return t;
          const { paymentMethod: _removed, ...rest } = t;
          return rest;
        })
      );
    },
    [paymentMethods]
  );

  // Monthly & Category Budgets
  const upsertMonthlyBudget = useCallback(
    (
      month: string,
      overallLimit: number | null,
      categoryLimits?: Record<string, number>,
      alsoSetAsDefault = false
    ) => {
      setBudgets((prev) => {
        const existing = prev.find((b) => b.month === month);
        const nextEntry: MonthlyBudget = {
          month,
          overallLimit,
          categoryLimits: categoryLimits ?? existing?.categoryLimits ?? {},
          updatedAt: Date.now(),
        };
        if (existing) {
          return prev.map((b) => (b.month === month ? nextEntry : b));
        }
        return [...prev, nextEntry];
      });
      if (alsoSetAsDefault) {
        setSettings((prev) => ({ ...prev, monthlyBudget: overallLimit }));
      }
    },
    []
  );

  const setCategoryBudget = useCallback(
    (month: string, categoryId: string, amount: number | null) => {
      setBudgets((prev) => {
        const existing = prev.find((b) => b.month === month);
        const currentLimits = { ...(existing?.categoryLimits ?? {}) };
        if (amount === null || amount <= 0) {
          delete currentLimits[categoryId];
        } else {
          currentLimits[categoryId] = amount;
        }
        const nextEntry: MonthlyBudget = {
          month,
          overallLimit: existing ? existing.overallLimit : settings.monthlyBudget,
          categoryLimits: currentLimits,
          updatedAt: Date.now(),
        };
        if (existing) {
          return prev.map((b) => (b.month === month ? nextEntry : b));
        }
        return [...prev, nextEntry];
      });
    },
    [settings.monthlyBudget]
  );

  const deleteMonthlyBudget = useCallback(
    (month: string) => {
      setBudgets((prev) => {
        const existing = prev.find((b) => b.month === month);
        if (!existing) {
          return [
            ...prev,
            { month, overallLimit: null, categoryLimits: {}, updatedAt: Date.now() },
          ];
        }
        return prev.map((b) =>
          b.month === month
            ? { ...b, overallLimit: null, categoryLimits: {}, updatedAt: Date.now() }
            : b
        );
      });
      if (month === getCurrentLocalMonth()) {
        setSettings((prev) => ({ ...prev, monthlyBudget: null }));
      }
    },
    []
  );

  // Recurring Transactions CRUD
  const addRecurringRule = useCallback((input: RecurringInput) => {
    const next: RecurringTransaction = {
      id: generateId('recrule'),
      name: input.name.trim(),
      type: input.type,
      amount: input.amount,
      categoryId: input.categoryId,
      ...(input.subcategoryId ? { subcategoryId: input.subcategoryId } : {}),
      ...(input.paymentMethod ? { paymentMethod: input.paymentMethod } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      frequency: input.frequency,
      startDate: input.startDate,
      ...(input.endDate ? { endDate: input.endDate } : {}),
      enabled: input.enabled !== false,
      nextDueDate: input.startDate,
      createdAt: Date.now(),
    };
    setRecurringRules((prev) => [next, ...prev]);
    return next;
  }, []);

  const updateRecurringRule = useCallback((id: string, updates: RecurringInput) => {
    setRecurringRules((prev) =>
      prev.map((rule) => {
        if (rule.id !== id) return rule;
        const scheduleChanged =
          rule.startDate !== updates.startDate || rule.frequency !== updates.frequency;
        const nextDueDate = scheduleChanged
          ? updates.startDate > (rule.lastGeneratedDate ?? '')
            ? updates.startDate
            : rule.nextDueDate
          : rule.nextDueDate;
        const next: RecurringTransaction = {
          id: rule.id,
          name: updates.name.trim(),
          type: updates.type,
          amount: updates.amount,
          categoryId: updates.categoryId,
          frequency: updates.frequency,
          startDate: updates.startDate,
          enabled: updates.enabled !== false,
          nextDueDate,
          createdAt: rule.createdAt,
          ...(rule.lastGeneratedDate ? { lastGeneratedDate: rule.lastGeneratedDate } : {}),
        };
        if (updates.subcategoryId) next.subcategoryId = updates.subcategoryId;
        if (updates.paymentMethod) next.paymentMethod = updates.paymentMethod;
        if (updates.notes?.trim()) next.notes = updates.notes.trim();
        if (updates.endDate) next.endDate = updates.endDate;
        return next;
      })
    );
  }, []);

  const toggleRecurringRule = useCallback((id: string) => {
    setRecurringRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const deleteRecurringRule = useCallback((id: string) => {
    setRecurringRules((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Savings Goals CRUD
  const addSavingsGoal = useCallback(
    (input: { name: string; targetAmount: number; targetDate?: string; initialAmount?: number }) => {
      const initial = input.initialAmount && input.initialAmount > 0 ? input.initialAmount : 0;
      const contributions =
        initial > 0
          ? [
              {
                id: generateId('sc'),
                amount: initial,
                type: 'deposit' as const,
                date: getTodayLocalDate(),
                note: 'Initial deposit',
                createdAt: Date.now(),
              },
            ]
          : [];
      const next: SavingsGoal = {
        id: generateId('goal'),
        name: input.name.trim(),
        targetAmount: input.targetAmount,
        currentAmount: initial,
        ...(input.targetDate ? { targetDate: input.targetDate } : {}),
        contributions,
        createdAt: Date.now(),
      };
      setSavingsGoals((prev) => [...prev, next]);
      return next;
    },
    []
  );

  const updateSavingsGoal = useCallback(
    (id: string, updates: { name: string; targetAmount: number; targetDate?: string }) => {
      setSavingsGoals((prev) =>
        prev.map((g) => {
          if (g.id !== id) return g;
          const next: SavingsGoal = {
            ...g,
            name: updates.name.trim(),
            targetAmount: updates.targetAmount,
          };
          if (updates.targetDate) next.targetDate = updates.targetDate;
          else delete next.targetDate;
          return next;
        })
      );
    },
    []
  );

  const deleteSavingsGoal = useCallback((id: string) => {
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const recordSavingsContribution = useCallback(
    (
      goalId: string,
      input: {
        amount: number;
        type: 'deposit' | 'withdraw';
        date: string;
        note?: string;
        recordAsTransaction?: boolean;
      }
    ): boolean => {
      const goal = savingsGoals.find((g) => g.id === goalId);
      if (!goal || input.amount <= 0) return false;
      if (input.type === 'withdraw' && input.amount > goal.currentAmount) return false;

      let linkedTransactionId: string | undefined;
      if (input.recordAsTransaction) {
        const createdTx = addTransaction({
          type: input.type === 'deposit' ? 'expense' : 'income',
          amount: roundCurrencyAmount(input.amount, settings.currency),
          categoryId: input.type === 'deposit' ? 'exp-other' : 'inc-other',
          description:
            input.type === 'deposit'
              ? `Savings transfer: ${goal.name}`
              : `Savings withdrawal: ${goal.name}`,
          notes: input.note?.trim(),
          date: input.date,
        });
        linkedTransactionId = createdTx.id;
      }

      const entry = {
        id: generateId('sc'),
        amount: roundCurrencyAmount(input.amount, settings.currency),
        type: input.type,
        date: input.date,
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        ...(linkedTransactionId ? { linkedTransactionId } : {}),
        createdAt: Date.now(),
      };

      setSavingsGoals((prev) =>
        prev.map((g) => {
          if (g.id !== goalId) return g;
          const delta = input.type === 'deposit' ? entry.amount : -entry.amount;
          return {
            ...g,
            currentAmount: Math.max(
              0,
              roundCurrencyAmount(g.currentAmount + delta, settings.currency)
            ),
            contributions: [entry, ...g.contributions],
          };
        })
      );
      return true;
    },
    [savingsGoals, addTransaction, settings.currency]
  );

  // Templates CRUD
  const addTemplate = useCallback(
    (input: Omit<TransactionTemplate, 'id' | 'createdAt'>) => {
      const next: TransactionTemplate = {
        ...input,
        id: generateId('tpl'),
        name: input.name.trim(),
        createdAt: Date.now(),
      };
      setTemplates((prev) => [next, ...prev]);
      return next;
    },
    []
  );

  const deleteTemplate = useCallback((id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debts CRUD
  const addDebt = useCallback(
    (input: {
      person: string;
      type: 'owed_to_me' | 'i_owe';
      amount: number;
      note?: string;
      dueDate?: string;
    }) => {
      const next: DebtItem = {
        id: generateId('debt'),
        person: input.person.trim(),
        type: input.type,
        amount: input.amount,
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        ...(input.dueDate ? { dueDate: input.dueDate } : {}),
        settled: false,
        createdAt: Date.now(),
      };
      setDebts((prev) => [next, ...prev]);
      return next;
    },
    []
  );

  const toggleDebtSettled = useCallback((id: string) => {
    setDebts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, settled: !d.settled } : d))
    );
  }, []);

  const deleteDebt = useCallback((id: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const updateSettings = useCallback((partial: Partial<MinoSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const importCsvTransactions = useCallback(
    (payload: {
      transactions: Transaction[];
      newCategories: Category[];
      newSubcategories: Subcategory[];
    }) => {
      if (payload.newCategories.length > 0) {
        setCategories((prev) => [...prev, ...payload.newCategories]);
      }
      if (payload.newSubcategories.length > 0) {
        setSubcategories((prev) => [...prev, ...payload.newSubcategories]);
      }
      if (payload.transactions.length > 0) {
        setTransactions((prev) => {
          // Prevent accidental duplicate imports on identical date+type+amount+category+description
          const existingFingerprints = new Set(
            prev.map(
              (t) => `${t.date}|${t.type}|${t.amount}|${t.categoryId}|${t.description.trim()}`
            )
          );
          const unique = payload.transactions.filter((t) => {
            const fp = `${t.date}|${t.type}|${t.amount}|${t.categoryId}|${t.description.trim()}`;
            if (existingFingerprints.has(fp)) return false;
            existingFingerprints.add(fp);
            return true;
          });
          return unique.length > 0 ? [...unique, ...prev] : prev;
        });
      }
    },
    []
  );

  const restoreBackup = useCallback((backup: MinoBackup) => {
    setTransactions(backup.transactions);
    setCategories(backup.categories);
    setSubcategories(backup.subcategories ?? DEFAULT_SUBCATEGORIES);
    setPaymentMethods(backup.paymentMethods ?? DEFAULT_PAYMENT_METHODS);
    setBudgets(backup.budgets ?? []);
    setRecurringRules(backup.recurringTransactions ?? []);
    setSavingsGoals(backup.savingsGoals ?? []);
    setTemplates(backup.templates ?? []);
    setDebts(backup.debts ?? []);
    setSettings(backup.settings);
  }, []);

  const clearAllData = useCallback(() => {
    setTransactions([]);
    setCategories(DEFAULT_CATEGORIES);
    setSubcategories(DEFAULT_SUBCATEGORIES);
    setPaymentMethods(DEFAULT_PAYMENT_METHODS);
    setBudgets([]);
    setRecurringRules([]);
    setSavingsGoals([]);
    setTemplates([]);
    setDebts([]);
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

  const currentMonth = getCurrentLocalMonth();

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

    const totalSavedGoals = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
    const totalTargetGoals = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);

    return {
      totalBalance: totalIncome - totalExpense,
      monthIncome,
      monthExpense,
      totalSavedGoals,
      totalTargetGoals,
    };
  }, [transactions, savingsGoals, currentMonth]);

  const currentMonthBudget = useMemo(
    () =>
      computeMonthlyBudgetSnapshot({
        month: currentMonth,
        transactions,
        categories,
        budgets,
        fallbackOverallBudget: settings.monthlyBudget,
      }),
    [currentMonth, transactions, categories, budgets, settings.monthlyBudget]
  );

  const upcomingRecurring = useMemo(
    () => getUpcomingRecurring(recurringRules, getTodayLocalDate(), 5),
    [recurringRules]
  );

  return {
    transactions: sortedTransactions,
    categories,
    subcategories,
    paymentMethods,
    budgets,
    recurringRules,
    savingsGoals,
    templates,
    debts,
    settings,
    summary,
    currentMonthBudget,
    upcomingRecurring,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addCategory,
    deleteCategory,
    addSubcategory,
    renameSubcategory,
    deleteSubcategory,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
    upsertMonthlyBudget,
    setCategoryBudget,
    deleteMonthlyBudget,
    addRecurringRule,
    updateRecurringRule,
    toggleRecurringRule,
    deleteRecurringRule,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    recordSavingsContribution,
    addTemplate,
    deleteTemplate,
    addDebt,
    toggleDebtSettled,
    deleteDebt,
    importCsvTransactions,
    updateSettings,
    restoreBackup,
    clearAllData,
  };
}
