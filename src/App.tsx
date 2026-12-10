import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Check,
  History,
  Home,
  Landmark,
  PieChart,
} from 'lucide-react';

import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { LiquidGlassTabBar, type LiquidGlassTabItem } from '@/components/ui/liquid-glass-tab-bar';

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

import type { TabId, Transaction, TransactionType } from './types/mino';

import { setStorageUser } from './utils/storage';
import { getCurrencyMeta } from './utils/format';


function MinoLoadingScreen() {
  return (
    <div className="mino-canvas flex min-h-dvh items-center justify-center px-6 py-10">
      <div className="glass-surface flex w-full max-w-[320px] flex-col items-center rounded-3xl px-7 py-9 text-center">
        <img src="/mino-logo.png" alt="" className="mb-4 h-14 w-14 object-contain" />
        <div aria-hidden="true" className="mb-5 w-full space-y-3">
          <div className="mino-skeleton mx-auto h-3 w-28 rounded-full" />
          <div className="mino-skeleton mx-auto h-8 w-48 rounded-xl" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="mino-skeleton h-20 rounded-2xl" />
            <div className="mino-skeleton h-20 rounded-2xl" />
          </div>
          <div className="mino-skeleton h-14 rounded-2xl" />
        </div>
        <p className="text-sm font-semibold text-slate-900">Getting Mino ready</p>
        <p className="mt-1 text-xs text-slate-600">Loading your personal workspace…</p>
        <p className="sr-only" role="status" aria-live="polite">Loading Mino.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------
   Main authenticated application
--------------------------------------------- */

type ThemeMode = 'light' | 'dark' | 'system';

interface MinoAppProps {
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
  userId: string;
  userEmail: string;
  username: string;
  avatarUrl: string;
  createdAt: string;
}

function MinoApp({
  themeMode,
  onThemeModeChange,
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
    loadError: debtsLoadError,
    refreshDebts,
    addDebt,
    updateDebt,
    deleteDebt,
    addPayment,
  } = useDebtStore(userId);

  /* ---------------------------------------------
     Navigation and modal state
  --------------------------------------------- */

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [historyFilter, setHistoryFilter] = useState<{ categoryId: string; start: string; end: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [newTransactionType, setNewTransactionType] = useState<TransactionType>('expense');
  const [debtOverlayOpen, setDebtOverlayOpen] = useState(false);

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

  const openAddModal = useCallback((initialType?: TransactionType) => {
    setEditingTx(null);
    setPrefillTransaction(null);
    setNewTransactionType(initialType ?? 'expense');
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setPrefillTransaction(null);
    setNewTransactionType(tx.type);
    setModalOpen(true);
  }, []);

  const openDuplicateDraft = useCallback((tx: Transaction) => {
    setEditingTx(null);
    setPrefillTransaction(tx);
    setNewTransactionType(tx.type);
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

  const navItems = useMemo<LiquidGlassTabItem[]>(() => [
    { id: 'home', label: 'Home', icon: <Home strokeWidth={1.85} /> },
    { id: 'history', label: 'History', icon: <History strokeWidth={1.85} /> },
    { id: 'insights', label: 'Insights', icon: <PieChart strokeWidth={1.85} /> },
    { id: 'debts', label: 'Debts', icon: <Landmark strokeWidth={1.85} /> },
  ], []);

  /* ---------------------------------------------
     Render application
  --------------------------------------------- */

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex min-h-dvh flex-col overflow-x-hidden bg-transparent text-slate-900">

        {/* Background */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 -z-10 mino-canvas ${(activeTab === 'home' || activeTab === 'insights') ? 'mino-canvas--mesh' : ''}`}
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
              className="pointer-events-auto fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+12px)] z-50 flex -translate-x-1/2 items-center gap-3 rounded-full glass-surface px-4 py-2 text-xs font-medium text-slate-900 "
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--mino-field)] text-[var(--mino-accent)]  ">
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
                  className="min-h-11 min-w-[44px] rounded-full px-2 font-semibold text-[var(--mino-secondary)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] "
                >
                  Undo
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keyboard users can bypass persistent navigation and go straight to the active screen. */}
        <a
          href="#mino-main"
          className="sr-only fixed left-4 top-4 z-[70] rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg focus:not-sr-only focus:outline-2 focus:outline-offset-2 focus:outline-white"
        >
          Skip to content
        </a>

        {/* Main content */}
        <main
          id="mino-main"
          className="mx-auto min-h-0 w-full max-w-[430px] flex-1 px-4 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(7.75rem+env(safe-area-inset-bottom,0px))]"
        >
          <OfflineIndicator />

          <div
            id="mino-active-panel"
            role="region"
            aria-label={`${activeTab[0]?.toUpperCase() ?? ''}${activeTab.slice(1)} screen`}
            tabIndex={-1}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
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
                    onAddTransaction={openAddModal}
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
                    onAddTransaction={openAddModal}
                    initialFilter={historyFilter}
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
                    onNavigateToHistory={(filter) => {
                      setHistoryFilter(filter);
                      setActiveTab('history');
                    }}
                  />
                )}

                {/* Debts */}
                {activeTab === 'debts' && (
                  <DebtsScreen
                    debts={debts}
                    payments={payments}
                    currencySymbol={getCurrencyMeta(settings.currency).symbol}
                    loading={debtsLoading}
                    loadError={debtsLoadError}
                    onRetry={refreshDebts}
                    onAddDebt={addDebt}
                    onUpdateDebt={updateDebt}
                    onDeleteDebt={deleteDebt}
                    onAddPayment={addPayment}
                    onOverlayOpenChange={setDebtOverlayOpen}
                  />
                )}

                {/* Settings */}
                {activeTab === 'settings' && (
                  <SettingsScreen
                    themeMode={themeMode}
                    onThemeModeChange={onThemeModeChange}
                    transactions={transactions}
                    budgetHistory={budgetHistory}
                    categories={categories}
                    subcategories={subcategories}
                    settings={settings}
                    userId={userId}
                    userEmail={userEmail}
                    username={username}
                    avatarUrl={avatarUrl}
                    createdAt={createdAt}
                    onBack={() => setActiveTab('home')}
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
          </div>
        </main>

        {/* ---------------------------------------------
            Floating mobile navigation
        --------------------------------------------- */}

        {!modalOpen && !debtOverlayOpen && (
          <nav
            aria-label="Main navigation"
            className="fixed inset-x-3 bottom-[calc(0.625rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto w-[calc(100%-1.5rem)] max-w-[430px] px-1"
          >
            <LiquidGlassTabBar
              items={navItems}
              value={activeTab}
              onChange={(id) => {
                if (id === 'history') setHistoryFilter(null);
                setActiveTab(id as TabId);
              }}
              centerAction={() => openAddModal()}
              className="mino-tabbar-surface"
            />
          </nav>
        )}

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
          transactions={transactions}
          initialType={newTransactionType}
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
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
  userId: string;
  userEmail: string;
  username: string;
  avatarUrl: string;
  createdAt: string;
}

function AuthenticatedGate({
  themeMode,
  onThemeModeChange,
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
    return <MinoLoadingScreen />;
  }

  return (
    <MinoApp
      themeMode={themeMode}
      onThemeModeChange={onThemeModeChange}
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
  const { user, loading, authEvent } = useAuth();
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const stored = window.localStorage.getItem('mino-theme-mode-v1');
      return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    } catch { return 'system'; }
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark = themeMode === 'dark' || (themeMode === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (themeMeta) themeMeta.content = dark ? '#09090B' : '#FAFAFA';
    };
    applyTheme();
    if (themeMode === 'system') media.addEventListener('change', applyTheme);
    try { window.localStorage.setItem('mino-theme-mode-v1', themeMode); } catch { /* storage may be unavailable */ }
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);


  if (loading) {
    return <MinoLoadingScreen />;
  }

  // Supabase emits PASSWORD_RECOVERY after the email link is opened.
  if (authEvent === 'PASSWORD_RECOVERY') {
    return <AuthScreen passwordRecovery />;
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
      themeMode={themeMode}
      onThemeModeChange={setThemeMode}
      userId={user.id}
      userEmail={userEmail}
      username={username}
      avatarUrl={avatarUrl}
      createdAt={createdAt}
    />
  );
}