import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MinoCheckIcon,
  MinoHomeIcon,
  MinoInsightsIcon,
  MinoPlusIcon,
} from './components/MinoIcons';
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { InsightsScreen } from './components/InsightsScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsScreen } from './components/SettingsScreen';
import { TransactionModal } from './components/TransactionModal';
import { type TransactionInput, useMinoStore } from './hooks/useMinoStore';
import type { TabId, Transaction } from './types/mino';

export default function App() {
  const {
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
    summary,
    currentMonthBudget,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addCategory,
    addSubcategory,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
    upsertMonthlyBudget,
    deleteMonthlyBudget,
    addRecurringRule,
    updateRecurringRule,
    toggleRecurringRule,
    deleteRecurringRule,
    importCsvTransactions,
    updateSettings,
    restoreBackup,
    clearAllData,
  } = useMinoStore();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const openAddModal = useCallback((date?: string) => {
    setEditingTx(null);
    setModalDefaultDate(typeof date === 'string' ? date : undefined);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setModalDefaultDate(undefined);
    setModalOpen(true);
  }, []);

  const handleSaveTransaction = useCallback(
    (data: TransactionInput) => {
      if (editingTx) {
        updateTransaction(editingTx.id, data);
        showToast('Transaction updated');
      } else {
        addTransaction(data);
        showToast('Transaction saved');
      }
    },
    [editingTx, updateTransaction, addTransaction, showToast]
  );

  const handleDeleteTransaction = useCallback(
    (id: string) => {
      deleteTransaction(id);
      showToast('Transaction deleted');
    },
    [deleteTransaction, showToast]
  );

  const navigateTo = useCallback((tab: TabId) => {
    setActiveTab(tab);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh text-[#29252B] dark:text-[#F5F2F8] flex flex-col">
        {/* Unified pastel gradient backdrop across Home, History, Insights, and Settings */}
        <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none mino-canvas" />

        {/* Subtle Save / Delete Confirmation Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key="mino-toast"
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              aria-live="polite"
              className="fixed top-[calc(14px+env(safe-area-inset-top,0px))] md:top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none glass-surface rounded-full px-4 py-2 flex items-center gap-2 text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]"
            >
              <span className="w-4 h-4 rounded-full bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 flex items-center justify-center text-[#5E4B8A] dark:text-[#D5C7F2]">
                <MinoCheckIcon className="w-2.5 h-2.5" strokeWidth={2.5} />
              </span>
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop Top Header */}
        <header className="hidden md:block sticky top-0 z-30 bg-[#FFFAF8]/72 dark:bg-[#16151B]/78 backdrop-blur-xl border-b border-white/75 dark:border-white/[0.08]">
          <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('home');
              }}
              className="text-[18px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8] whitespace-nowrap shrink-0"
            >
              Mino
            </a>

            <button
              type="button"
              onClick={() => openAddModal()}
              className="btn-tactile min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/25 dark:via-[#C9B9E8]/25 dark:to-[#BBD3F0]/25 border border-[#C9B9E8]/65 dark:border-[#C9B9E8]/35 hover:brightness-[0.98] text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
            >
              <MinoPlusIcon className="w-4 h-4" strokeWidth={2} />
              Add transaction
            </button>
          </div>
        </header>

        {/* Main Content with Smooth Page Transitions */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-5 sm:px-6 pt-6 sm:pt-10 pb-[calc(112px+env(safe-area-inset-bottom,0px))]">
          <OfflineIndicator />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'home' && (
                <HomeScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  paymentMethods={paymentMethods}
                  currentMonthBudget={currentMonthBudget}
                  settings={settings}
                  summary={summary}
                  onOpenAdd={() => openAddModal()}
                  onEditTransaction={openEditModal}
                  onNavigate={navigateTo}
                />
              )}

              {activeTab === 'history' && (
                <HistoryScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  paymentMethods={paymentMethods}
                  dateFormat={settings.dateFormat}
                  currency={settings.currency}
                  onEditTransaction={openEditModal}
                  onAddOnDate={(d) => openAddModal(d)}
                  onBack={() => navigateTo('home')}
                />
              )}

              {activeTab === 'insights' && (
                <InsightsScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  budgets={budgets}
                  fallbackMonthlyBudget={settings.monthlyBudget}
                  dateFormat={settings.dateFormat}
                  currency={settings.currency}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  paymentMethods={paymentMethods}
                  budgets={budgets}
                  recurringRules={recurringRules}
                  savingsGoals={savingsGoals}
                  templates={templates}
                  debts={debts}
                  settings={settings}
                  onUpdateSettings={updateSettings}
                  onAddPaymentMethod={addPaymentMethod}
                  onRenamePaymentMethod={renamePaymentMethod}
                  onDeletePaymentMethod={deletePaymentMethod}
                  onUpsertMonthlyBudget={upsertMonthlyBudget}
                  onDeleteMonthlyBudget={deleteMonthlyBudget}
                  onAddRecurringRule={addRecurringRule}
                  onUpdateRecurringRule={updateRecurringRule}
                  onToggleRecurringRule={toggleRecurringRule}
                  onDeleteRecurringRule={deleteRecurringRule}
                  onImportCsv={importCsvTransactions}
                  onRestoreBackup={restoreBackup}
                  onClearAllData={clearAllData}
                  onBack={() => navigateTo('home')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Floating Liquid Glass Bottom Navigation Bar (Home, Add, Insights) */}
        <nav
          aria-label="Main navigation"
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(14px+env(safe-area-inset-bottom,0px))] z-40 rounded-full liquid-glass-nav p-1.5 max-w-[calc(100vw-24px)]"
        >
          <LayoutGroup id="mino-nav">
            <div className="grid grid-cols-3 items-center gap-1 sm:gap-1.5 min-w-[234px] sm:min-w-[268px]">
              {/* Home */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => navigateTo('home')}
                aria-current={activeTab === 'home' ? 'page' : undefined}
                className="relative min-h-[46px] px-3 sm:px-4 py-1.5 flex flex-col items-center justify-center gap-1 rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
              >
                {activeTab === 'home' && (
                  <motion.span
                    layoutId="mino-liquid-glass-pill"
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 36,
                      mass: 0.85,
                    }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-[#EEE9FA]/92 via-[#FCE8F0]/78 to-[#E5F0FC]/84 dark:from-[#C9B9E8]/[0.24] dark:via-[#EABFD0]/[0.15] dark:to-[#BBD3F0]/[0.2] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_1px_3px_rgba(68,52,92,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)]"
                    aria-hidden="true"
                  />
                )}
                <MinoHomeIcon
                  className={`relative z-10 w-[20px] h-[20px] transition-all duration-200 ease-out ${
                    activeTab === 'home'
                      ? 'scale-[1.03] text-[#4B3B78] dark:text-[#D5C7F2]'
                      : 'scale-100 text-[#89838D] dark:text-[#9C99A3]'
                  }`}
                  strokeWidth={1.75}
                />
                <span
                  className={`relative z-10 text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200 ease-out ${
                    activeTab === 'home'
                      ? 'font-semibold text-[#4B3B78] dark:text-[#D5C7F2]'
                      : 'font-normal text-[#6D6771] dark:text-[#9C99A3]'
                  }`}
                >
                  Home
                </span>
              </motion.button>

              {/* Center Plus / Add Action */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => openAddModal()}
                aria-label="Add transaction"
                className="min-h-[46px] px-3 sm:px-4 py-1.5 flex items-center justify-center rounded-full bg-gradient-to-br from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/28 dark:via-[#C9B9E8]/28 dark:to-[#BBD3F0]/28 border border-[#C9B9E8]/60 dark:border-[#C9B9E8]/35 text-[#4B3B78] dark:text-[#F5F2F8] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_1px_3px_rgba(68,52,92,0.08)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
              >
                <MinoPlusIcon className="w-[21px] h-[21px]" strokeWidth={2.1} />
              </motion.button>

              {/* Insights */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => navigateTo('insights')}
                aria-current={activeTab === 'insights' ? 'page' : undefined}
                className="relative min-h-[46px] px-3 sm:px-4 py-1.5 flex flex-col items-center justify-center gap-1 rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
              >
                {activeTab === 'insights' && (
                  <motion.span
                    layoutId="mino-liquid-glass-pill"
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 36,
                      mass: 0.85,
                    }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-[#EEE9FA]/92 via-[#FCE8F0]/78 to-[#E5F0FC]/84 dark:from-[#C9B9E8]/[0.24] dark:via-[#EABFD0]/[0.15] dark:to-[#BBD3F0]/[0.2] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_1px_3px_rgba(68,52,92,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)]"
                    aria-hidden="true"
                  />
                )}
                <MinoInsightsIcon
                  className={`relative z-10 w-[20px] h-[20px] transition-all duration-200 ease-out ${
                    activeTab === 'insights'
                      ? 'scale-[1.03] text-[#4B3B78] dark:text-[#D5C7F2]'
                      : 'scale-100 text-[#89838D] dark:text-[#9C99A3]'
                  }`}
                  strokeWidth={1.75}
                />
                <span
                  className={`relative z-10 text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200 ease-out ${
                    activeTab === 'insights'
                      ? 'font-semibold text-[#4B3B78] dark:text-[#D5C7F2]'
                      : 'font-normal text-[#6D6771] dark:text-[#9C99A3]'
                  }`}
                >
                  Insights
                </span>
              </motion.button>
            </div>
          </LayoutGroup>
        </nav>

        {/* Add / Edit Transaction Sheet */}
        <TransactionModal
          isOpen={modalOpen}
          editingTransaction={editingTx}
          defaultDate={modalDefaultDate}
          transactions={transactions}
          categories={categories}
          subcategories={subcategories}
          paymentMethods={paymentMethods}
          currency={settings.currency}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveTransaction}
          onDelete={handleDeleteTransaction}
          onAddCategory={addCategory}
          onAddSubcategory={addSubcategory}
        />
      </div>
    </MotionConfig>
  );
}
