import React, { useRef, useState } from 'react';
import {
  MinoArrowLeftIcon,
  MinoDownloadIcon,
  MinoTrashIcon,
  MinoUploadIcon,
} from './MinoIcons';
import { CURRENCIES } from '../data/defaults';
import type {
  Category,
  CurrencyCode,
  DebtItem,
  MinoBackup,
  MinoSettings,
  MonthlyBudget,
  PaymentMethodItem,
  RecurringTransaction,
  SavingsGoal,
  Subcategory,
  Transaction,
  TransactionTemplate,
} from '../types/mino';
import type { RecurringInput } from '../hooks/useMinoStore';
import {
  buildTransactionsCsv,
  getTodayLocalDate,
  parseTransactionsCsv,
} from '../utils/format';
import { validateBackup } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';
import {
  BudgetManagerSection,
  PaymentMethodsSection,
  RecurringManagerSection,
} from './SettingsFinanceSections';
import { UserProfileSection } from './UserProfileSection';

interface SettingsScreenProps {
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentMethods: PaymentMethodItem[];
  budgets: MonthlyBudget[];
  recurringRules: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  templates: TransactionTemplate[];
  debts: DebtItem[];
  settings: MinoSettings;
  onUpdateSettings: (partial: Partial<MinoSettings>) => void;
  onAddPaymentMethod: (label: string) => PaymentMethodItem | null;
  onRenamePaymentMethod: (id: string, label: string) => boolean;
  onDeletePaymentMethod: (id: string) => void;
  onUpsertMonthlyBudget: (
    month: string,
    overallLimit: number | null,
    categoryLimits?: Record<string, number>,
    alsoSetAsDefault?: boolean
  ) => void;
  onDeleteMonthlyBudget: (month: string) => void;
  onAddRecurringRule: (input: RecurringInput) => RecurringTransaction;
  onUpdateRecurringRule: (id: string, updates: RecurringInput) => void;
  onToggleRecurringRule: (id: string) => void;
  onDeleteRecurringRule: (id: string) => void;
  onImportCsv: (payload: {
    transactions: Transaction[];
    newCategories: Category[];
    newSubcategories: Subcategory[];
  }) => void;
  onRestoreBackup: (backup: MinoBackup) => void;
  onClearAllData: () => void;
  onBack?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  transactions,
  categories,
  subcategories,
  paymentMethods,
  budgets,
  recurringRules,
  savingsGoals,
  templates,
  debts,
  settings,
  onUpdateSettings,
  onAddPaymentMethod,
  onRenamePaymentMethod,
  onDeletePaymentMethod,
  onUpsertMonthlyBudget,
  onDeleteMonthlyBudget,
  onAddRecurringRule,
  onUpdateRecurringRule,
  onToggleRecurringRule,
  onDeleteRecurringRule,
  onImportCsv,
  onRestoreBackup,
  onClearAllData,
  onBack,
}) => {
  const [dataMessage, setDataMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<MinoBackup | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(
      transactions,
      categories,
      subcategories,
      settings.currency,
      paymentMethods
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mino-transactions-${getTodayLocalDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMessage({ text: 'CSV exported.' });
  };

  const handleBackupJson = () => {
    const backup: MinoBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      categories,
      subcategories,
      paymentMethods,
      budgets,
      recurringTransactions: recurringRules,
      savingsGoals,
      templates,
      debts,
      settings,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mino-backup-${getTodayLocalDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMessage({ text: 'Backup saved.' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const parsedCsv = parseTransactionsCsv(text, categories, subcategories, paymentMethods);
        if (!parsedCsv) {
          setDataMessage({ text: 'Invalid CSV.', isError: true });
          return;
        }
        onImportCsv(parsedCsv);
        setDataMessage({ text: `Imported ${parsedCsv.transactions.length} items.` });
        return;
      }
      const parsed = JSON.parse(text);
      const valid = validateBackup(parsed);
      if (!valid) {
        setDataMessage({ text: 'Invalid backup file.', isError: true });
        return;
      }
      setPendingRestore(valid);
      setDataMessage(null);
    } catch {
      setDataMessage({ text: 'Could not read file.', isError: true });
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <header className="flex items-center gap-2 px-1">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="btn-tactile min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-white/60 dark:hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
          >
            <MinoArrowLeftIcon className="w-5 h-5" strokeWidth={1.75} />
          </button>
        )}
        <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">
          Settings
        </h1>
      </header>

      {/* User Profile */}
      <UserProfileSection
        profile={settings.profile}
        onUpdateProfile={(profile) => onUpdateSettings({ profile })}
      />

      {/* Preferences */}
      <section aria-label="Preferences" className="glass-surface rounded-[26px] px-5 divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]">
        <div className="py-4 flex items-center justify-between gap-4">
          <label
            htmlFor="currency-select"
            className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
          >
            Currency
          </label>
          <select
            id="currency-select"
            value={settings.currency}
            onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
            className="min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.09] dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-[#FFFAF8] dark:bg-[#191820]">
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Monthly Budget */}
      <BudgetManagerSection
        transactions={transactions}
        categories={categories}
        budgets={budgets}
        fallbackMonthlyBudget={settings.monthlyBudget}
        currency={settings.currency}
        dateFormat={settings.dateFormat}
        onUpsertMonthlyBudget={onUpsertMonthlyBudget}
        onDeleteMonthlyBudget={onDeleteMonthlyBudget}
      />

      {/* Recurring */}
      <RecurringManagerSection
        recurringRules={recurringRules}
        categories={categories}
        subcategories={subcategories}
        paymentMethods={paymentMethods}
        currency={settings.currency}
        dateFormat={settings.dateFormat}
        onAddRule={onAddRecurringRule}
        onUpdateRule={onUpdateRecurringRule}
        onToggleRule={onToggleRecurringRule}
        onDeleteRule={onDeleteRecurringRule}
      />

      {/* Payment Methods */}
      <PaymentMethodsSection
        paymentMethods={paymentMethods}
        onAddMethod={onAddPaymentMethod}
        onRenameMethod={onRenamePaymentMethod}
        onDeleteMethod={onDeletePaymentMethod}
      />

      {/* Data */}
      <section aria-label="Data" className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold tracking-wide text-[#89838D] dark:text-[#A29CA8]">
            Data
          </h2>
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
            className="w-full min-h-[50px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8] disabled:opacity-45"
          >
            <span>Export CSV</span>
            <MinoDownloadIcon className="w-4 h-4 text-[#6D6771]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={handleBackupJson}
            className="w-full min-h-[50px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8]"
          >
            <span>Backup (JSON)</span>
            <MinoDownloadIcon className="w-4 h-4 text-[#6D6771]" strokeWidth={1.75} />
          </button>

          <div className="py-1">
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="w-full min-h-[50px] py-3 flex items-center justify-between text-left text-sm text-[#29252B] dark:text-[#F5F2F8]"
            >
              <span>Restore backup</span>
              <MinoUploadIcon className="w-4 h-4 text-[#6D6771]" strokeWidth={1.75} />
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleRestoreFile}
              className="hidden"
            />

            {pendingRestore && (
              <div className="mb-3 p-3 rounded-xl bg-[#EEE9FA]/80 dark:bg-[#C9B9E8]/18 border border-[#C9B9E8]/70 flex items-center justify-between gap-2">
                <span className="text-xs text-[#29252B] dark:text-[#F5F2F8]">
                  Restore {pendingRestore.transactions.length} transactions?
                </span>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="min-h-[34px] px-3 rounded-lg bg-white/85 dark:bg-white/[0.06] text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreBackup(pendingRestore);
                      setDataMessage({ text: 'Restored.' });
                      setPendingRestore(null);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-[#EEE9FA] dark:bg-[#C9B9E8]/30 border border-[#C9B9E8] text-xs font-semibold text-[#3F3163] dark:text-[#F5F2F8]"
                  >
                    Restore
                  </button>
                </div>
              </div>
            )}
          </div>

          <PWAInstallButton />

          <div className="py-2.5">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] flex items-center justify-between text-left text-sm text-[#9B3B5E] dark:text-[#F1A3BE]"
              >
                <span>Clear all data</span>
                <MinoTrashIcon className="w-4 h-4" strokeWidth={1.75} />
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#6D6771] dark:text-[#A29CA8]">
                  Delete everything?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[36px] px-3 rounded-lg bg-white/80 dark:bg-white/[0.05] border border-[#29252B]/[0.1] text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      setDataMessage({ text: 'Cleared.' });
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-[#FCE8F0] dark:bg-[#EABFD0]/30 border border-[#EABFD0] text-[#7A2948] dark:text-[#F8C4D7] text-xs font-medium"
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
