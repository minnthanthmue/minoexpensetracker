import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import {
  CalendarDays,
  Camera,
  ChevronsUpDown,
  Coins,
  Database,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  LockKeyhole,
  LogOut,
  Moon,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Tag,
  Target,
  Upload,
  UserRound,
  X,
} from 'lucide-react';

import {
  AnimatePresence,
  LayoutGroup,
  motion,
} from 'motion/react';

import { supabase } from '../lib/supabase';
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

/* ---------------------------------------------
   Types
--------------------------------------------- */

interface SettingsScreenProps {
  transactions: Transaction[];
  budgetHistory: MonthlyBudgetRecord[];
  categories: Category[];
  subcategories: Subcategory[];
  settings: MinoSettings;

  userId: string;
  userEmail: string;
  username: string;
  avatarUrl: string;
  createdAt: string;

  onUpdateSettings: (partial: Partial<MinoSettings>) => void;

  onAddCategory: (input: {
    name: string;
    type: TransactionType;
    icon: CategoryIconName;
  }) => Category | null;

  onDeleteCategory: (id: string) => void;

  onAddSubcategory: (input: {
    categoryId: string;
    name: string;
  }) => Subcategory | null;

  onRenameSubcategory: (id: string, name: string) => boolean;

  onDeleteSubcategory: (
    id: string,
    reassignToSubcategoryId?: string
  ) => void;

  onImportCsv: (payload: {
    transactions: Transaction[];
    newCategories: Category[];
    newSubcategories: Subcategory[];
  }) => void;

  onRestoreBackup: (backup: MinoBackup) => boolean;
  onClearAllData: () => void;
}

/* ---------------------------------------------
   Shared styles
--------------------------------------------- */

const sectionTitleClass =
  'text-sm font-semibold text-[#29252B] dark:text-[#F5F2F8]';

const helperTextClass =
  'text-xs text-[#89838D] dark:text-[#A29CA8]';

const inputClass =
  'min-h-[44px] w-full rounded-xl border border-[#29252B]/[0.09] bg-white/80 px-3 text-sm text-[#29252B] outline-none transition-colors placeholder:text-[#A29CA8] focus:border-[#C9B9E8] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-[#F5F2F8] dark:placeholder:text-[#77717F]';

const secondaryButtonClass =
  'min-h-[38px] rounded-lg px-3 text-xs font-medium text-[#6D6771] transition-colors hover:bg-white/60 dark:text-[#A29CA8] dark:hover:bg-white/[0.05]';

/* ---------------------------------------------
   Settings screen
--------------------------------------------- */

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  transactions,
  budgetHistory,
  categories,
  subcategories,
  settings,

  userId,
  userEmail,
  username,
  avatarUrl,
  createdAt,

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
  /* ---------------------------------------------
     Expandable sections
  --------------------------------------------- */

  const [showAccountDetails, setShowAccountDetails] = useState(false);
  const [showBudgetHistory, setShowBudgetHistory] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [showDataTools, setShowDataTools] = useState(false);

  /* ---------------------------------------------
     Financial preferences
  --------------------------------------------- */

  const [budgetInput, setBudgetInput] = useState(
    settings.monthlyBudget === null
      ? ''
      : String(settings.monthlyBudget)
  );

  const [budgetStatus, setBudgetStatus] = useState<string | null>(null);

  const budgetTimerRef = useRef<number | null>(null);

  const currencyMeta = getCurrencyMeta(settings.currency);

  /* ---------------------------------------------
     Category management
  --------------------------------------------- */

  const [catType, setCatType] = useState<TransactionType>('expense');

  const [newCatName, setNewCatName] = useState('');

  const [newCatIcon, setNewCatIcon] =
    useState<CategoryIconName>('tag');

  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);

  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  const [newSubName, setNewSubName] = useState('');

  const [subFeedback, setSubFeedback] = useState<string | null>(null);

  const [renamingSubId, setRenamingSubId] = useState<string | null>(null);

  const [renameSubValue, setRenameSubValue] = useState('');

  const [deletingSubId, setDeletingSubId] = useState<string | null>(null);

  const [reassignSubId, setReassignSubId] = useState('');

  /* ---------------------------------------------
     Data management
  --------------------------------------------- */

  const [dataMessage, setDataMessage] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  const [pendingRestore, setPendingRestore] =
    useState<MinoBackup | null>(null);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  /* ---------------------------------------------
     Profile state
  --------------------------------------------- */

  const [usernameInput, setUsernameInput] = useState(username);

  const [savedUsername, setSavedUsername] = useState(username);

  const [emailInput, setEmailInput] = useState(userEmail);

  const [passwordInput, setPasswordInput] = useState('');

  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

  const [profileLoading, setProfileLoading] = useState(false);

  const [avatarLoading, setAvatarLoading] = useState(false);

  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(avatarUrl);

  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const [profileMessage, setProfileMessage] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const [showEmailForm, setShowEmailForm] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [activeEditSheet, setActiveEditSheet] = useState<'name' | 'budget' | null>(null);

  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const [accountCopied, setAccountCopied] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const copyTimerRef = useRef<number | null>(null);

  const profileBusy = profileLoading || avatarLoading;

  /* ---------------------------------------------
     Synchronize updated props
  --------------------------------------------- */

  useEffect(() => {
    setBudgetInput(
      settings.monthlyBudget === null
        ? ''
        : String(settings.monthlyBudget)
    );
  }, [settings.monthlyBudget]);

  useEffect(() => {
    setUsernameInput(username);
    setSavedUsername(username);
  }, [username]);

  useEffect(() => {
    setEmailInput(userEmail);
  }, [userEmail]);

  useEffect(() => {
    setAvatarPreviewUrl(avatarUrl);
    setAvatarLoadFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    if (!activeEditSheet) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveEditSheet(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeEditSheet]);

  useEffect(() => {
    return () => {
      if (budgetTimerRef.current !== null) {
        window.clearTimeout(budgetTimerRef.current);
      }

      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  /* ---------------------------------------------
     Feedback helpers
  --------------------------------------------- */

  const showBudgetFeedback = (message: string) => {
    if (budgetTimerRef.current !== null) {
      window.clearTimeout(budgetTimerRef.current);
    }

    setBudgetStatus(message);

    budgetTimerRef.current = window.setTimeout(() => {
      setBudgetStatus(null);
      budgetTimerRef.current = null;
    }, 2000);
  };

  /* ---------------------------------------------
     Save display name
  --------------------------------------------- */

  const handleSaveUsername = async (e?: React.FormEvent): Promise<boolean> => {
    e?.preventDefault();

    if (profileBusy) return false;

    const trimmed = usernameInput.trim();

    if (!trimmed) {
      setProfileMessage({
        text: 'Display name cannot be empty.',
        isError: true,
      });
      return false;
    }

    if (trimmed.length > 30) {
      setProfileMessage({
        text: 'Display name must be 30 characters or fewer.',
        isError: true,
      });
      return false;
    }

    setProfileLoading(true);
    setProfileMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          display_name: trimmed,
          username: trimmed,
        },
      });

      if (error) throw error;

      setSavedUsername(trimmed);

      setProfileMessage({
        text: 'Display name updated successfully.',
      });
      return true;
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not update display name.',
        isError: true,
      });
      return false;
    } finally {
      setProfileLoading(false);
    }
  };

  /* ---------------------------------------------
     Upload profile photo
  --------------------------------------------- */

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    // Allow selecting the same file again later.
    e.target.value = '';

    if (!file || profileBusy) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      setProfileMessage({
        text: 'Please choose a JPG, PNG, or WebP image.',
        isError: true,
      });
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      setProfileMessage({
        text: 'Profile photos must be 5 MB or smaller.',
        isError: true,
      });
      return;
    }

    const avatarPath = `${userId}/avatar`;

    setAvatarLoading(true);
    setProfileMessage(null);

    try {
      // Upload or replace the user's avatar.
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(avatarPath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      // Obtain the public URL.
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(avatarPath);

      // Refresh browser image caches.
      const nextAvatarUrl =
        `${data.publicUrl}?v=${Date.now()}`;

      // Save the URL in authenticated user metadata.
      const { error: metadataError } =
        await supabase.auth.updateUser({
          data: {
            avatar_url: nextAvatarUrl,
          },
        });

      if (metadataError) {
        throw new Error(
          `Image uploaded, but profile update failed: ${metadataError.message}`
        );
      }

      setAvatarPreviewUrl(nextAvatarUrl);
      setAvatarLoadFailed(false);

      setProfileMessage({
        text: 'Profile photo updated successfully.',
      });
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not upload profile photo.',
        isError: true,
      });
    } finally {
      setAvatarLoading(false);
    }
  };

  /* ---------------------------------------------
     Remove profile photo
  --------------------------------------------- */

  const handleRemoveAvatar = async () => {
    if (!avatarPreviewUrl || profileBusy) return;

    setAvatarLoading(true);
    setProfileMessage(null);

    try {
      // First remove the avatar URL from user metadata.
      const { error: metadataError } =
        await supabase.auth.updateUser({
          data: {
            avatar_url: null,
          },
        });

      if (metadataError) throw metadataError;

      // Update the local preview immediately.
      setAvatarPreviewUrl('');
      setAvatarLoadFailed(false);

      // Then delete the stored image.
      const { error: removeError } = await supabase.storage
        .from('avatars')
        .remove([`${userId}/avatar`]);

      if (removeError) {
        setProfileMessage({
          text: 'Photo removed from your profile, but storage cleanup failed.',
          isError: true,
        });
        return;
      }

      setProfileMessage({
        text: 'Profile photo removed successfully.',
      });
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not remove profile photo.',
        isError: true,
      });
    } finally {
      setAvatarLoading(false);
    }
  };

  /* ---------------------------------------------
     Change email
  --------------------------------------------- */

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (profileBusy) return;

    const trimmed = emailInput.trim().toLowerCase();

    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setProfileMessage({
        text: 'Enter a valid email address.',
        isError: true,
      });
      return;
    }

    if (trimmed === userEmail.toLowerCase()) {
      setShowEmailForm(false);
      return;
    }

    setProfileLoading(true);
    setProfileMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        email: trimmed,
      });

      if (error) throw error;

      setProfileMessage({
        text: 'Check your email to confirm the address change.',
      });

      setShowEmailForm(false);
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not update email.',
        isError: true,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  /* ---------------------------------------------
     Change password
  --------------------------------------------- */

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (profileBusy) return;

    if (passwordInput.length < 8) {
      setProfileMessage({
        text: 'Password must contain at least 8 characters.',
        isError: true,
      });
      return;
    }

    if (passwordInput !== confirmPasswordInput) {
      setProfileMessage({
        text: 'Passwords do not match.',
        isError: true,
      });
      return;
    }

    setProfileLoading(true);
    setProfileMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordInput,
      });

      if (error) throw error;

      setPasswordInput('');
      setConfirmPasswordInput('');
      setShowPasswordForm(false);

      setProfileMessage({
        text: 'Password updated successfully.',
      });
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not update password.',
        isError: true,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  /* ---------------------------------------------
     Sign out
  --------------------------------------------- */

  const handleSignOut = async () => {
    if (profileBusy) return;

    setProfileLoading(true);
    setProfileMessage(null);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof Error
            ? error.message
            : 'Could not sign out.',
        isError: true,
      });

      setProfileLoading(false);
    }
  };

  /* ---------------------------------------------
     Copy account ID
  --------------------------------------------- */

  const handleCopyUserId = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard is unavailable.');
      }

      await navigator.clipboard.writeText(userId);

      setAccountCopied(true);

      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }

      copyTimerRef.current = window.setTimeout(() => {
        setAccountCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      setProfileMessage({
        text: 'Could not copy account ID.',
        isError: true,
      });
    }
  };

  /* ---------------------------------------------
     Derived data
  --------------------------------------------- */

  const subUsageCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.subcategoryId) {
        counts.set(
          tx.subcategoryId,
          (counts.get(tx.subcategoryId) ?? 0) + 1
        );
      }
    }

    return counts;
  }, [transactions]);

  const budgetRows = useMemo(() => {
    const budgets = new Map(
      budgetHistory.map((record) => [
        record.month,
        record.budget,
      ])
    );

    const expenses = new Map<string, number>();

    for (const transaction of transactions) {
      if (transaction.type !== 'expense') continue;

      const month = transaction.date.slice(0, 7);

      expenses.set(
        month,
        (expenses.get(month) ?? 0) + transaction.amount
      );
    }

    const months = new Set([
      ...budgets.keys(),
      ...expenses.keys(),
    ]);

    return [...months]
      .map((month) => ({
        month,
        budget: budgets.get(month) ?? null,
        expenses: expenses.get(month) ?? 0,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [budgetHistory, transactions]);

  const budgetChartRows = budgetRows.slice(0, 6).reverse();

  const budgetChartMaximum = Math.max(
    1,
    ...budgetChartRows.flatMap((row) => [
      row.budget ?? 0,
      row.expenses,
    ])
  );

  const visibleCategories = categories.filter(
    (category) => category.type === catType
  );

  const expenseCategoryCount = categories.filter(
    (category) => category.type === 'expense'
  ).length;

  const incomeCategoryCount = categories.filter(
    (category) => category.type === 'income'
  ).length;

  /* ---------------------------------------------
     Budget handler
  --------------------------------------------- */

  const handleBudgetSave = (e?: React.FormEvent): boolean => {
    e?.preventDefault();

    const trimmed = budgetInput.trim();

    if (!trimmed) {
      onUpdateSettings({
        monthlyBudget: null,
      });

      showBudgetFeedback('Budget cleared');
      return true;
    }

    const parsed = Number.parseFloat(trimmed);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      showBudgetFeedback('Enter a valid amount');
      return false;
    }

    const roundedBudget =
      currencyMeta.decimals === 0
        ? Math.round(parsed)
        : Math.round(parsed * 100) / 100;

    if (roundedBudget <= 0) {
      showBudgetFeedback('Enter an amount above zero');
      return false;
    }

    onUpdateSettings({
      monthlyBudget: roundedBudget,
    });

    showBudgetFeedback('Saved');
    return true;
  };

  /* ---------------------------------------------
     Category handlers
  --------------------------------------------- */

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newCatName.trim()) return;

    const created = onAddCategory({
      name: newCatName.trim(),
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

    setExpandedCatId((previous) =>
      previous === catId ? null : catId
    );
  };

  const handleAddSubcategorySubmit = (
    e: React.FormEvent,
    catId: string
  ) => {
    e.preventDefault();

    const trimmed = newSubName.trim();

    if (!trimmed) return;

    const exists = subcategories.some(
      (subcategory) =>
        subcategory.categoryId === catId &&
        subcategory.name.toLowerCase() === trimmed.toLowerCase()
    );

    if (exists) {
      setSubFeedback('Subcategory already exists.');
      return;
    }

    const created = onAddSubcategory({
      categoryId: catId,
      name: trimmed,
    });

    if (created) {
      setNewSubName('');
      setSubFeedback(null);
    }
  };

  const handleStartRename = (subcategory: Subcategory) => {
    setDeletingSubId(null);
    setSubFeedback(null);
    setRenamingSubId(subcategory.id);
    setRenameSubValue(subcategory.name);
  };

  const handleSaveRename = (subcategory: Subcategory) => {
    const trimmed = renameSubValue.trim();

    if (!trimmed) {
      setSubFeedback('Subcategory name cannot be empty.');
      return;
    }

    if (trimmed.toLowerCase() === subcategory.name.toLowerCase()) {
      setRenamingSubId(null);
      return;
    }

    const ok = onRenameSubcategory(subcategory.id, trimmed);

    if (!ok) {
      setSubFeedback('A subcategory with that name already exists.');
      return;
    }

    setRenamingSubId(null);
    setSubFeedback(null);
  };

  const handleRequestDeleteSub = (subcategory: Subcategory) => {
    setRenamingSubId(null);
    setSubFeedback(null);

    const usageCount =
      subUsageCounts.get(subcategory.id) ?? 0;

    if (usageCount === 0) {
      onDeleteSubcategory(subcategory.id);
      return;
    }

    setDeletingSubId(subcategory.id);
    setReassignSubId('');
  };

  const handleConfirmDeleteSub = (subcategoryId: string) => {
    onDeleteSubcategory(
      subcategoryId,
      reassignSubId || undefined
    );

    setDeletingSubId(null);
    setReassignSubId('');
  };

  /* ---------------------------------------------
     CSV export
  --------------------------------------------- */

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(
      transactions,
      categories,
      subcategories,
      settings.currency
    );

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `mino-transactions-${getTodayLocalDate()}.csv`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDataMessage({
      text: 'CSV exported.',
    });
  };

  /* ---------------------------------------------
     CSV import
  --------------------------------------------- */

  const handleImportCsvFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    e.target.value = '';

    if (!file) return;

    try {
      const fileText = await file.text();

      const parsed = parseTransactionsCsv(
        fileText,
        categories,
        subcategories
      );

      if (!parsed) {
        setDataMessage({
          text: 'No valid transactions found in CSV.',
          isError: true,
        });

        return;
      }

      onImportCsv(parsed);

      setDataMessage({
        text: `Imported ${parsed.transactions.length} transactions from CSV.`,
      });
    } catch {
      setDataMessage({
        text: 'Could not read CSV file.',
        isError: true,
      });
    }
  };

  /* ---------------------------------------------
     JSON backup
  --------------------------------------------- */

  const handleBackupJson = () => {
    const backup: MinoBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      categories,
      subcategories,
      budgetHistory,
      settings,
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      {
        type: 'application/json',
      }
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `mino-backup-${getTodayLocalDate()}.json`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDataMessage({
      text: 'Backup downloaded.',
    });
  };

  /* ---------------------------------------------
     JSON restore
  --------------------------------------------- */

  const handleRestoreFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    e.target.value = '';

    if (!file) return;

    try {
      const fileText = await file.text();

      if (file.name.toLowerCase().endsWith('.csv')) {
        const parsedCsv = parseTransactionsCsv(
          fileText,
          categories,
          subcategories
        );

        if (!parsedCsv) {
          setDataMessage({
            text: 'No valid transactions found in CSV.',
            isError: true,
          });

          return;
        }

        onImportCsv(parsedCsv);

        setDataMessage({
          text: `Imported ${parsedCsv.transactions.length} transactions from CSV.`,
        });

        return;
      }

      const parsed: unknown = JSON.parse(fileText);
      const valid = validateBackup(parsed);

      if (!valid) {
        setDataMessage({
          text: 'Backup data is invalid or unsupported. Nothing was changed.',
          isError: true,
        });

        return;
      }

      setPendingRestore(valid);
      setDataMessage(null);
    } catch {
      setDataMessage({
        text: 'Could not read backup file.',
        isError: true,
      });
    }
  };

  /* ---------------------------------------------
     Shared glass surfaces
  --------------------------------------------- */

  const surfaceClass =
    'rounded-2xl border border-white/[0.85] bg-white/[0.72] backdrop-blur-[16px] shadow-[0_8px_24px_-6px_rgba(24,24,27,0.06)] dark:border-white/[0.10] dark:bg-[#24212D]/75 dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.18)]';

  const tileClass =
    'flex min-h-[52px] w-full flex-row items-center justify-start gap-3 rounded-xl border border-white/[0.85] bg-white/65 px-2.5 py-2 text-left shadow-[0_4px_14px_-5px_rgba(24,24,27,0.05)] transition-all hover:bg-white/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/[0.09] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]';

  /* ---------------------------------------------
     Render
  --------------------------------------------- */

  const microHeaderClass = 'px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77717F] dark:text-[#A29CA8]';

  const openNameEditor = () => {
    setUsernameInput(savedUsername);
    setProfileMessage(null);
    setActiveEditSheet('name');
  };

  const openBudgetEditor = () => {
    setBudgetInput(settings.monthlyBudget === null ? '' : String(settings.monthlyBudget));
    setActiveEditSheet('budget');
  };

  const saveEditSheet = async (event: React.FormEvent) => {
    event.preventDefault();
    if (activeEditSheet === 'name') {
      const saved = await handleSaveUsername();
      if (saved) setActiveEditSheet(null);
      return;
    }

    if (activeEditSheet === 'budget' && handleBudgetSave()) {
      setActiveEditSheet(null);
    }
  };

  return (
    <>
    <div className="mx-auto w-full max-w-[430px] pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
      <header className="mb-5 px-1">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#29252B] dark:text-[#F5F2F8]">Settings</h1>
        <p className="mt-1 text-[13px] text-[#77717F] dark:text-[#A29CA8]">Manage your account and preferences</p>
      </header>

      <div className="space-y-6">
          <div id="settings-account" className="scroll-mt-8 space-y-2">
            <p className={microHeaderClass}>Your profile</p>
            <section
              aria-label="User profile"
              className={`${surfaceClass} overflow-hidden`}
            >
        <div className="space-y-4 p-4">

          {/* Profile photo and account summary */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">

              <div className="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] text-[#4B3B78] shadow-sm dark:border-white/15 dark:text-[#F5F2F8]">
                {avatarPreviewUrl && !avatarLoadFailed ? (
                  <img
                    src={avatarPreviewUrl}
                    alt="Your profile"
                    className="h-full w-full object-cover"
                    onError={() => setAvatarLoadFailed(true)}
                  />
                ) : (
                  <UserRound
                    className="h-8 w-8"
                    strokeWidth={1.5}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={profileBusy}
                aria-label="Upload profile photo"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#EEE9FA] text-[#4B3B78] shadow-sm transition-transform hover:scale-105 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A99ACD] dark:border-[#24212D] dark:bg-[#C9B9E8]/30 dark:text-[#F5F2F8]"
              >
                {avatarLoading ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Camera
                    className="h-4 w-4"
                    strokeWidth={1.8}
                  />
                )}
              </button>

              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="mt-0.5 truncate text-sm font-medium text-[#514B55] dark:text-[#D4CFD9]">
                {usernameInput.trim() || 'Your display name'}
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-3">
                {avatarPreviewUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={profileBusy}
                    className="text-[11px] font-medium text-[#9B3B5E] dark:text-[#F1A3BE] disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Display name editor row */}
          <button
            type="button"
            onClick={openNameEditor}
            disabled={profileBusy}
            className="-mx-1 flex min-h-[52px] w-full items-center gap-3 rounded-xl px-1 text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] disabled:opacity-60 dark:active:bg-white/[0.05]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEE9FA] text-[#5E4B8A] dark:bg-white/[0.07] dark:text-[#D5C7F2]">
              <UserRound className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">Display name</span>
              <span className="mt-0.5 block truncate text-[11px] text-[#89838D] dark:text-[#A29CA8]">Shown on your home screen</span>
            </span>
            <span className="flex max-w-[42%] min-w-0 items-center gap-1.5">
              <span className="truncate text-xs font-medium text-[#6D6771] dark:text-[#C9C3CE]">{savedUsername || 'Add name'}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#89838D]" aria-hidden="true" />
            </span>
          </button>

          {/* Email and password */}
          <div className="divide-y divide-[#29252B]/[0.06] dark:divide-white/[0.08]">

            {/* Email trigger */}
            <button
              type="button"
              disabled={profileBusy}
              onClick={() => {
                setEmailInput(userEmail);
                setShowEmailForm((previous) => !previous);
                setShowPasswordForm(false);
                setProfileMessage(null);
              }}
              aria-expanded={showEmailForm}
              className="flex min-h-[52px] w-full items-center gap-3 rounded-xl text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] disabled:opacity-60 dark:active:bg-white/[0.05]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/15 dark:text-[#A9CEF7]">
                <Mail className="h-4 w-4" strokeWidth={1.75} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">
                  Change email address
                </p>

                <p className="mt-0.5 truncate text-[11px] text-[#89838D] dark:text-[#A29CA8]">
                  {userEmail || 'No email available'}
                </p>
              </div>

              <ChevronRight
                className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
                  showEmailForm ? 'rotate-90' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {showEmailForm && (
                <motion.form
                  key="email-form"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                  onSubmit={handleChangeEmail}
                >
                  <div className="space-y-2 pb-3 pt-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      required
                      autoComplete="email"
                      placeholder="New email address"
                      className={inputClass}
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEmailForm(false)}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={profileBusy}
                        className="min-h-[38px] rounded-lg bg-[#EEE9FA] px-4 text-xs font-semibold text-[#4B3B78] disabled:opacity-50 dark:bg-[#C9B9E8]/25 dark:text-[#F5F2F8]"
                      >
                        {profileLoading ? 'Updating...' : 'Update email'}
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Password trigger */}
            <button
              type="button"
              disabled={profileBusy}
              onClick={() => {
                setShowPasswordForm((previous) => !previous);
                setShowEmailForm(false);
                setProfileMessage(null);
              }}
              aria-expanded={showPasswordForm}
              className="flex min-h-[52px] w-full items-center gap-3 rounded-xl text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] disabled:opacity-60 dark:active:bg-white/[0.05]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEE9FA] text-[#4B3B78] dark:bg-[#C9B9E8]/15 dark:text-[#CBBBF0]">
                <LockKeyhole className="h-4 w-4" strokeWidth={1.75} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">
                  Change password
                </p>

                <p className="mt-0.5 text-[11px] text-[#89838D] dark:text-[#A29CA8]">
                  Update your account password
                </p>
              </div>

              <ChevronRight
                className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
                  showPasswordForm ? 'rotate-90' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {showPasswordForm && (
                <motion.form
                  key="password-form"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                  onSubmit={handleChangePassword}
                >
                  <div className="space-y-2 pb-3 pt-2">
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="New password"
                      className={inputClass}
                    />

                    <input
                      type="password"
                      value={confirmPasswordInput}
                      onChange={(e) =>
                        setConfirmPasswordInput(e.target.value)
                      }
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      className={inputClass}
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordForm(false);
                          setPasswordInput('');
                          setConfirmPasswordInput('');
                        }}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={profileBusy}
                        className="min-h-[38px] rounded-lg bg-[#EEE9FA] px-4 text-xs font-semibold text-[#4B3B78] disabled:opacity-50 dark:bg-[#C9B9E8]/25 dark:text-[#F5F2F8]"
                      >
                        {profileLoading ? 'Updating...' : 'Update password'}
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Account details */}
          <div className="border-t border-[#29252B]/[0.06] pt-2 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() =>
                setShowAccountDetails((previous) => !previous)
              }
              aria-expanded={showAccountDetails}
              className="flex min-h-[40px] w-full items-center justify-between text-xs font-medium text-[#6D6771] dark:text-[#A29CA8]"
            >
              Account details

              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  showAccountDetails ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {showAccountDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-3 pb-2 pt-1">
                    <div>
                      <p className="mb-1 text-[10px] text-[#89838D] dark:text-[#A29CA8]">
                        Account ID
                      </p>

                      <button
                        type="button"
                        onClick={handleCopyUserId}
                        className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg bg-white/60 px-2.5 text-left dark:bg-white/[0.05]"
                      >
                        <span className="min-w-0 truncate text-[11px] text-[#514B55] dark:text-[#D4CFD9]">
                          {userId}
                        </span>

                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#5E4B8A] dark:text-[#CBBBF0]">
                          {accountCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-[#89838D]" />

                      <div>
                        <p className="text-[10px] text-[#89838D] dark:text-[#A29CA8]">
                          Member since
                        </p>

                        <p className="text-xs text-[#514B55] dark:text-[#D4CFD9]">
                          {createdAt
                            ? new Date(createdAt).toLocaleDateString(
                                undefined,
                                {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                }
                              )
                            : 'Unavailable'}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile feedback */}
          {profileMessage && (
            <p
              role="status"
              aria-live="polite"
              className={`rounded-xl px-3 py-2 text-xs ${
                profileMessage.isError
                  ? 'bg-[#FCE8F0] text-[#9B3B5E] dark:bg-[#EABFD0]/15 dark:text-[#F1A3BE]'
                  : 'bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/15 dark:text-[#A9CEF7]'
              }`}
            >
              {profileMessage.text}
            </p>
          )}
        </div>
            </section>
          </div>

          <div id="settings-financial" className="scroll-mt-8 space-y-2">
            <p className={microHeaderClass}>Financial preferences</p>
            <section
        aria-label="Financial preferences"
        className={`${surfaceClass} overflow-hidden`}
      >
        <div className="divide-y divide-[#29252B]/[0.06] px-4 dark:divide-white/[0.08]">

          {/* Currency */}
          <div className="flex min-h-[52px] items-center justify-between gap-3 py-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#386396] dark:bg-white/[0.07] dark:text-[#A9CEF7]"><Coins className="h-4 w-4" /></div>
              <div className="min-w-0">
              <label
                htmlFor="currency-select"
                className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
              >
                Currency
              </label>

              <p className={helperTextClass}>
                Display format for balances
              </p>
              </div>
            </div>

            <div className="relative shrink-0">
            <select
              id="currency-select"
              value={settings.currency}
              onChange={(e) =>
                onUpdateSettings({
                  currency: e.target.value as CurrencyCode,
                })
              }
              className="min-h-[42px] max-w-[150px] appearance-none rounded-xl border border-[#29252B]/[0.09] bg-white/80 py-2 pl-3 pr-9 text-sm text-[#29252B] outline-none transition focus:border-[#B8A9D5] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-[#F5F2F8]"
            >
              {CURRENCIES.map((currency) => (
                <option
                  key={currency.code}
                  value={currency.code}
                  className="bg-[#FFFAF8] dark:bg-[#191820]"
                >
                  {currency.code} ({currency.symbol})
                </option>
              ))}
            </select>
            <ChevronsUpDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#89838D]" aria-hidden="true" />
            </div>
          </div>

          {/* Monthly budget editor row */}
          <button
            type="button"
            onClick={openBudgetEditor}
            className="flex min-h-[52px] w-full items-center gap-3 rounded-xl py-2 text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] dark:active:bg-white/[0.05]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#386396] dark:bg-white/[0.07] dark:text-[#A9CEF7]">
              <Target className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">Monthly budget</span>
              <span className="mt-0.5 block text-[11px] text-[#89838D] dark:text-[#A29CA8]">
                {settings.monthlyBudget === null
                  ? 'Set a target to see spending pace on Home.'
                  : 'Monthly spending limit'}
              </span>
              {budgetStatus && <span role="status" className="mt-0.5 block text-[10px] font-medium text-[#56816E] dark:text-[#9BC7AA]">{budgetStatus === 'Saved' ? 'Saved ✓' : budgetStatus}</span>}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="text-xs font-medium tabular-nums text-[#6D6771] dark:text-[#C9C3CE]">
                {settings.monthlyBudget === null ? 'No limit' : formatMoney(settings.monthlyBudget, settings.currency)}
              </span>
              <ChevronRight className="h-4 w-4 text-[#89838D]" aria-hidden="true" />
            </span>
          </button>

          {/* Dark mode */}
          <div className="flex min-h-[52px] items-center justify-between gap-3 py-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEE9FA] text-[#5E4B8A] dark:bg-white/[0.07] dark:text-[#D5C7F2]"><Moon className="h-4 w-4" /></div>
              <div>
              <span
                id="dark-mode-label"
                className="text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
              >
                Dark mode
              </span>

              <p className={helperTextClass}>
                {settings.darkMode ? 'On · Dark appearance' : 'Off · Light appearance'}
              </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.darkMode}
              aria-labelledby="dark-mode-label"
              onClick={() =>
                onUpdateSettings({
                  darkMode: !settings.darkMode,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8] ${
                settings.darkMode
                  ? 'border-[#C9B9E8]/70 bg-[#C9B9E8]/55'
                  : 'border-[#EABFD0]/75 bg-[#FCE8F0]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  settings.darkMode
                    ? 'translate-x-6'
                    : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* ==================================================
          BUDGET HISTORY
      ================================================== */}

      <section
        aria-label="Budget history"
        className={`${surfaceClass} overflow-hidden`}
      >
        <button
          type="button"
          onClick={() =>
            setShowBudgetHistory((previous) => !previous)
          }
          aria-expanded={showBudgetHistory}
          className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] dark:active:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#A99ACD]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/15 dark:text-[#A9CEF7]">
            <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.7} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className={sectionTitleClass}>
              Budget history
            </h2>

            <p className={`mt-0.5 ${helperTextClass}`}>
              {budgetRows.length > 0
                ? `${budgetRows.length} month${budgetRows.length === 1 ? '' : 's'} of spending activity`
                : 'Review monthly budgets and expenses'}
            </p>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
              showBudgetHistory ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showBudgetHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-[#29252B]/[0.06] px-4 pb-4 pt-4 dark:border-white/[0.08]">
                <p className={helperTextClass}>
                  Monthly limits and actual expenses.
                </p>

                {budgetRows.length > 0 ? (
                  <>
                    {/* Chart legend */}
                    <div
                      className="flex flex-wrap gap-4 text-[11px] text-[#6D6771] dark:text-[#A29CA8]"
                      aria-label="Budget history chart legend"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-[#D88EAA]" />
                        Expenses
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-[#80A9D7]" />
                        Budget
                      </span>
                    </div>

                    {/* Chart */}
                    <div
                      className="space-y-4"
                      role="img"
                      aria-label="Monthly expenses compared with saved budgets"
                    >
                      {budgetChartRows.map((row) => (
                        <div
                          key={row.month}
                          className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5"
                        >
                          <span className="row-span-2 text-xs font-medium text-[#514B55] dark:text-[#D4CFD9]">
                            {new Date(
                              `${row.month}-01T00:00:00`
                            ).toLocaleDateString('en-US', {
                              month: 'short',
                              year: '2-digit',
                            })}
                          </span>

                          <span className="h-2 overflow-hidden rounded-full bg-[#29252B]/[0.05] dark:bg-white/[0.08]">
                            <span
                              className="block h-full rounded-full bg-[#D88EAA]"
                              style={{
                                width: `${
                                  (row.expenses /
                                    budgetChartMaximum) *
                                  100
                                }%`,
                              }}
                            />
                          </span>

                          <span className="h-2 overflow-hidden rounded-full bg-[#29252B]/[0.05] dark:bg-white/[0.08]">
                            {row.budget !== null && (
                              <span
                                className="block h-full rounded-full bg-[#80A9D7]"
                                style={{
                                  width: `${
                                    (row.budget /
                                      budgetChartMaximum) *
                                    100
                                  }%`,
                                }}
                              />
                            )}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Monthly details */}
                    <div className="divide-y divide-[#29252B]/[0.05] dark:divide-white/[0.07]">
                      {budgetRows.map((row) => {
                        const remaining =
                          row.budget === null
                            ? null
                            : row.budget - row.expenses;

                        return (
                          <div
                            key={row.month}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-1"
                          >
                            <div className="min-w-[96px]">
                              <p className="text-xs font-medium text-[#29252B] dark:text-[#F5F2F8]">
                                {new Date(
                                  `${row.month}-01T00:00:00`
                                ).toLocaleDateString('en-US', {
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </p>

                              {row.month ===
                                getTodayLocalDate().slice(0, 7) && (
                                <span className="text-[10px] text-[#89838D] dark:text-[#A29CA8]">
                                  Current month
                                </span>
                              )}
                            </div>

                            <div className="ml-auto grid grid-cols-3 gap-x-3 text-right tabular-nums">
                              <span>
                                <span className="block text-[10px] text-[#89838D]">
                                  Budget
                                </span>

                                <span className="text-xs text-[#386396] dark:text-[#A9CEF7]">
                                  {row.budget === null
                                    ? 'Not saved'
                                    : formatMoney(
                                        row.budget,
                                        settings.currency
                                      )}
                                </span>
                              </span>

                              <span>
                                <span className="block text-[10px] text-[#89838D]">
                                  Spent
                                </span>

                                <span className="text-xs text-[#8E4865] dark:text-[#F1B8CE]">
                                  {formatMoney(
                                    row.expenses,
                                    settings.currency
                                  )}
                                </span>
                              </span>

                              <span>
                                <span className="block text-[10px] text-[#89838D]">
                                  Remaining
                                </span>

                                <span
                                  className={`text-xs ${
                                    remaining !== null &&
                                    remaining < 0
                                      ? 'text-[#9B3B5E] dark:text-[#F1A3BE]'
                                      : 'text-[#397760] dark:text-[#91C7AC]'
                                  }`}
                                >
                                  {remaining === null
                                    ? '—'
                                    : formatMoney(
                                        remaining,
                                        settings.currency
                                      )}
                                </span>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="rounded-xl bg-white/40 px-4 py-5 text-center text-xs text-[#89838D] dark:bg-white/[0.03] dark:text-[#A29CA8]">
                    Budget history will appear after you set a monthly
                    budget or record expenses.
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
            </section>
          </div>

          <div id="settings-categories" className="scroll-mt-8 space-y-2">
            <p className={microHeaderClass}>Categories</p>
            <section
        aria-label="Manage categories"
        className={`${surfaceClass} overflow-hidden`}
      >
        <button
          type="button"
          onClick={() =>
            setShowCategories((previous) => !previous)
          }
          aria-expanded={showCategories}
          className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] dark:active:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#A99ACD]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE8F0] text-[#8E4865] dark:bg-[#EABFD0]/15 dark:text-[#F1B8CE]">
            <Tag className="h-4 w-4" strokeWidth={1.7} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className={sectionTitleClass}>
              Manage categories
            </h2>

            <p className={`mt-0.5 ${helperTextClass}`}>
              {categories.length} categories · Customize your entries
            </p>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
              showCategories ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showCategories && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-[#29252B]/[0.06] px-4 pb-4 pt-4 dark:border-white/[0.08]">

                {/* Expense / Income segmented control */}
                <LayoutGroup id="settings-cat-tabs">
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/80 bg-white/65 p-1 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    {(
                      [
                        {
                          type: 'expense',
                          label: 'Expenses',
                          count: expenseCategoryCount,
                        },
                        {
                          type: 'income',
                          label: 'Income',
                          count: incomeCategoryCount,
                        },
                      ] as const
                    ).map((item) => {
                      const active = catType === item.type;

                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => {
                            setCatType(item.type);
                            setExpandedCatId(null);
                            setRenamingSubId(null);
                            setDeletingSubId(null);
                            setSubFeedback(null);
                            setNewSubName('');
                            setIconManuallyPicked(false);
                            setNewCatIcon(
                              suggestCategoryIcon(
                                newCatName,
                                item.type
                              )
                            );
                          }}
                          className={`relative flex min-h-[38px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            active
                              ? item.type === 'expense'
                                ? 'text-[#7A3B56] dark:text-[#F5C2D5]'
                                : 'text-[#2F5787] dark:text-[#BCD9FA]'
                              : 'text-[#6D6771] dark:text-[#A29CA8]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="settings-cat-pill"
                              transition={{
                                duration: 0.2,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className={`absolute inset-0 rounded-lg ${
                                item.type === 'expense'
                                  ? 'bg-[#FCE8F0] dark:bg-[#EABFD0]/25'
                                  : 'bg-[#E5F0FC] dark:bg-[#BBD3F0]/25'
                              }`}
                              aria-hidden="true"
                            />
                          )}

                          <span className="relative z-10">
                            {item.label}
                          </span>

                          <span className="relative z-10 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[10px] tabular-nums dark:bg-white/[0.08]">
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </LayoutGroup>

                {/* Add category */}
                <form
                  onSubmit={handleAddCategory}
                  className="space-y-3"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => {
                        const value = e.target.value;

                        setNewCatName(value);

                        if (!iconManuallyPicked) {
                          setNewCatIcon(
                            suggestCategoryIcon(value, catType)
                          );
                        }
                      }}
                      placeholder={`New ${
                        catType === 'expense' ? 'expense' : 'income'
                      } category`}
                      maxLength={24}
                      aria-label="New category name"
                      className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/90 bg-white/80 px-3 text-sm text-[#29252B] outline-none placeholder:text-[#89838D] focus:border-[#C9B9E8] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-[#F5F2F8]"
                    />

                    <button
                      type="submit"
                      disabled={!newCatName.trim()}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#EABFD0]/75 bg-[#FCE8F0] px-3.5 text-xs font-semibold text-[#7A3B56] transition-colors hover:bg-[#F9DDE8] disabled:opacity-45 dark:border-[#EABFD0]/40 dark:bg-[#EABFD0]/20 dark:text-[#F5C2D5]"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </div>

                  {/* Category icons */}
                  <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label="Category icon"
                  >
                    {CATEGORY_ICON_OPTIONS.map((option) => (
                      <button
                        key={option.name}
                        type="button"
                        onClick={() => {
                          setNewCatIcon(option.name);
                          setIconManuallyPicked(true);
                        }}
                        aria-label={`Select ${option.label} icon`}
                        aria-pressed={newCatIcon === option.name}
                        className={`flex h-9 w-9 items-center justify-center rounded-[10px] border transition-colors ${
                          newCatIcon === option.name
                            ? 'border-[#C9B9E8] bg-[#EEE9FA] text-[#4B3B78] dark:bg-[#C9B9E8]/25 dark:text-[#F5F2F8]'
                            : 'border-white/80 bg-white/65 text-[#6D6771] hover:bg-white dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-[#A29CA8]'
                        }`}
                      >
                        <CategoryIcon
                          name={option.name}
                          className="h-4 w-4"
                        />
                      </button>
                    ))}
                  </div>
                </form>

                {/* Category list */}
                <div className="border-t border-[#29252B]/[0.06] dark:border-white/[0.08]">
                  <AnimatePresence initial={false}>
                    {visibleCategories.map((category) => {
                      const categorySubs = subcategories.filter(
                        (subcategory) =>
                          subcategory.categoryId === category.id
                      );

                      const isExpanded =
                        expandedCatId === category.id;

                      return (
                        <motion.div
                          key={category.id}
                          layout="position"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.18 }}
                          className="border-b border-[#29252B]/[0.06] py-2 last:border-b-0 dark:border-white/[0.08]"
                        >
                          <div className="flex min-h-[46px] items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                toggleExpandCategory(category.id)
                              }
                              aria-expanded={isExpanded}
                              className="flex min-h-[46px] min-w-0 flex-1 items-center gap-3 rounded-xl px-1 text-left transition-colors hover:bg-white/45 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:hover:bg-white/[0.03]"
                            >
                              <CategoryBadge
                                icon={category.icon}
                                type={category.type}
                                isCustom={
                                  category.type === 'expense' &&
                                  !category.isDefault
                                }
                                size="sm"
                              />

                              <span className="min-w-0 flex-1 truncate text-sm text-[#29252B] dark:text-[#F5F2F8]">
                                {category.name}
                              </span>

                              <span className="shrink-0 rounded-full bg-[#29252B]/[0.05] px-2 py-1 text-[10px] font-medium tabular-nums text-[#6D6771] dark:bg-white/[0.07] dark:text-[#C4BEC9]">
                                {categorySubs.length}
                              </span>

                              <ChevronDown
                                className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {!category.isDefault && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteCategory(category.id)
                                }
                                aria-label={`Delete ${category.name} category`}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#89838D] transition-colors hover:bg-[#FCE8F0] hover:text-[#9B3B5E] dark:hover:bg-[#EABFD0]/10 dark:hover:text-[#F1A3BE]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          {/* Expanded subcategories */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  height: 0,
                                }}
                                animate={{
                                  opacity: 1,
                                  height: 'auto',
                                }}
                                exit={{
                                  opacity: 0,
                                  height: 0,
                                }}
                                transition={{ duration: 0.18 }}
                                className="overflow-hidden"
                              >
                                <div className="ml-4 mt-2 space-y-2.5 rounded-2xl border border-white/80 bg-white/45 px-3.5 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">

                                  {categorySubs.length === 0 ? (
                                    <p className="px-1 text-xs text-[#89838D] dark:text-[#A29CA8]">
                                      No subcategories yet. Add one below.
                                    </p>
                                  ) : (
                                    <div className="divide-y divide-[#29252B]/[0.05] dark:divide-white/[0.06]">
                                      {categorySubs.map((subcategory) => {
                                        const isRenaming =
                                          renamingSubId === subcategory.id;

                                        const isDeleting =
                                          deletingSubId === subcategory.id;

                                        const usageCount =
                                          subUsageCounts.get(subcategory.id) ?? 0;

                                        const alternatives =
                                          categorySubs.filter(
                                            (other) =>
                                              other.id !== subcategory.id
                                          );

                                        return (
                                          <div
                                            key={subcategory.id}
                                            className="space-y-2 py-2 first:pt-0 last:pb-0"
                                          >
                                            {/* Rename */}
                                            {isRenaming ? (
                                              <div className="flex items-center gap-1.5">
                                                <input
                                                  type="text"
                                                  value={renameSubValue}
                                                  onChange={(e) =>
                                                    setRenameSubValue(
                                                      e.target.value
                                                    )
                                                  }
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                      e.preventDefault();
                                                      handleSaveRename(subcategory);
                                                    } else if (e.key === 'Escape') {
                                                      setRenamingSubId(null);
                                                      setSubFeedback(null);
                                                    }
                                                  }}
                                                  maxLength={28}
                                                  aria-label={`Rename ${subcategory.name}`}
                                                  autoFocus
                                                  className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-[#C9B9E8] bg-white px-2.5 text-xs text-[#29252B] outline-none dark:bg-[#1E1D26] dark:text-[#F5F2F8]"
                                                />

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleSaveRename(subcategory)
                                                  }
                                                  aria-label="Save subcategory name"
                                                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-[#EEE9FA] text-[#4B3B78] dark:bg-[#C9B9E8]/25 dark:text-[#F5F2F8]"
                                                >
                                                  <Check className="h-3.5 w-3.5" />
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setRenamingSubId(null);
                                                    setSubFeedback(null);
                                                  }}
                                                  aria-label="Cancel rename"
                                                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-white/80 text-[#6D6771] dark:bg-white/[0.05] dark:text-[#A29CA8]"
                                                >
                                                  <X className="h-3.5 w-3.5" />
                                                </button>
                                              </div>
                                            ) : (
                                              <div className="flex min-h-[38px] items-center justify-between gap-2">
                                                <span className="min-w-0 truncate text-[13px] text-[#29252B] dark:text-[#F5F2F8]">
                                                  {subcategory.name}
                                                </span>

                                                {subcategory.isDefault ? (
                                                  <span className="shrink-0 text-[10px] text-[#89838D]">
                                                    Default
                                                  </span>
                                                ) : (
                                                  <div className="flex shrink-0 items-center gap-0.5">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleStartRename(subcategory)
                                                      }
                                                      aria-label={`Rename ${subcategory.name} subcategory`}
                                                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg text-[#6D6771] hover:text-[#4B3B78] dark:text-[#A29CA8] dark:hover:text-[#D5C7F2]"
                                                    >
                                                      <Pencil className="h-3.5 w-3.5" />
                                                    </button>

                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleRequestDeleteSub(subcategory)
                                                      }
                                                      aria-label={`Delete ${subcategory.name} subcategory`}
                                                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg text-[#6D6771] hover:text-[#9B3B5E] dark:text-[#A29CA8] dark:hover:text-[#F1A3BE]"
                                                    >
                                                      <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                  </div>
                                                )}
                                              </div>
                                            )}

                                            {/* Delete confirmation */}
                                            {isDeleting && (
                                              <div className="space-y-2 rounded-xl border border-[#EABFD0]/70 bg-[#FCE8F0]/75 p-2.5 dark:border-[#EABFD0]/30 dark:bg-[#EABFD0]/[0.08]">
                                                <p className="text-xs text-[#7A2948] dark:text-[#F8C4D7]">
                                                  Used in {usageCount}{' '}
                                                  {usageCount === 1
                                                    ? 'transaction'
                                                    : 'transactions'}
                                                  . Choose how to handle existing entries:
                                                </p>

                                                {alternatives.length > 0 && (
                                                  <select
                                                    value={reassignSubId}
                                                    onChange={(e) =>
                                                      setReassignSubId(e.target.value)
                                                    }
                                                    aria-label="Handle existing transactions"
                                                    className="min-h-[38px] w-full rounded-lg border border-[#29252B]/[0.1] bg-white px-2.5 text-xs text-[#29252B] outline-none dark:border-white/[0.12] dark:bg-[#1E1D26] dark:text-[#F5F2F8]"
                                                  >
                                                    <option value="">
                                                      Clear subcategory (keep transactions)
                                                    </option>

                                                    {alternatives.map((alternative) => (
                                                      <option
                                                        key={alternative.id}
                                                        value={alternative.id}
                                                      >
                                                        Move transactions to "{alternative.name}"
                                                      </option>
                                                    ))}
                                                  </select>
                                                )}

                                                <div className="flex items-center justify-end gap-2">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setDeletingSubId(null)
                                                    }
                                                    className="min-h-[36px] rounded-lg border border-[#29252B]/[0.1] bg-white/85 px-3 text-xs font-medium text-[#29252B] dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-[#F5F2F8]"
                                                  >
                                                    Cancel
                                                  </button>

                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleConfirmDeleteSub(subcategory.id)
                                                    }
                                                    className="min-h-[36px] rounded-lg border border-[#EABFD0] bg-[#FCE8F0] px-3 text-xs font-medium text-[#7A2948] dark:border-[#EABFD0]/35 dark:bg-[#EABFD0]/20 dark:text-[#F8C4D7]"
                                                  >
                                                    {reassignSubId
                                                      ? 'Move & delete'
                                                      : 'Clear & delete'}
                                                  </button>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Feedback */}
                                  {subFeedback && (
                                    <p
                                      className="px-1 text-xs text-[#9B3B5E] dark:text-[#F1A3BE]"
                                      role="alert"
                                    >
                                      {subFeedback}
                                    </p>
                                  )}

                                  {/* Add subcategory */}
                                  <form
                                    onSubmit={(e) =>
                                      handleAddSubcategorySubmit(
                                        e,
                                        category.id
                                      )
                                    }
                                    className="flex gap-2 pt-1"
                                  >
                                    <input
                                      type="text"
                                      value={newSubName}
                                      onChange={(e) => {
                                        setNewSubName(e.target.value);

                                        if (subFeedback) {
                                          setSubFeedback(null);
                                        }
                                      }}
                                      placeholder="New subcategory"
                                      maxLength={28}
                                      aria-label={`New subcategory for ${category.name}`}
                                      className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-[#29252B]/[0.09] bg-white/85 px-3 text-xs text-[#29252B] outline-none placeholder:text-[#89838D] focus:border-[#C9B9E8] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-[#F5F2F8]"
                                    />

                                    <button
                                      type="submit"
                                      disabled={!newSubName.trim()}
                                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#C9B9E8]/70 bg-[#EEE9FA] px-3 text-xs font-semibold text-[#3F3163] transition-colors hover:bg-[#E4DCF7] disabled:opacity-45 dark:bg-[#C9B9E8]/25 dark:text-[#F5F2F8]"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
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

                  {visibleCategories.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#89838D] dark:text-[#A29CA8]">
                      No categories yet. Add your first category above.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
            </section>
          </div>

          <div id="settings-data" className="scroll-mt-8 space-y-2">
            <p className={microHeaderClass}>App & data</p>
            <section
        aria-label="Data and app"
        className={`${surfaceClass} overflow-hidden`}
      >
        <button
          type="button"
          onClick={() =>
            setShowDataTools((previous) => !previous)
          }
          aria-expanded={showDataTools}
          className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:scale-[0.99] active:bg-black/[0.025] dark:active:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#A99ACD]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/15 dark:text-[#A9CEF7]">
            <Database className="h-4 w-4" strokeWidth={1.7} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className={sectionTitleClass}>
              Data tools
            </h2>

            <p className={`mt-0.5 ${helperTextClass}`}>
              Export, restore, and manage your data
            </p>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#89838D] transition-transform ${
              showDataTools ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showDataTools && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-[#29252B]/[0.06] px-4 pb-4 pt-4 dark:border-white/[0.08]">

                {/* Data actions */}
                <div className="space-y-2">

                  {/* Export CSV */}
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={transactions.length === 0}
                    className={tileClass}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#BBD3F0]/70 bg-[#E5F0FC] text-[#386396] dark:border-[#BBD3F0]/20 dark:bg-[#BBD3F0]/10 dark:text-[#A9CEF7]">
                      <Download className="h-4 w-4" strokeWidth={1.8} />
                    </div>

                    <span className="min-w-0 flex-1 text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                      Export CSV
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#89838D]" aria-hidden="true" />
                  </button>

                  {/* Import CSV */}
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className={tileClass}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EABFD0]/70 bg-[#FCE8F0] text-[#8E4865] dark:border-[#EABFD0]/20 dark:bg-[#EABFD0]/10 dark:text-[#F1B8CE]">
                      <Upload className="h-4 w-4" strokeWidth={1.8} />
                    </div>

                    <span className="min-w-0 flex-1 text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                      Import CSV
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#89838D]" aria-hidden="true" />
                  </button>

                  {/* Backup JSON */}
                  <button
                    type="button"
                    onClick={handleBackupJson}
                    className={tileClass}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C9B9E8]/70 bg-[#EEE9FA] text-[#4B3B78] dark:border-[#C9B9E8]/20 dark:bg-[#C9B9E8]/10 dark:text-[#CBBBF0]">
                      <Download className="h-4 w-4" strokeWidth={1.8} />
                    </div>

                    <span className="min-w-0 flex-1 text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                      Backup JSON
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#89838D]" aria-hidden="true" />
                  </button>

                  {/* Restore JSON */}
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className={tileClass}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#BBD3F0]/70 bg-[#E5F0FC] text-[#386396] dark:border-[#BBD3F0]/20 dark:bg-[#BBD3F0]/10 dark:text-[#A9CEF7]">
                      <Upload className="h-4 w-4" strokeWidth={1.8} />
                    </div>

                    <span className="min-w-0 flex-1 text-xs font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                      Restore JSON
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#89838D]" aria-hidden="true" />
                  </button>
                </div>

                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportCsvFile}
                  className="hidden"
                />

                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  onChange={handleRestoreFile}
                  className="hidden"
                />

                {/* Data feedback */}
                {dataMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`rounded-xl px-3 py-2 text-xs ${
                      dataMessage.isError
                        ? 'bg-[#FCE8F0] text-[#9B3B5E] dark:bg-[#EABFD0]/15 dark:text-[#F1A3BE]'
                        : 'bg-[#E5F0FC] text-[#386396] dark:bg-[#BBD3F0]/15 dark:text-[#A9CEF7]'
                    }`}
                  >
                    {dataMessage.text}
                  </p>
                )}

                {/* Restore confirmation */}
                {pendingRestore && (
                  <div
                    className="rounded-2xl border border-[#EABFD0]/70 bg-[#FCE8F0]/65 p-4 dark:border-[#EABFD0]/25 dark:bg-[#EABFD0]/[0.08]"
                    role="alertdialog"
                    aria-labelledby="restore-confirm-title"
                  >
                    <h3
                      id="restore-confirm-title"
                      className="text-sm font-semibold text-[#7A2948] dark:text-[#F8C4D7]"
                    >
                      Replace local data?
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed text-[#6D6771] dark:text-[#D4CFD9]">
                      This backup contains{' '}
                      {pendingRestore.transactions.length} transactions.
                      Restoring it replaces your current transactions,
                      categories, budget history, and settings.
                    </p>

                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        className="min-h-10 rounded-lg border border-[#29252B]/10 bg-white/75 px-3 text-xs font-medium text-[#514B55] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#D4CFD9]"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const restored =
                            onRestoreBackup(pendingRestore);

                          setPendingRestore(null);

                          setDataMessage(
                            restored
                              ? {
                                  text: `Restored ${pendingRestore.transactions.length} transactions.`,
                                }
                              : {
                                  text: 'Backup data is invalid. Nothing was changed.',
                                  isError: true,
                                }
                          );
                        }}
                        className="min-h-10 rounded-lg border border-[#EABFD0] bg-[#FCE8F0] px-3 text-xs font-semibold text-[#7A2948] dark:border-[#EABFD0]/35 dark:bg-[#EABFD0]/20 dark:text-[#F8C4D7]"
                      >
                        Replace data
                      </button>
                    </div>
                  </div>
                )}

                {/* PWA install */}
                <div className="border-t border-[#29252B]/[0.06] pt-3 dark:border-white/[0.08]">
                  <PWAInstallButton />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
            </section>
          </div>

          <div id="settings-danger" className="scroll-mt-8 space-y-2">
            <p className={microHeaderClass}>Danger Zone</p>
            <section
        aria-label="Danger zone"
        className="overflow-hidden rounded-2xl border border-[#EABFD0]/55 bg-[#FCE8F0]/35 shadow-[0_6px_20px_-8px_rgba(155,59,94,0.08)] dark:border-[#EABFD0]/15 dark:bg-[#EABFD0]/[0.045]"
      >
        <div className="px-4 pb-2 pt-4">
          <p className="text-[11px] text-[#987E87] dark:text-[#B99AA5]">
            Account and data actions
          </p>
        </div>

        <div className="px-3 pb-3">

          {/* Sign out */}
          <div className="rounded-xl px-1">
            {!confirmSignOut ? (
              <button
                type="button"
                onClick={() => setConfirmSignOut(true)}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-[#8E4865] transition-colors hover:bg-[#FCE8F0] dark:text-[#F1B8CE] dark:hover:bg-[#EABFD0]/10"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
                Sign out
              </button>
            ) : (
              <div className="space-y-3 rounded-xl bg-white/55 p-3 dark:bg-white/[0.04]">
                <p className="text-xs text-[#6D6771] dark:text-[#D4CFD9]">
                  Are you sure you want to sign out of Mino?
                </p>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmSignOut(false)}
                    className={secondaryButtonClass}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={profileBusy}
                    className="min-h-[38px] rounded-lg bg-[#FCE8F0] px-4 text-xs font-semibold text-[#9B3B5E] disabled:opacity-50 dark:bg-[#EABFD0]/20 dark:text-[#F1A3BE]"
                  >
                    {profileLoading ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="my-2 border-t border-[#EABFD0]/45 dark:border-[#EABFD0]/15" />

          {/* Clear all data */}
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => { setClearConfirmText(''); setConfirmClear(true); }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-[#9B3B5E] transition-colors hover:bg-[#FCE8F0] dark:text-[#F1A3BE] dark:hover:bg-[#EABFD0]/10"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.8} />
              Clear all local data
            </button>
          ) : (
            <div className="space-y-3 rounded-xl bg-white/55 p-3 dark:bg-white/[0.04]">
              <p className="text-xs leading-relaxed text-[#6D6771] dark:text-[#D4CFD9]">
                This permanently deletes your transactions and resets settings and budget history. Type DELETE to confirm.
              </p>
              <input
                type="text"
                value={clearConfirmText}
                onChange={(event) => setClearConfirmText(event.target.value)}
                placeholder="Type DELETE"
                aria-label="Type DELETE to confirm clearing all data"
                className={`${inputClass} w-full`}
                autoComplete="off"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setClearConfirmText(''); setConfirmClear(false); }}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();

                    setClearConfirmText('');
                    setConfirmClear(false);

                    setDataMessage({
                      text: 'All data cleared.',
                    });
                  }}
                  disabled={clearConfirmText !== 'DELETE'}
                  className="min-h-[38px] rounded-lg border border-[#EABFD0] bg-[#FCE8F0] px-4 text-xs font-semibold text-[#7A2948] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#EABFD0]/35 dark:bg-[#EABFD0]/20 dark:text-[#F8C4D7]"
                >
                  Clear data
                </button>
              </div>
            </div>
          )}
        </div>
            </section>
          </div>
        </div>
      </div>
    {activeEditSheet && createPortal(
      <AnimatePresence>
        <>
          <motion.button
            type="button"
            aria-label="Close editor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveEditSheet(null)}
            className="no-tactile fixed inset-0 z-[80] bg-black/35 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-edit-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-[81] mx-auto max-h-[88dvh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border border-white/70 bg-[#FFFAF8]/95 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-3 shadow-[0_-16px_48px_rgba(35,28,45,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-[#24212D]/96"
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15 dark:bg-white/20" />
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 id="settings-edit-title" className="text-base font-semibold text-[#29252B] dark:text-[#F5F2F8]">
                  {activeEditSheet === 'name' ? 'Edit display name' : 'Monthly budget'}
                </h2>
                <p className="mt-1 text-xs text-[#77717F] dark:text-[#A29CA8]">
                  {activeEditSheet === 'name' ? 'This name appears on your Home screen.' : 'Set a monthly spending target for Home.'}
                </p>
              </div>
              <button type="button" onClick={() => setActiveEditSheet(null)} aria-label="Close editor" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-[#6D6771] transition-colors active:scale-95 dark:bg-white/[0.07] dark:text-[#D4CFD9]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveEditSheet} className="space-y-4">
              {activeEditSheet === 'name' ? (
                <input
                  autoFocus
                  type="text"
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  maxLength={30}
                  placeholder="Your name"
                  autoComplete="nickname"
                  className={`${inputClass} text-base`}
                />
              ) : (
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-[#6D6771] dark:text-[#A29CA8]">{currencyMeta.symbol}</span>
                  <input
                    autoFocus
                    type="number"
                    inputMode="decimal"
                    step={currencyMeta.decimals === 0 ? '1' : '0.01'}
                    min={currencyMeta.decimals === 0 ? '1' : '0.01'}
                    value={budgetInput}
                    onChange={(event) => setBudgetInput(event.target.value)}
                    placeholder="0"
                    className={`${inputClass} pl-10 text-base tabular-nums`}
                  />
                </div>
              )}
              {activeEditSheet === 'name' && profileMessage && (
                <p role="alert" className="text-xs text-[#9B3B5E] dark:text-[#F1A3BE]">{profileMessage.text}</p>
              )}
              <button
                type="submit"
                disabled={activeEditSheet === 'name' ? profileBusy : false}
                className="min-h-12 w-full rounded-xl bg-[#29252B] px-4 text-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.99] disabled:opacity-50 dark:bg-[#F5F2F8] dark:text-[#24212D]"
              >
                {activeEditSheet === 'name' && profileBusy ? 'Saving...' : 'Save'}
              </button>
            </form>
          </motion.div>
        </>
      </AnimatePresence>,
      document.body
    )}
    </>
  );
};