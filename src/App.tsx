import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Check,
  History,
  Home,
  PieChart,
  Plus,
  Settings as SettingsIcon,
} from 'lucide-react';

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  MotionConfig,
} from 'motion/react';

import { AuthScreen } from './components/auth/AuthScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { InsightsScreen } from './components/InsightsScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsScreen } from './components/SettingsScreen';
import { DebtsScreen } from './components/DebtsScreen';
import { TransactionModal } from './components/TransactionModal';

import { useAuth } from './hooks/useAuth';
import { useDebtStore } from './hooks/useDebtStore';

import {
  type TransactionInput,
  useMinoStore,
} from './hooks/useMinoStore';

import type { TabId, Transaction } from './types/mino';

import { setStorageUser } from './utils/storage';
import { getCurrencyMeta } from './utils/format';

/* ---------------------------------------------
   Main authenticated application
--------------------------------------------- */

interface MinoAppProps {
  userId: string;
  userEmail: string;
  username: string;
  avatarUrl: string;
  createdAt: string;
}

function MinoApp({
  userId,
  userEmail,
  username,
  avatarUrl,
  createdAt,
}: MinoAppProps) {
  /* ---------------------------------------------
     Transaction and settings store
  --------------------------------------------- */

  const {
    transactions,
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
  } = useMinoStore(userId);

  /* ---------------------------------------------
     Debt store
  --------------------------------------------- */

  const {
    debts,
    payments,
    loading: debtsLoading,
    addDebt,
    updateDebt,
    deleteDebt,
    addPayment,
  } = useDebtStore(userId);

  /* ---------------------------------------------
     Navigation and modal state
  --------------------------------------------- */

  const [activeTab, setActiveTab] = useState<TabId>('home');

  const [modalOpen, setModalOpen] = useState(false);

  const [editingTx, setEditingTx] =
    useState<Transaction | null>(null);

  const [prefillTransaction, setPrefillTransaction] =
    useState<Transaction | null>(null);

  /* ---------------------------------------------
     Toast state
  --------------------------------------------- */

  const [toastMessage, setToastMessage] =
    useState<string | null>(null);
  const [toastAction, setToastAction] =
    useState<(() => void) | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, action?: () => void) => {
    setToastMessage(message);
    setToastAction(action ?? null);

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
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

  /* ---------------------------------------------
     Transaction modal handlers
  --------------------------------------------- */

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

  const closeTransactionModal = useCallback(() => {
    setModalOpen(false);
    setEditingTx(null);
    setPrefillTransaction(null);
  }, []);

  /* ---------------------------------------------
     Save transaction
  --------------------------------------------- */

  const handleSaveTransaction = useCallback(
    (data: TransactionInput): boolean => {
      if (editingTx) {
        const updated = updateTransaction(editingTx.id, data);

        if (!updated) return false;

        showToast('Transaction updated');
      } else {
        const added = addTransaction(data);

        if (!added) return false;

        showToast('Saved', () => {
          deleteTransaction(added.id);
          showToast('Transaction undone');
        });
      }

      return true;
    },
    [
      editingTx,
      updateTransaction,
      addTransaction,
      deleteTransaction,
      showToast,
    ]
  );

  /* ---------------------------------------------
     Delete transaction
  --------------------------------------------- */

  const handleDeleteTransaction = useCallback(
    (id: string) => {
      const deleted = transactions.find((item) => item.id === id);
      if (!deleted) return;
      deleteTransaction(id);
      showToast('Deleted', () => {
        restoreTransaction(deleted);
        showToast('Transaction restored');
      });
    },
    [transactions, deleteTransaction, restoreTransaction, showToast]
  );

  /* ---------------------------------------------
     Navigation items
  --------------------------------------------- */

  const navItems: {
    id: TabId;
    label: string;
    icon: typeof Home;
  }[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
    },
    {
      id: 'history',
      label: 'History',
      icon: History,
    },
    {
      id: 'insights',
      label: 'Insights',
      icon: PieChart,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: SettingsIcon,
    },
  ];

  /* ---------------------------------------------
     Render application
  --------------------------------------------- */

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh flex-col overflow-x-hidden text-[#29252B] dark:text-[#F5F2F8]">

        {/* Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 mino-canvas"
        />

        {/* Toast notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key="mino-toast"
              initial={{
                opacity: 0,
                y: -12,
                scale: 0.96,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: -8,
                scale: 0.96,
              }}
              transition={{
                duration: 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
              role="status"
              aria-live="polite"
              className="pointer-events-auto fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+12px)] z-50 flex -translate-x-1/2 items-center gap-3 rounded-full glass-surface px-4 py-2 text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#EEE9FA] text-[#5E4B8A] dark:bg-[#C9B9E8]/25 dark:text-[#D5C7F2]">
                <Check
                  className="h-2.5 w-2.5"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
              </span>

              <span>{toastMessage}</span>
              {toastAction && (
                <button
                  type="button"
                  onClick={() => {
                    const action = toastAction;
                    if (!action) return;
                    setToastMessage(null);
                    setToastAction(null);
                    if (toastTimerRef.current !== null) {
                      window.clearTimeout(toastTimerRef.current);
                      toastTimerRef.current = null;
                    }
                    action();
                  }}
                  className="min-h-[32px] min-w-[44px] rounded-full px-2 font-semibold text-[#5E4B8A] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:text-[#D5C7F2]"
                >
                  Undo
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop application navigation */}
        <header className="relative z-20 hidden border-b border-black/[0.06] bg-white/55 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#191820]/55 md:block">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-8 py-3.5">
            <button type="button" onClick={() => setActiveTab('home')} className="text-lg font-semibold tracking-[-0.04em] text-[#29252B] dark:text-[#F5F2F8]" aria-label="Mino home">mino<span className="text-[#A99ACD]">.</span></button>
            <nav aria-label="Desktop navigation" className="flex items-center gap-1">
              {[
                { id: 'home' as const, label: 'Home' },
                { id: 'history' as const, label: 'History' },
                { id: 'insights' as const, label: 'Insights' },
                { id: 'debts' as const, label: 'Debts' },
                { id: 'settings' as const, label: 'Settings' },
              ].map((item) => (
                <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} aria-current={activeTab === item.id ? 'page' : undefined} className={`min-h-10 rounded-lg px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A99ACD] ${activeTab === item.id ? 'bg-black/[0.045] text-[#29252B] dark:bg-white/[0.08] dark:text-white' : 'text-[#77717F] hover:bg-black/[0.03] dark:text-[#A29CA8] dark:hover:bg-white/[0.04]'}`}>
                  {item.label}
                </button>
              ))}
            </nav>
            <button type="button" onClick={openAddModal} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#29252B] px-4 text-xs font-semibold text-white transition hover:bg-[#433D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A99ACD] dark:bg-white dark:text-[#24212D] dark:hover:bg-[#E8E4EC]">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add transaction
            </button>
          </div>
        </header>

        {/* Main content */}
        <main
          className={`mx-auto min-h-0 w-full flex-1 pt-[calc(env(safe-area-inset-top,0px)+16px)] md:pt-8 ${
            activeTab === 'settings'
              ? 'max-w-5xl px-4 md:px-8 pb-0'
              : `max-w-[430px] px-4 ${activeTab === 'insights' || activeTab === 'debts' ? 'pb-0' : 'pb-[calc(112px+env(safe-area-inset-bottom,0px))]'}`
          }`}
        >
          <OfflineIndicator />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{
                opacity: 0,
                y: 6,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -4,
              }}
              transition={{
                duration: 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
            >

              {/* Home */}
              {activeTab === 'home' && (
                <HomeScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  settings={settings}
                  summary={summary}
                  debts={debts}
                  username={username}
                  onEditTransaction={openEditModal}
                  onNavigate={setActiveTab}
                />
              )}

              {/* History */}
              {activeTab === 'history' && (
                <HistoryScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  currency={settings.currency}
                  onEditTransaction={openEditModal}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}

              {/* Insights */}
              {activeTab === 'insights' && (
                <InsightsScreen
                  transactions={transactions}
                  categories={categories}
                  subcategories={subcategories}
                  currency={settings.currency}
                  onEditTransaction={openEditModal}
                  onAddTransaction={openAddModal}

                  debts={debts}
                  debtsLoading={debtsLoading}
                  onNavigate={() => setActiveTab('debts')}
                />
              )}

              {/* Debts */}
              {activeTab === 'debts' && (
                <DebtsScreen
                  debts={debts}
                  payments={payments}
                  currencySymbol={getCurrencyMeta(settings.currency).symbol}
                  loading={debtsLoading}
                  onBack={() => setActiveTab('home')}
                  onAddDebt={addDebt}
                  onUpdateDebt={updateDebt}
                  onDeleteDebt={deleteDebt}
                  onAddPayment={addPayment}
                />
              )}

              {/* Settings */}
              {activeTab === 'settings' && (
                <SettingsScreen
                  transactions={transactions}
                  budgetHistory={budgetHistory}
                  categories={categories}
                  subcategories={subcategories}
                  settings={settings}

                  // Authenticated profile.
                  userId={userId}
                  userEmail={userEmail}
                  username={username}
                  avatarUrl={avatarUrl}
                  createdAt={createdAt}

                  // Settings.
                  onUpdateSettings={updateSettings}

                  // Categories.
                  onAddCategory={addCategory}
                  onDeleteCategory={deleteCategory}
                  onAddSubcategory={addSubcategory}
                  onRenameSubcategory={renameSubcategory}
                  onDeleteSubcategory={deleteSubcategory}

                  // Data management.
                  onImportCsv={importCsvTransactions}
                  onRestoreBackup={restoreBackup}
                  onClearAllData={clearAllData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* ---------------------------------------------
            Floating bottom navigation
        --------------------------------------------- */}

        <nav
          aria-label="Main navigation"
          className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-30 mx-auto w-auto max-w-[410px] rounded-full liquid-glass-nav p-1.5 md:hidden"
        >
          <LayoutGroup id="mino-nav">
            <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_64px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-0.5">

              {/* Home and History */}
              {navItems.slice(0, 2).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;

                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={{
                      duration: 0.14,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className="relative flex min-h-[46px] min-w-0 select-none flex-col items-center justify-center gap-1 rounded-full px-0.5 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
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
                        className="absolute inset-0 rounded-full bg-linear-to-br from-[#EEE9FA]/92 via-[#FCE8F0]/78 to-[#E5F0FC]/84 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_1px_3px_rgba(68,52,92,0.06)] dark:from-[#C9B9E8]/24 dark:via-[#EABFD0]/15 dark:to-[#BBD3F0]/20 dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)]"
                        aria-hidden="true"
                      />
                    )}

                    <Icon
                      className={`relative z-10 h-[19px] w-[19px] transition-all duration-200 ease-out ${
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

              {/* Center add transaction button */}
              <motion.button
                type="button"
                aria-label="Add transaction"
                onClick={openAddModal}
                whileTap={{
                  scale: 0.92,
                  y: -2,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 460,
                  damping: 26,
                  mass: 0.72,
                }}
                className="relative z-20 mx-auto flex h-[60px] w-[60px] -translate-y-2 items-center justify-center rounded-full border border-white/90 bg-linear-to-br from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] text-[#4B3B78] shadow-[0_8px_18px_-8px_rgba(68,52,92,0.3),inset_0_1px_1px_rgba(255,255,255,0.98)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8] dark:border-white/25 dark:from-[#EABFD0]/40 dark:via-[#C9B9E8]/38 dark:to-[#BBD3F0]/38 dark:text-[#F5F2F8] dark:shadow-[0_8px_18px_-8px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]"
              >
                <Plus
                  className="h-6 w-6"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </motion.button>

              {/* Insights and Settings */}
              {navItems.slice(2).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;

                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={{
                      duration: 0.14,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className="relative flex min-h-[46px] min-w-0 select-none flex-col items-center justify-center gap-1 rounded-full px-0.5 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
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
                        className="absolute inset-0 rounded-full bg-linear-to-br from-[#EEE9FA]/92 via-[#FCE8F0]/78 to-[#E5F0FC]/84 dark:from-[#C9B9E8]/24 dark:via-[#EABFD0]/15 dark:to-[#BBD3F0]/20"
                        aria-hidden="true"
                      />
                    )}

                    <Icon
                      className={`relative z-10 h-[19px] w-[19px] transition-colors duration-200 ${
                        active
                          ? 'text-[#4B3B78] dark:text-[#D5C7F2]'
                          : 'text-[#89838D] dark:text-[#9C99A3]'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />

                    <span
                      className={`relative z-10 text-[10px] leading-none ${
                        active
                          ? 'font-semibold text-[#4B3B78] dark:text-[#D5C7F2]'
                          : 'text-[#6D6771] dark:text-[#9C99A3]'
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

        {/* ---------------------------------------------
            Transaction modal
        --------------------------------------------- */}

        <TransactionModal
          isOpen={modalOpen}
          editingTransaction={editingTx}
          prefillTransaction={prefillTransaction}
          categories={categories}
          subcategories={subcategories}
          currency={settings.currency}
          onClose={closeTransactionModal}
          onSave={handleSaveTransaction}
          onDuplicate={openDuplicateDraft}
          onDelete={handleDeleteTransaction}
          onAddCategory={addCategory}
          onAddSubcategory={addSubcategory}
        />
      </div>
    </MotionConfig>
  );
}

/* ---------------------------------------------
   Authenticated user gate
--------------------------------------------- */

interface AuthenticatedGateProps {
  userId: string;
  userEmail: string;
  username: string;
  avatarUrl: string;
  createdAt: string;
}

function AuthenticatedGate({
  userId,
  userEmail,
  username,
  avatarUrl,
  createdAt,
}: AuthenticatedGateProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStorageUser(userId);
    setReady(true);

    return () => {
      setStorageUser(null);
    };
  }, [userId]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading Mino...
      </div>
    );
  }

  return (
    <MinoApp
      userId={userId}
      userEmail={userEmail}
      username={username}
      avatarUrl={avatarUrl}
      createdAt={createdAt}
    />
  );
}

/* ---------------------------------------------
   App entry point
--------------------------------------------- */

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading Mino...
      </div>
    );
  }

  // The authentication screen handles sign-in/sign-up.
  // useAuth observes the Supabase authentication state.
  if (!user) {
    return <AuthScreen />;
  }

  const userEmail = user.email ?? '';

  // Prefer display_name but support older username metadata.
  const displayName =
    typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name
      : '';

  const existingUsername =
    typeof user.user_metadata?.username === 'string'
      ? user.user_metadata.username
      : '';

  const username = displayName || existingUsername;

  // Public avatar URL saved in Supabase user metadata.
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : '';

  const createdAt = user.created_at ?? '';

  return (
    <AuthenticatedGate
      key={user.id}
      userId={user.id}
      userEmail={userEmail}
      username={username}
      avatarUrl={avatarUrl}
      createdAt={createdAt}
    />
  );
}