import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { CURRENCIES } from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  CurrencyCode,
  MinoBackup,
  MinoSettings,
  MonthlyBudgetRecord,
  Subcategory,
  Transaction,
  TransactionTemplate,
  TransactionType,
} from '../types/mino';
import {
  buildTransactionsCsv,
  formatMoney,
  getCurrencyMeta,
  getTodayLocalDate,
  parseTransactionsCsv,
} from '../utils/format';
import { validateBackup } from '../utils/storage';
import {
  CATEGORY_ICON_OPTIONS,
  CategoryBadge,
  CategoryIcon,
  suggestCategoryIcon,
} from './CategoryIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScreenProps {
  transactions: Transaction[];
  transactionTemplates: TransactionTemplate[];
  budgetHistory: MonthlyBudgetRecord[];
  categories: Category[];
  subcategories: Subcategory[];
  settings: MinoSettings;
  onUpdateSettings: (partial: Partial<MinoSettings>) => void;
  onAddCategory: (input: {
    name: string;
    type: TransactionType;
    icon: CategoryIconName;
  }) => Category | null;
  onDeleteCategory: (id: string) => void;
  onAddSubcategory: (input: { categoryId: string; name: string }) => Subcategory | null;
  onRenameSubcategory: (id: string, name: string) => boolean;
  onDeleteSubcategory: (id: string, reassignToSubcategoryId?: string) => void;
  onImportCsv: (payload: {
    transactions: Transaction[];
    newCategories: Category[];
    newSubcategories: Subcategory[];
  }) => void;
  onRestoreBackup: (backup: MinoBackup) => boolean;
  onClearAllData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  transactions,
  transactionTemplates,
  budgetHistory,
  categories,
  subcategories,
  settings,
  onUpdateSettings,
  onAddCategory,
  onDeleteCategory,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
  onImportCsv,
  onRestoreBackup,
  onClearAllData,
}) => {
  const [budgetInput, setBudgetInput] = useState(
    settings.monthlyBudget ? String(settings.monthlyBudget) : ''
  );
  const [budgetStatus, setBudgetStatus] = useState<string | null>(null);
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconName>('tag');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState('');
  const [subFeedback, setSubFeedback] = useState<string | null>(null);
  const [renamingSubId, setRenamingSubId] = useState<string | null>(null);
  const [renameSubValue, setRenameSubValue] = useState('');
  const [deletingSubId, setDeletingSubId] = useState<string | null>(null);
  const [reassignSubId, setReassignSubId] = useState<string>('');

  const [dataMessage, setDataMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<MinoBackup | null>(null);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const currencyMeta = getCurrencyMeta(settings.currency);

  useEffect(() => {
    setBudgetInput(settings.monthlyBudget ? String(settings.monthlyBudget) : '');
  }, [settings.monthlyBudget]);

  // Usage count per subcategory ID
  const subUsageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.subcategoryId) {
        counts.set(tx.subcategoryId, (counts.get(tx.subcategoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [transactions]);

  const budgetRows = useMemo(
    () => {
      const budgets = new Map(budgetHistory.map((record) => [record.month, record.budget]));
      const expenses = new Map<string, number>();
      for (const transaction of transactions) {
        if (transaction.type !== 'expense') continue;
        const month = transaction.date.slice(0, 7);
        expenses.set(month, (expenses.get(month) ?? 0) + transaction.amount);
      }
      const months = new Set([...budgets.keys(), ...expenses.keys()]);
      return [...months]
        .map((month) => ({ month, budget: budgets.get(month) ?? null, expenses: expenses.get(month) ?? 0 }))
        .sort((a, b) => b.month.localeCompare(a.month));
    },
    [budgetHistory, transactions]
  );
  const budgetChartRows = budgetRows.slice(0, 6).reverse();
  const budgetChartMaximum = Math.max(
    1,
    ...budgetChartRows.flatMap((row) => [row.budget ?? 0, row.expenses])
  );

  const handleBudgetSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      onUpdateSettings({ monthlyBudget: null });
      setBudgetStatus('Budget cleared');
      setTimeout(() => setBudgetStatus(null), 2000);
      return;
    }
    const parsed = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBudgetStatus('Enter a valid amount');
      return;
    }
    const roundedBudget = currencyMeta.decimals === 0
      ? Math.round(parsed)
      : Math.round(parsed * 100) / 100;
    if (roundedBudget <= 0) {
      setBudgetStatus('Enter an amount above zero');
      return;
    }
    onUpdateSettings({
      monthlyBudget: roundedBudget,
    });
    setBudgetStatus('Saved');
    setTimeout(() => setBudgetStatus(null), 2000);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const created = onAddCategory({
      name: newCatName,
      type: catType,
      icon: newCatIcon,
    });
    if (created) {
      setNewCatName('');
      setIconManuallyPicked(false);
      setNewCatIcon(suggestCategoryIcon('', catType));
      setExpandedCatId(created.id);
    }
  };

  const toggleExpandCategory = (catId: string) => {
    setSubFeedback(null);
    setRenamingSubId(null);
    setDeletingSubId(null);
    setNewSubName('');
    setExpandedCatId((prev) => (prev === catId ? null : catId));
  };

  const handleAddSubcategorySubmit = (e: React.FormEvent, catId: string) => {
    e.preventDefault();
    const trimmed = newSubName.trim();
    if (!trimmed) return;
    const exists = subcategories.some(
      (s) => s.categoryId === catId && s.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setSubFeedback('Subcategory already exists.');
      return;
    }
    const created = onAddSubcategory({ categoryId: catId, name: trimmed });
    if (created) {
      setNewSubName('');
      setSubFeedback(null);
    }
  };

  const handleStartRename = (sub: Subcategory) => {
    setDeletingSubId(null);
    setSubFeedback(null);
    setRenamingSubId(sub.id);
    setRenameSubValue(sub.name);
  };

  const handleSaveRename = (sub: Subcategory) => {
    const trimmed = renameSubValue.trim();
    if (!trimmed) {
      setSubFeedback('Subcategory name cannot be empty.');
      return;
    }
    if (trimmed.toLowerCase() === sub.name.toLowerCase()) {
      setRenamingSubId(null);
      return;
    }
    const ok = onRenameSubcategory(sub.id, trimmed);
    if (!ok) {
      setSubFeedback('A subcategory with that name already exists.');
      return;
    }
    setRenamingSubId(null);
    setSubFeedback(null);
  };

  const handleRequestDeleteSub = (sub: Subcategory) => {
    setRenamingSubId(null);
    setSubFeedback(null);
    const usageCount = subUsageCounts.get(sub.id) ?? 0;
    if (usageCount === 0) {
      onDeleteSubcategory(sub.id);
      return;
    }
    // Used by existing transactions: require safe handling choice
    setDeletingSubId(sub.id);
    setReassignSubId('');
  };

  const handleConfirmDeleteSub = (subId: string) => {
    onDeleteSubcategory(subId, reassignSubId || undefined);
    setDeletingSubId(null);
    setReassignSubId('');
  };

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(transactions, categories, subcategories, settings.currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mino-transactions-${getTodayLocalDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMessage({ text: 'CSV exported.' });
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTransactionsCsv(text, categories, subcategories);
      if (!parsed) {
        setDataMessage({ text: 'No valid transactions found in CSV.', isError: true });
        return;
      }
      onImportCsv(parsed);
      setDataMessage({
        text: `Imported ${parsed.transactions.length} transactions from CSV.`,
      });
    } catch {
      setDataMessage({ text: 'Could not read CSV file.', isError: true });
    }
  };

  const handleBackupJson = () => {
    const backup: MinoBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      categories,
      subcategories,
      transactionTemplates,
      budgetHistory,
      settings,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mino-backup-${getTodayLocalDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMessage({ text: 'Backup downloaded.' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const parsedCsv = parseTransactionsCsv(text, categories, subcategories);
        if (!parsedCsv) {
          setDataMessage({ text: 'No valid transactions found in CSV.', isError: true });
          return;
        }
        onImportCsv(parsedCsv);
        setDataMessage({
          text: `Imported ${parsedCsv.transactions.length} transactions from CSV.`,
        });
        return;
      }
      const parsed = JSON.parse(text);
      const valid = validateBackup(parsed);
      if (!valid) {
        setDataMessage({ text: 'Backup data is invalid or unsupported. Nothing was changed.', isError: true });
        return;
      }
      setPendingRestore(valid);
      setDataMessage(null);
    } catch {
      setDataMessage({ text: 'Could not read backup file.', isError: true });
    }
  };

  const visibleCategories = categories.filter((c) => c.type === catType);

  return (
    <div className="space-y-8 max-w-2xl">
      <header>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
          Settings
        </h1>
      </header>

      {/* General Preferences */}
      <section
        aria-label="Preferences"
        className="glass-surface rounded-[26px] px-5 divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]"
      >
        {/* Currency */}
        <div className="py-4 flex items-center justify-between gap-4">
          <div>
            <label
              htmlFor="currency-select"
              className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
            >
              Currency
            </label>
            <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">
              Display format for balances and entries
            </p>
          </div>
          <select
            id="currency-select"
            value={settings.currency}
            onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
            className="min-h-[44px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.09] dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-[#FFFAF8] dark:bg-[#191820]">
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>
        </div>

        {/* Monthly Budget */}
        <form onSubmit={handleBudgetSave} className="py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <label
                htmlFor="monthly-budget"
                className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
              >
                Monthly budget
              </label>
              <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">
                Target spending limit per month
              </p>
            </div>
            {budgetStatus && (
              <span className="text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0]">
                {budgetStatus}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#6D6771] dark:text-[#A29CA8]">
                {currencyMeta.symbol}
              </span>
              <input
                id="monthly-budget"
                type="number"
                inputMode="decimal"
                step={currencyMeta.decimals === 0 ? '1' : '0.01'}
                min={currencyMeta.decimals === 0 ? '1' : '0.01'}
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="No limit"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.09] dark:border-white/[0.12] text-sm tabular-nums text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
              />
            </div>
            <button
              type="submit"
              className="btn-tactile min-h-[44px] px-4 rounded-xl bg-[#E5F0FC] hover:bg-[#DCEBFA] dark:bg-[#BBD3F0]/25 dark:hover:bg-[#BBD3F0]/35 border border-[#BBD3F0]/80 dark:border-[#BBD3F0]/40 text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
            >
              Save
            </button>
          </div>
        </form>

        {/* Dark Mode Toggle */}
        <div className="py-4 flex items-center justify-between gap-4">
          <div>
            <span
              id="dark-mode-label"
              className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
            >
              Dark mode
            </span>
            <p className="text-xs text-[#6D6771] dark:text-[#A29CA8]">
              Switch between light and dark appearance
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.darkMode}
            aria-labelledby="dark-mode-label"
            onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
            className={`btn-tactile relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8] ${
              settings.darkMode
                ? 'bg-[#C9B9E8]/55 border-[#C9B9E8]/70'
                : 'bg-[#FCE8F0] border-[#EABFD0]/75'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                settings.darkMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      <section aria-label="Budget history" className="glass-surface rounded-[26px] p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]">Budget history</h2>
          <p className="mt-1 text-xs text-[#89838D] dark:text-[#A29CA8]">
            Monthly limits and actual expenses saved on this device.
          </p>
        </div>
        {budgetRows.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-4 text-[11px] text-[#6D6771] dark:text-[#A29CA8]" aria-label="Budget history chart legend">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#D88EAA]" />Expenses</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#80A9D7]" />Budget</span>
            </div>
            <div className="space-y-4" role="img" aria-label="Monthly expenses compared with saved budgets">
              {budgetChartRows.map((row) => (
                <div key={row.month} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5">
                  <span className="row-span-2 text-xs font-medium text-[#514B55] dark:text-[#D4CFD9]">
                    {new Date(`${row.month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-[#29252B]/[0.05] dark:bg-white/[0.08]">
                    <span className="block h-full rounded-full bg-[#D88EAA]" style={{ width: `${(row.expenses / budgetChartMaximum) * 100}%` }} />
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-[#29252B]/[0.05] dark:bg-white/[0.08]">
                    {row.budget !== null && (
                      <span className="block h-full rounded-full bg-[#80A9D7]" style={{ width: `${(row.budget / budgetChartMaximum) * 100}%` }} />
                    )}
                  </span>
                </div>
              ))}
            </div>
            <div className="divide-y divide-[#29252B]/[0.05] dark:divide-white/[0.07]">
              {budgetRows.map((row) => {
                const remaining = row.budget === null ? null : row.budget - row.expenses;
                return (
                  <div key={row.month} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-1">
                    <div className="min-w-[96px]">
                      <p className="text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">
                        {new Date(`${row.month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </p>
                      {row.month === getTodayLocalDate().slice(0, 7) && (
                        <span className="text-[10px] text-[#89838D] dark:text-[#A29CA8]">Current month</span>
                      )}
                    </div>
                    <div className="ml-auto grid grid-cols-3 gap-x-3 text-right tabular-nums">
                      <span><span className="block text-[10px] text-[#89838D]">Budget</span><span className="text-xs text-[#386396] dark:text-[#A9CEF7]">{row.budget === null ? 'Not saved' : formatMoney(row.budget, settings.currency)}</span></span>
                      <span><span className="block text-[10px] text-[#89838D]">Spent</span><span className="text-xs text-[#8E4865] dark:text-[#F1B8CE]">{formatMoney(row.expenses, settings.currency)}</span></span>
                      <span><span className="block text-[10px] text-[#89838D]">Remaining</span><span className={`text-xs ${remaining !== null && remaining < 0 ? 'text-[#9B3B5E] dark:text-[#F1A3BE]' : 'text-[#397760] dark:text-[#91C7AC]'}`}>{remaining === null ? '—' : formatMoney(remaining, settings.currency)}</span></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="rounded-xl bg-white/40 px-4 py-5 text-center text-xs text-[#89838D] dark:bg-white/[0.03] dark:text-[#A29CA8]">
            Budget history will appear after you set a monthly budget.
          </p>
        )}
      </section>

      {/* Manage Categories & Subcategories */}
      <section aria-label="Manage categories" className="glass-surface rounded-[26px] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]">
              Categories & subcategories
            </h2>
            <p className="text-xs text-[#89838D] dark:text-[#A29CA8]">
              Tap a category to manage its subcategories
            </p>
          </div>
          <LayoutGroup id="settings-cat-tabs">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/70 dark:bg-white/[0.05] border border-white/80 dark:border-white/[0.08] shrink-0">
              {(['expense', 'income'] as const).map((t) => {
                const active = catType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setCatType(t);
                      setExpandedCatId(null);
                      setRenamingSubId(null);
                      setDeletingSubId(null);
                      setSubFeedback(null);
                      setIconManuallyPicked(false);
                      setNewCatIcon(suggestCategoryIcon(newCatName, t));
                    }}
                    className={`relative btn-tactile min-h-[34px] px-3 rounded-lg text-xs font-medium capitalize ${
                      active
                        ? t === 'expense'
                          ? 'text-[#7A3B56] dark:text-[#F5C2D5]'
                          : 'text-[#2F5787] dark:text-[#BCD9FA]'
                        : 'text-[#6D6771] dark:text-[#A29CA8]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-cat-pill"
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute inset-0 rounded-lg ${
                          t === 'expense'
                            ? 'bg-[#FCE8F0] dark:bg-[#EABFD0]/25'
                            : 'bg-[#E5F0FC] dark:bg-[#BBD3F0]/25'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{t}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        <form onSubmit={handleAddCategory} className="space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => {
                const val = e.target.value;
                setNewCatName(val);
                if (!iconManuallyPicked) {
                  setNewCatIcon(suggestCategoryIcon(val, catType));
                }
              }}
              placeholder={`New ${catType} category`}
              maxLength={24}
              aria-label="New category name"
              className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
            />
            <button
              type="submit"
              disabled={!newCatName.trim()}
              className="btn-tactile min-h-[44px] px-4 rounded-xl bg-[#FCE8F0] hover:bg-[#F9DDE8] dark:bg-[#EABFD0]/25 border border-[#EABFD0]/75 dark:border-[#EABFD0]/40 disabled:opacity-45 text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category icon">
            {CATEGORY_ICON_OPTIONS.map((opt) => (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  setNewCatIcon(opt.name);
                  setIconManuallyPicked(true);
                }}
                aria-label={`Select ${opt.label} icon`}
                className={`btn-tactile w-9 h-9 rounded-[10px] flex items-center justify-center transition-colors border ${
                  newCatIcon === opt.name
                    ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] text-[#4B3B78] dark:text-[#F5F2F8]'
                    : 'bg-white/75 dark:bg-white/[0.05] border-white/80 dark:border-white/[0.07] text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8]'
                }`}
              >
                <CategoryIcon name={opt.name} className="w-4 h-4" />
              </button>
            ))}
          </div>
        </form>

        <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08] border-t border-[#29252B]/[0.06] dark:border-white/[0.08]">
          <AnimatePresence initial={false}>
            {visibleCategories.map((cat) => {
              const catSubs = subcategories.filter((s) => s.categoryId === cat.id);
              const isExpanded = expandedCatId === cat.id;

              return (
                <motion.div
                  key={cat.id}
                  layout="position"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="py-2"
                >
                  <div className="min-h-[44px] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpandCategory(cat.id)}
                      aria-expanded={isExpanded}
                      className="flex-1 min-h-[44px] flex items-center justify-between gap-3 text-left rounded-xl px-1 -mx-1 hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryBadge
                          icon={cat.icon}
                          type={cat.type}
                          isCustom={cat.type === 'expense' && !cat.isDefault}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm text-[#29252B] dark:text-[#F5F2F8] truncate">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-[#89838D] dark:text-[#A29CA8]">
                            {catSubs.length === 0
                              ? 'No subcategories'
                              : `${catSubs.length} ${catSubs.length === 1 ? 'subcategory' : 'subcategories'}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {cat.isDefault && <span className="text-xs text-[#89838D]">Default</span>}
                        <ChevronDown
                          className={`w-4 h-4 text-[#89838D] transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                    </button>

                    {!cat.isDefault && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        aria-label={`Delete ${cat.name} category`}
                        className="btn-tactile min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6D6771] dark:text-[#A29CA8] hover:text-[#9B3B5E] dark:hover:text-[#F1A3BE]"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Expanded Subcategories Drawer */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 ml-4 pl-3.5 pr-1.5 py-2.5 rounded-2xl glass-subtle space-y-2.5">
                          {catSubs.length === 0 ? (
                            <p className="text-xs text-[#89838D] dark:text-[#A29CA8] px-1">
                              No subcategories yet. Add one below.
                            </p>
                          ) : (
                            <div className="divide-y divide-[#29252B]/[0.05] dark:divide-white/[0.06]">
                              {catSubs.map((sub) => {
                                const isRenaming = renamingSubId === sub.id;
                                const isDeleting = deletingSubId === sub.id;
                                const usageCount = subUsageCounts.get(sub.id) ?? 0;
                                const alternatives = catSubs.filter((other) => other.id !== sub.id);

                                return (
                                  <div key={sub.id} className="py-1.5 first:pt-0 last:pb-0 space-y-2">
                                    {isRenaming ? (
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={renameSubValue}
                                          onChange={(e) => setRenameSubValue(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              handleSaveRename(sub);
                                            } else if (e.key === 'Escape') {
                                              setRenamingSubId(null);
                                              setSubFeedback(null);
                                            }
                                          }}
                                          maxLength={28}
                                          aria-label={`Rename ${sub.name}`}
                                          autoFocus
                                          className="flex-1 min-w-0 min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#1E1D26] border border-[#C9B9E8] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSaveRename(sub)}
                                          aria-label="Save subcategory name"
                                          className="min-h-[38px] min-w-[38px] rounded-lg bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 text-[#4B3B78] dark:text-[#F5F2F8] flex items-center justify-center"
                                        >
                                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRenamingSubId(null);
                                            setSubFeedback(null);
                                          }}
                                          aria-label="Cancel rename"
                                          className="min-h-[38px] min-w-[38px] rounded-lg bg-white/80 dark:bg-white/[0.05] text-[#6D6771] dark:text-[#A29CA8] flex items-center justify-center"
                                        >
                                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="min-h-[38px] flex items-center justify-between gap-2 px-1">
                                        <span className="text-[13px] text-[#29252B] dark:text-[#F5F2F8] truncate">
                                          {sub.name}
                                        </span>
                                        {sub.isDefault ? (
                                          <span className="text-[11px] text-[#89838D]">Default</span>
                                        ) : (
                                          <div className="flex items-center gap-0.5 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() => handleStartRename(sub)}
                                              aria-label={`Rename ${sub.name} subcategory`}
                                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#6D6771] dark:text-[#A29CA8] hover:text-[#4B3B78] dark:hover:text-[#D5C7F2]"
                                            >
                                              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleRequestDeleteSub(sub)}
                                              aria-label={`Delete ${sub.name} subcategory`}
                                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#6D6771] dark:text-[#A29CA8] hover:text-[#9B3B5E] dark:hover:text-[#F1A3BE]"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Safe deletion warning when subcategory is in use */}
                                    {isDeleting && (
                                      <div className="p-2.5 rounded-xl bg-[#FCE8F0]/75 dark:bg-[#EABFD0]/12 border border-[#EABFD0]/70 dark:border-[#EABFD0]/30 space-y-2">
                                        <p className="text-xs text-[#7A2948] dark:text-[#F8C4D7]">
                                          Used in {usageCount}{' '}
                                          {usageCount === 1 ? 'transaction' : 'transactions'}. Choose how to handle existing entries:
                                        </p>
                                        {alternatives.length > 0 && (
                                          <select
                                            value={reassignSubId}
                                            onChange={(e) => setReassignSubId(e.target.value)}
                                            aria-label="Handle existing transactions"
                                            className="w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#1E1D26] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-xs text-[#29252B] dark:text-[#F5F2F8] focus:outline-none"
                                          >
                                            <option value="">
                                              Clear subcategory (keep transactions)
                                            </option>
                                            {alternatives.map((alt) => (
                                              <option key={alt.id} value={alt.id}>
                                                Move transactions to "{alt.name}"
                                              </option>
                                            ))}
                                          </select>
                                        )}
                                        <div className="flex items-center justify-end gap-2">
                                          <button
                                            type="button"
                                            onClick={() => setDeletingSubId(null)}
                                            className="min-h-[36px] px-3 rounded-lg bg-white/85 dark:bg-white/[0.06] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]"
                                          >
                                            Cancel
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleConfirmDeleteSub(sub.id)}
                                            className="min-h-[36px] px-3 rounded-lg bg-[#FCE8F0] dark:bg-[#EABFD0]/30 border border-[#EABFD0] text-xs font-medium text-[#7A2948] dark:text-[#F8C4D7]"
                                          >
                                            {reassignSubId ? 'Move & delete' : 'Clear & delete'}
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {subFeedback && (
                            <p className="text-xs text-[#9B3B5E] dark:text-[#F1A3BE] px-1" role="alert">
                              {subFeedback}
                            </p>
                          )}

                          <form
                            onSubmit={(e) => handleAddSubcategorySubmit(e, cat.id)}
                            className="flex gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={newSubName}
                              onChange={(e) => {
                                setNewSubName(e.target.value);
                                if (subFeedback) setSubFeedback(null);
                              }}
                              placeholder={`Add subcategory to ${cat.name}`}
                              maxLength={28}
                              aria-label={`New subcategory for ${cat.name}`}
                              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-[#29252B]/[0.09] dark:border-white/[0.12] text-xs text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
                            />
                            <button
                              type="submit"
                              disabled={!newSubName.trim()}
                              className="min-h-[40px] px-3 rounded-xl bg-[#EEE9FA] hover:bg-[#E4DCF7] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-45 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                              Add
                            </button>
                          </form>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* Data, Export & PWA Install */}
      <section aria-label="Data management" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]">Data & App</h2>
          {dataMessage && (
            <span
              className={`text-xs font-medium ${
                dataMessage.isError
                  ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                  : 'text-[#5E4B8A] dark:text-[#CBBBF0]'
              }`}
            >
              {dataMessage.text}
            </span>
          )}
        </div>

        <div className="glass-surface rounded-[26px] px-5 divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
            className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8] disabled:opacity-45 hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
          >
            <span>Export transactions as CSV</span>
            <Download className="w-4 h-4 text-[#6D6771] dark:text-[#A29CA8]" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8] hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
          >
            <span>Import transactions from CSV</span>
            <Upload className="w-4 h-4 text-[#6D6771] dark:text-[#A29CA8]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCsvFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleBackupJson}
            className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8] hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
          >
            <span>Backup data (JSON)</span>
            <Download className="w-4 h-4 text-[#6D6771] dark:text-[#A29CA8]" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8] hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
          >
            <span>Restore data from backup</span>
            <Upload className="w-4 h-4 text-[#6D6771] dark:text-[#A29CA8]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={handleRestoreFile}
            className="hidden"
          />

          {pendingRestore && (
            <div className="my-3 rounded-2xl border border-[#EABFD0]/70 bg-[#FCE8F0]/65 p-4 dark:border-[#EABFD0]/25 dark:bg-[#EABFD0]/[0.08]" role="alertdialog" aria-labelledby="restore-confirm-title">
              <h3 id="restore-confirm-title" className="text-sm font-semibold text-[#7A2948] dark:text-[#F8C4D7]">Replace local data?</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6D6771] dark:text-[#D4CFD9]">
                This backup contains {pendingRestore.transactions.length} transactions. Restoring it replaces your current transactions, categories, shortcuts, budget history and settings.
              </p>
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setPendingRestore(null)} className="min-h-10 rounded-lg border border-[#29252B]/10 bg-white/75 px-3 text-xs font-medium text-[#514B55] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#D4CFD9]">Cancel</button>
                <button
                  type="button"
                  onClick={() => {
                    const restored = onRestoreBackup(pendingRestore);
                    setPendingRestore(null);
                    setDataMessage(restored
                      ? { text: `Restored ${pendingRestore.transactions.length} transactions.` }
                      : { text: 'Backup data is invalid. Nothing was changed.', isError: true });
                  }}
                  className="min-h-10 rounded-lg border border-[#EABFD0] bg-[#FCE8F0] px-3 text-xs font-semibold text-[#7A2948] dark:border-[#EABFD0]/35 dark:bg-[#EABFD0]/20 dark:text-[#F8C4D7]"
                >
                  Replace data
                </button>
              </div>
            </div>
          )}

          <PWAInstallButton />

          <div className="py-3">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] flex items-center justify-between text-left text-sm text-[#9B3B5E] dark:text-[#F1A3BE]"
              >
                <span>Clear all local data</span>
                <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#6D6771] dark:text-[#A29CA8]">
                  Delete transactions and shortcuts, and reset settings and budget history?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[38px] px-3 rounded-lg bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      setDataMessage({ text: 'All data cleared.' });
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-[#FCE8F0] dark:bg-[#EABFD0]/30 border border-[#EABFD0] text-[#7A2948] dark:text-[#F8C4D7] text-xs font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
