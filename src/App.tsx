import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, History, Home, PieChart, Plus, Settings as SettingsIcon } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { InsightsScreen } from './components/InsightsScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsScreen } from './components/SettingsScreen';
import { TransactionModal } from './components/TransactionModal';
import { type TransactionInput, useMinoStore } from './hooks/useMinoStore';
import type { TabId, Transaction, TransactionTemplate } from './types/mino';

export default function App() {
  const {
    transactions,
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
  } = useMinoStore();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [prefillTransaction, setPrefillTransaction] = useState<Transaction | TransactionTemplate | null>(null);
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

  const openAddModal = useCallback(() => {
    setEditingTx(null);
    setPrefillTransaction(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setPrefillTransaction(null);
    setModalOpen(true);
  }, []);

  const openDuplicateDraft = useCallback((tx: Transaction) => {
    setEditingTx(null);
    setPrefillTransaction(tx);
    setModalOpen(true);
  }, []);

  const openTemplateDraft = useCallback((template: TransactionTemplate) => {
    setEditingTx(null);
    setPrefillTransaction(template);
    setModalOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setModalOpen(false);
    setEditingTx(null);
    setPrefillTransaction(null);
  }, []);

  const handleSaveTransaction = useCallback(
    (data: TransactionInput): boolean => {
      if (editingTx) {
        const updated = updateTransaction(editingTx.id, data);
        if (!updated) return false;
        showToast('Transaction updated');
      } else {
        const added = addTransaction(data);
        if (!added) return false;
        showToast('Transaction saved');
      }
      return true;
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

  const handleSaveTemplate = useCallback(
    (data: Parameters<typeof addTransactionTemplate>[0]) => {
      const template = addTransactionTemplate(data);
      if (template) showToast('Shortcut saved');
      return template !== null;
    },
    [addTransactionTemplate, showToast]
  );

  const handleDeleteTemplate = useCallback(
    (id: string) => {
      deleteTransactionTemplate(id);
      showToast('Shortcut removed');
    },
    [deleteTransactionTemplate, showToast]
  );

  const navItems: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'history', label: 'History', icon: History },
    { id: 'insights', label: 'Insights', icon: PieChart },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh text-[#29252B] dark:text-[#F5F2F8] flex flex-col">
        {/* Unified pastel gradient backdrop across Home, History, and Settings */}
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
                <Check className="w-2.5 h-2.5" strokeWidth={2.5} aria-hidden="true" />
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
              onClick={openAddModal}
              className="btn-tactile min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/25 dark:via-[#C9B9E8]/25 dark:to-[#BBD3F0]/25 border border-[#C9B9E8]/65 dark:border-[#C9B9E8]/35 hover:brightness-[0.98] text-[#29252B] dark:text-[#F5F2F8] text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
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
                  transactionTemplates={transactionTemplates}
                  categories={categories}
                  subcategories={subcategories}
                  settings={settings}
                  summary={summary}
                  onOpenAdd={openAddModal}
                  onEditTransaction={openEditModal}
                  onUseTemplate={openTemplateDraft}
                  onDeleteTemplate={handleDeleteTemplate}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'history' && (
                <HistoryScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  currency={settings.currency}
                  onEditTransaction={openEditModal}
                />
              )}

              {activeTab === 'insights' && (
                <InsightsScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  currency={settings.currency}
                  onEditTransaction={openEditModal}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsScreen
                  transactions={transactions}
                  transactionTemplates={transactionTemplates}
                  budgetHistory={budgetHistory}
                  categories={categories}
                  subcategories={subcategories}
                  settings={settings}
                  onUpdateSettings={updateSettings}
                  onAddCategory={addCategory}
                  onDeleteCategory={deleteCategory}
                  onAddSubcategory={addSubcategory}
                  onRenameSubcategory={renameSubcategory}
                  onDeleteSubcategory={deleteSubcategory}
                  onImportCsv={importCsvTransactions}
                  onRestoreBackup={restoreBackup}
                  onClearAllData={clearAllData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Floating Liquid Glass Quick-Add Button */}
        <AnimatePresence>
          {activeTab !== 'settings' && (
            <motion.button
              key="mobile-fab"
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={openAddModal}
              aria-label="Add transaction"
              className="md:hidden fixed right-5 bottom-[calc(86px+env(safe-area-inset-bottom,0px))] z-30 w-[52px] h-[52px] rounded-full liquid-glass-nav bg-gradient-to-br from-[#FCE8F0]/80 via-[#EEE9FA]/80 to-[#E5F0FC]/80 dark:from-[#EABFD0]/28 dark:via-[#C9B9E8]/28 dark:to-[#BBD3F0]/28 text-[#29252B] dark:text-[#F5F2F8] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
            >
              <Plus className="w-[22px] h-[22px]" strokeWidth={1.9} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Floating Liquid Glass Bottom Navigation Bar */}
        <nav
          aria-label="Main navigation"
          className="fixed left-1/2 bottom-[calc(14px+env(safe-area-inset-bottom,0px))] z-40 w-[calc(100vw-24px)] max-w-90 -translate-x-1/2 rounded-full liquid-glass-nav p-1.5"
        >
          <LayoutGroup id="mino-nav">
            <div className="grid w-full grid-cols-4 items-center gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className="relative min-h-11.5 min-w-0 px-1.5 py-1.5 flex flex-col items-center justify-center gap-1 rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
                  >
                    {active && (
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
                    <Icon
                      className={`relative z-10 w-[19px] h-[19px] transition-all duration-200 ease-out ${
                        active
                          ? 'scale-[1.03] text-[#4B3B78] dark:text-[#D5C7F2]'
                          : 'scale-100 text-[#89838D] dark:text-[#9C99A3]'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span
                      className={`relative z-10 text-[10.5px] leading-none tracking-tight transition-colors duration-200 ease-out ${
                        active
                          ? 'font-semibold text-[#4B3B78] dark:text-[#D5C7F2]'
                          : 'font-normal text-[#6D6771] dark:text-[#9C99A3]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>
        </nav>

        {/* Add / Edit Transaction Sheet */}
        <TransactionModal
          isOpen={modalOpen}
          editingTransaction={editingTx}
          prefillTransaction={prefillTransaction}
          categories={categories}
          subcategories={subcategories}
          currency={settings.currency}
          onClose={closeTransactionModal}
          onSave={handleSaveTransaction}
          onSaveTemplate={handleSaveTemplate}
          onDuplicate={openDuplicateDraft}
          onDelete={handleDeleteTransaction}
          onAddCategory={addCategory}
          onAddSubcategory={addSubcategory}
        />
      </div>
    </MotionConfig>
  );
}
