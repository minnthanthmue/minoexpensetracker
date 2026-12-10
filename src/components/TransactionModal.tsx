import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Delete, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { PAYMENT_METHODS } from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  CurrencyCode,
  PaymentMethod,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';
import { getCurrencyMeta, getTodayLocalDate, isValidLocalDate } from '../utils/format';
import { getCategoryColor } from '../utils/categoryColors';
import {
  CATEGORY_ICON_OPTIONS,
  CategoryBadge,
  CategoryIcon,
  suggestCategoryIcon,
} from './CategoryIcon';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  prefillTransaction: Transaction | null;
  categories: Category[];
  subcategories: Subcategory[];
  currency: CurrencyCode;
  transactions?: Transaction[];
  initialType?: TransactionType;
  onClose: () => void;
  onSave: (data: {
    type: TransactionType;
    amount: number;
    categoryId: string;
    subcategoryId?: string;
    description: string;
    notes?: string;
    paymentMethod?: PaymentMethod;
    date: string;
  }) => boolean;
  onDuplicate: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
  onAddCategory: (input: {
    name: string;
    type: TransactionType;
    icon: CategoryIconName;
  }) => Category | null;
  onAddSubcategory: (input: { categoryId: string; name: string }) => Subcategory | null;
}

function getPreferredCategoryId(
  type: TransactionType,
  categories: Category[],
  transactions: Transaction[],
): string {
  const usage = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type === type) {
      usage.set(transaction.categoryId, (usage.get(transaction.categoryId) ?? 0) + 1);
    }
  }

  return [...categories]
    .filter((category) => category.type === type)
    .sort((a, b) => {
      const countDifference = (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0);
      // Stable sort preserves the app's category order when usage is equal.
      return countDifference;
    })[0]?.id ?? '';
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  prefillTransaction,
  categories,
  subcategories,
  currency,
  transactions = [],
  initialType = 'expense',
  onClose,
  onSave,
  onDuplicate,
  onDelete,
  onAddCategory,
  onAddSubcategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(getTodayLocalDate());
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showQuickDetails, setShowQuickDetails] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconName>('tag');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);

  const [showNewSubcat, setShowNewSubcat] = useState(false);
  const [newSubcatName, setNewSubcatName] = useState('');

  const amountRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const currencyMeta = getCurrencyMeta(currency);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const quickAddCategories = useMemo(() => {
    const usage = new Map<string, number>();
    for (const transaction of transactions) {
      if (transaction.type !== type) continue;
      usage.set(transaction.categoryId, (usage.get(transaction.categoryId) ?? 0) + 1);
    }
    return [...filteredCategories].sort((a, b) => {
      const difference = (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0);
      return difference || a.name.localeCompare(b.name);
    });
  }, [filteredCategories, transactions, type]);

  const isQuickAdd = !editingTransaction && !prefillTransaction;

  const relevantSubcategories = useMemo(
    () => subcategories.filter((s) => s.categoryId === categoryId),
    [subcategories, categoryId]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    setShowNewCat(false);
    setNewCatName('');
    setIconManuallyPicked(false);
    setShowNewSubcat(false);
    setNewSubcatName('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountInput(String(editingTransaction.amount));
      setCategoryId(
        categories.some((category) => category.id === editingTransaction.categoryId && category.type === editingTransaction.type)
          ? editingTransaction.categoryId
          : getPreferredCategoryId(editingTransaction.type, categories, transactions)
      );
      const validSub =
        editingTransaction.subcategoryId &&
        subcategories.some(
          (s) =>
            s.id === editingTransaction.subcategoryId &&
            s.categoryId === editingTransaction.categoryId
        )
          ? editingTransaction.subcategoryId
          : '';
      setSubcategoryId(validSub);
      setPaymentMethod(editingTransaction.paymentMethod ?? '');
      setDescription(editingTransaction.description ?? '');
      setNotes(editingTransaction.notes ?? '');
      setDate(editingTransaction.date);
    } else if (prefillTransaction) {
      setType(prefillTransaction.type);
      setAmountInput(String(prefillTransaction.amount));
      setCategoryId(
        categories.some((category) => category.id === prefillTransaction.categoryId && category.type === prefillTransaction.type)
          ? prefillTransaction.categoryId
          : getPreferredCategoryId(prefillTransaction.type, categories, transactions)
      );
      const validSub =
        prefillTransaction.subcategoryId &&
        subcategories.some(
          (s) =>
            s.id === prefillTransaction.subcategoryId &&
            s.categoryId === prefillTransaction.categoryId
        )
          ? prefillTransaction.subcategoryId
          : '';
      setSubcategoryId(validSub);
      setPaymentMethod(prefillTransaction.paymentMethod ?? '');
      setDescription(prefillTransaction.description ?? '');
      setNotes(prefillTransaction.notes ?? '');
      setDate(prefillTransaction.date);
    } else {
      setType(initialType);
      setAmountInput('');
      // Preselect the most-used category for this transaction type. This keeps
      // quick entries savable without requiring an extra tap, while the user can
      // still choose any other category before saving.
      setCategoryId(getPreferredCategoryId(initialType, categories, transactions));
      setSubcategoryId('');
      setPaymentMethod('');
      setDescription('');
      setNotes('');
      setDate(getTodayLocalDate());
      setShowQuickDetails(false);
    }
  }, [isOpen, editingTransaction, prefillTransaction, initialType]);

  // Category and subcategory validity is handled atomically by the open,
  // type-switch and category-selection handlers. Avoid secondary effects here:
  // they can observe stale state on modal-open and erase the initial category.

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      (amountRef.current ?? dialogRef.current)?.focus();
    }, 60);

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleDialogKeyDown);
      window.setTimeout(() => previousFocusRef.current?.focus(), 0);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    const bodyStyles = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
    };
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    return () => {
      document.body.style.position = bodyStyles.position;
      document.body.style.top = bodyStyles.top;
      document.body.style.left = bodyStyles.left;
      document.body.style.right = bodyStyles.right;
      document.body.style.width = bodyStyles.width;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  const handleTypeChange = (nextType: TransactionType) => {
    if (nextType === type) return;
    setType(nextType);
    setCategoryId(getPreferredCategoryId(nextType, categories, transactions));
    setSubcategoryId('');
    setShowNewSubcat(false);
    setNewSubcatName('');
    setError(null);
  };

  const handleSelectCategory = (nextCategoryId: string) => {
    if (nextCategoryId !== categoryId) {
      setCategoryId(nextCategoryId);
      setSubcategoryId('');
      setShowNewSubcat(false);
      setNewSubcatName('');
    }
  };

  const handleAmountChange = (value: string) => {
    setError(null);
    const sanitized = value.replace(/[^0-9.]/g, '');
    const parts = sanitized.split('.');
    if (parts.length > 2) return;
    if (currencyMeta.decimals === 0 && sanitized.includes('.')) {
      setAmountInput(parts[0]);
      return;
    }
    if (parts[1] && parts[1].length > 2) {
      setAmountInput(`${parts[0]}.${parts[1].slice(0, 2)}`);
      return;
    }
    setAmountInput(sanitized);
  };

  const appendAmountKey = (key: string) => {
    setError(null);
    setAmountInput((current) => {
      if (key === 'backspace') return current.slice(0, -1);
      if (key === 'clear') return '';
      if (key === '.' && (currencyMeta.decimals === 0 || current.includes('.'))) return current;
      const next = `${current}${key}`;
      const [whole, fraction] = next.split('.');
      if (fraction && fraction.length > 2) return current;
      if (whole.length > 12) return current;
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number.parseFloat(amountInput.replace(/,/g, ''));
    // Recover gracefully if category selection state is empty (for example,
    // after an old saved category was removed). The first available category
    // for the active type is a safe default, so a valid transaction is not lost.
    const selectedCategory = filteredCategories.find((category) => category.id === categoryId)
      ?? filteredCategories[0];
    if (!selectedCategory || selectedCategory.type !== type) {
      setError('Add a category for this transaction before saving.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter an amount greater than zero.');
      amountRef.current?.focus();
      return;
    }
    const rounded =
      currencyMeta.decimals === 0 ? Math.round(numeric) : Math.round(numeric * 100) / 100;
    if (rounded <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (!isValidLocalDate(date)) {
      setError('Choose a valid date.');
      return;
    }

    const trimmedNotes = notes.trim();
    let saved = false;
    try {
      saved = onSave({
        type,
        amount: rounded,
        categoryId: selectedCategory.id,
        ...(subcategoryId && subcategories.some((item) => item.id === subcategoryId && item.categoryId === selectedCategory.id) ? { subcategoryId } : {}),
        description: description.trim() || selectedCategory.name || 'Transaction',
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        date,
      });
    } catch (saveError) {
      console.error('Unable to save Mino transaction:', saveError);
      setError('Mino could not save this entry. Your details are still here — try again.');
      return;
    }
    if (!saved) {
      setError('This transaction could not be saved. Check the amount, category and date.');
      return;
    }
    onClose();
  };

  const handleCreateCategory = () => {
    const created = onAddCategory({
      name: newCatName,
      type,
      icon: newCatIcon,
    });
    if (created) {
      setCategoryId(created.id);
      setSubcategoryId('');
      setNewCatName('');
      setIconManuallyPicked(false);
      setShowNewCat(false);
    }
  };

  const handleCreateSubcategory = () => {
    if (!categoryId || !newSubcatName.trim()) return;
    const created = onAddSubcategory({
      categoryId,
      name: newSubcatName,
    });
    if (created) {
      setSubcategoryId(created.id);
      setNewSubcatName('');
      setShowNewSubcat(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="tx-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#111111]/32 px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-[calc(env(safe-area-inset-bottom,0px)+12px)] backdrop-blur-[6px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transaction-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (!isQuickAdd) return;
              const target = event.target as HTMLElement;
              if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
              if (/^\d$/.test(event.key)) {
                event.preventDefault();
                appendAmountKey(event.key);
              } else if (event.key === 'Backspace') {
                event.preventDefault();
                appendAmountKey('backspace');
              } else if (event.key === 'Delete') {
                event.preventDefault();
                appendAmountKey('clear');
              } else if (event.key === '.' && currencyMeta.decimals > 0) {
                event.preventDefault();
                appendAmountKey('.');
              }
            }}
            key="tx-modal-sheet"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="transaction-modal-card w-full max-w-[430px] min-w-0 min-h-0 flex flex-col rounded-t-4xl glass-transaction-modal text-slate-900  overflow-x-hidden overflow-y-hidden"
          >
            {/* Mobile grab handle */}
            <div className="pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-9 h-1 rounded-full bg-[#111111]/15 " />
            </div>

            {/* Header */}
            <div className="px-5 pt-2 pb-3 flex items-center justify-between shrink-0">
              <h2 id="transaction-modal-title" className="text-[16px] font-semibold tracking-tight">
                {editingTransaction ? 'Edit transaction' : 'New transaction'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="btn-tactile min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-600  hover:text-slate-900  hover:bg-[var(--mino-field)]  focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]"
              >
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {isQuickAdd ? (
              <form id="transaction-form" onSubmit={handleSubmit} className="transaction-modal-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y">
                <div className="px-5 pb-5 pt-1 space-y-4">
                  <LayoutGroup id="quick-add-type-switch">
                    <div role="group" aria-label="Transaction type" className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/85 bg-white/75 p-1">
                      {(['expense', 'income'] as const).map((option) => (
                        <button key={option} type="button" onClick={() => handleTypeChange(option)} aria-pressed={type === option} className={`relative min-h-11 rounded-lg text-sm font-semibold capitalize ${type === option ? (option === 'expense' ? 'text-[var(--mino-expense)]' : 'text-[var(--mino-income)]') : 'text-slate-600'}`}>
                          {type === option && <motion.span layoutId="quick-add-type-pill" className={`absolute inset-0 rounded-lg border ${option === 'expense' ? 'border-[var(--mino-border)] bg-[var(--mino-subtle)]' : 'border-[var(--mino-border)] bg-[var(--mino-subtle)]'}`} />}
                          <span className="relative z-10">{option}</span>
                        </button>
                      ))}
                    </div>
                  </LayoutGroup>

                  <section className="glass-subtle rounded-3xl px-4 py-4 text-center" aria-label="Transaction amount">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-600">Amount</p>
                    <div className="mt-2 flex min-h-[64px] items-center justify-center gap-2 tabular-nums">
                      <span className="text-2xl font-medium text-slate-500">{currencyMeta.symbol}</span>
                      <output aria-live="polite" aria-label={`Amount ${amountInput || '0'}`} className="max-w-full break-all text-[40px] font-semibold leading-none tracking-tight text-slate-900">
                        {amountInput ? amountInput.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                      </output>
                    </div>
                    <input type="hidden" name="amount" value={amountInput} />
                    {error && <p id="transaction-form-error" role="alert" className="mt-2 text-xs text-[var(--mino-secondary)]">{error}</p>}
                  </section>

                  <div className="grid grid-cols-3 gap-2" role="group" aria-label="Number pad">
                    {['1','2','3','4','5','6','7','8','9','00','0', ...(currencyMeta.decimals > 0 ? ['.'] : []), 'backspace'].map((key) => (
                      <button key={key} type="button" onClick={() => appendAmountKey(key === 'backspace' ? 'backspace' : key)} aria-label={key === 'backspace' ? 'Backspace' : key === '00' ? 'Double zero' : key === '.' ? 'Decimal point' : key} className="btn-tactile flex min-h-[48px] items-center justify-center rounded-[14px] border border-[var(--mino-border)] bg-[var(--mino-field)] text-lg font-semibold text-[var(--mino-ink)] shadow-none transition active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]">
                        {key === 'backspace' ? <Delete className="h-5 w-5" aria-hidden="true" /> : key}
                      </button>
                    ))}
                  </div>

                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-slate-700">Choose a category</span>
                      <button type="button" onClick={() => setShowNewCat((current) => !current)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[var(--mino-accent)] hover:bg-[var(--mino-field)]">
                        <Plus className="h-3.5 w-3.5" /> {showNewCat ? 'Close' : 'New category'}
                      </button>
                    </div>
                    {showNewCat && (
                      <div className="flex gap-2">
                        <input value={newCatName} onChange={(event) => setNewCatName(event.target.value)} maxLength={28} placeholder="Category name" className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/90 bg-white/80 px-3 text-sm text-slate-900" />
                        <button type="button" disabled={!newCatName.trim()} onClick={() => {
                          const created = onAddCategory({ name: newCatName.trim(), type, icon: newCatIcon });
                          if (created) { setCategoryId(created.id); setNewCatName(''); setShowNewCat(false); }
                        }} className="mino-primary-action min-h-11 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">Add</button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {quickAddCategories.map((cat) => {
                        const selected = categoryId === cat.id;
                        return (
                          <button key={cat.id} type="button" aria-pressed={selected} onClick={() => handleSelectCategory(cat.id)} className={`btn-tactile inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${selected ? 'shadow-none' : 'hover:brightness-[.99]'}`} style={{borderColor:selected?getCategoryColor(cat,categories).strong:getCategoryColor(cat,categories).tile,backgroundColor:getCategoryColor(cat,categories).tile,color:getCategoryColor(cat,categories).strong}}>
                            <CategoryBadge icon={cat.icon} type={cat.type} category={cat} categories={categories} isCustom={cat.type === 'expense' && !cat.isDefault} selected={selected} size="sm" />
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                    {categoryId && relevantSubcategories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {relevantSubcategories.map((sub) => (
                          <button key={sub.id} type="button" aria-pressed={subcategoryId === sub.id} onClick={() => setSubcategoryId(subcategoryId === sub.id ? '' : sub.id)} className={`min-h-9 rounded-full border px-3 text-[11px] ${subcategoryId === sub.id ? 'border-[var(--mino-accent)] bg-[var(--mino-subtle)] text-[var(--mino-accent)]' : 'border-[var(--mino-border)] bg-white text-[var(--mino-secondary)]'}`}>{sub.name}</button>
                        ))}
                      </div>
                    )}
                  </section>

                  <div className="border-t border-[#111111]/[0.06] pt-2">
                    <button type="button" aria-expanded={showQuickDetails} onClick={() => setShowQuickDetails((current) => !current)} className="flex min-h-10 w-full items-center justify-between text-xs font-medium text-slate-600">
                      More details <span className="text-[var(--mino-accent)]">{showQuickDetails ? 'Hide' : 'Optional'}</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {showQuickDetails && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-3 pb-2">
                          <div>
                            <label htmlFor="tx-description" className="mb-1.5 block text-[11px] font-medium text-slate-600">Description</label>
                            <input id="tx-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Coffee, groceries..." maxLength={80} className="min-h-11 w-full rounded-xl border border-white/90 bg-white/80 px-3.5 text-sm text-slate-900" />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label htmlFor="tx-payment-method" className="mb-1.5 block text-[11px] font-medium text-slate-600">Payment method</label>
                              <select id="tx-payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod | '')} className="min-h-11 w-full rounded-xl border border-white/90 bg-white/80 px-2 text-xs text-slate-900">
                                <option value="">Not specified</option>
                                {PAYMENT_METHODS.map((method) => <option key={method.id} value={method.id}>{method.label}</option>)}
                              </select>
                            </div>
                            <div>
                              <label htmlFor="tx-date" className="mb-1.5 block text-[11px] font-medium text-slate-600">Date</label>
                              <input id="tx-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-white/90 bg-white/80 px-2 text-xs text-slate-900" />
                            </div>
                          </div>
                          <div>
                            <label htmlFor="tx-notes" className="mb-1.5 block text-[11px] font-medium text-slate-600">Notes</label>
                            <textarea id="tx-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note..." maxLength={300} className="w-full rounded-xl border border-white/90 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </form>
            ) : (
            <form
              id="transaction-form"
              onSubmit={handleSubmit}
              className="transaction-modal-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y"
            >
              <div className="px-5 pb-6 pt-1 space-y-4">
                {/* 1. Large Amount Input */}
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <label
                    htmlFor="tx-amount"
                    className="block text-[12px] font-medium text-slate-600 "
                  >
                    Amount
                  </label>
                  <div
                    className={`mt-1 flex items-baseline gap-2 border-b pb-1.5 transition-colors duration-200 ${
                      type === 'expense'
                        ? 'border-[#111111]/[0.1]  focus-within:border-[var(--mino-border)] '
                        : 'border-[#111111]/[0.1]  focus-within:border-[var(--mino-border)] '
                    }`}
                  >
                    <span className="text-[28px] font-medium text-slate-500  select-none">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      ref={amountRef}
                      id="tx-amount"
                      type="text"
                      inputMode={currencyMeta.decimals === 0 ? 'numeric' : 'decimal'}
                      placeholder="0"
                      value={amountInput ? amountInput.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      aria-invalid={Boolean(error && error.toLowerCase().includes('amount'))}
                      aria-describedby={error && error.toLowerCase().includes('amount') ? 'transaction-form-error' : undefined}
                      className="w-full min-w-0 bg-transparent text-[38px] font-semibold tracking-[-0.03em] leading-[1.1] tabular-nums text-slate-900  placeholder:text-slate-900/20  focus:outline-none"
                    />
                  </div>
                  <AnimatePresence>
                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        id="transaction-form-error"
                        role="alert"
                        className="mt-2 text-xs text-[var(--mino-secondary)] "
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                  {(!categoryId || !(Number.parseFloat(amountInput.replace(/,/g, '')) > 0)) && (
                    <p className="mt-2 text-[11px] text-slate-600 ">
                      Enter an amount and choose a category to save.
                    </p>
                  )}
                </div>

                {/* 2. Expense / Income Segmented Control */}
                <LayoutGroup id="tx-type-switch">
                  <div
                    role="group"
                    aria-label="Transaction type"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/75  border border-white/85 "
                  >
                    {(['expense', 'income'] as const).map((option) => {
                      const active = type === option;
                      const pillStyle =
                        option === 'expense'
                          ? 'bg-[var(--mino-subtle)]  border-[var(--mino-border)] '
                          : 'bg-[var(--mino-field)]  border-[var(--mino-border)] ';
                      const textStyle =
                        option === 'expense'
                          ? 'text-[var(--mino-expense)] '
                          : 'text-[var(--mino-income)] ';

                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleTypeChange(option)}
                          className={`relative btn-tactile min-h-11 rounded-lg text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] ${
                            active
                              ? textStyle
                              : 'text-slate-600  hover:text-slate-900 '
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="tx-type-pill"
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className={`absolute inset-0 rounded-lg border ${pillStyle}`}
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{option}</span>
                        </button>
                      );
                    })}
                  </div>
                </LayoutGroup>

                {/* 3. Category Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-medium text-slate-600 ">
                      Category
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewCat((prev) => !prev);
                        setIconManuallyPicked(false);
                        setNewCatIcon(suggestCategoryIcon('', type));
                      }}
                      className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[var(--mino-accent)]  hover:opacity-80 min-h-11 px-1 rounded focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      {showNewCat ? 'Cancel' : 'New category'}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showNewCat && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="mb-3 p-3 rounded-xl bg-[var(--mino-field)]  border border-[var(--mino-border)]  space-y-2.5"
                      >
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newCatName}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewCatName(val);
                              if (!iconManuallyPicked) {
                                setNewCatIcon(suggestCategoryIcon(val, type));
                              }
                            }}
                            placeholder="Category name"
                            maxLength={24}
                            className="flex-1 min-w-0 min-h-11 px-3 rounded-lg bg-white  border border-[#111111]/[0.1]  text-sm focus:outline-none focus:border-[var(--mino-border)]"
                          />
                          <button
                            type="button"
                            onClick={handleCreateCategory}
                            disabled={!newCatName.trim()}
                            className="btn-tactile min-h-11 px-3.5 rounded-lg bg-[var(--mino-field)]  border border-[var(--mino-border)] disabled:opacity-40 text-[var(--mino-accent)]  text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            Add
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORY_ICON_OPTIONS.slice(0, 12).map((opt) => (
                            <button
                              key={opt.name}
                              type="button"
                              onClick={() => {
                                setNewCatIcon(opt.name);
                                setIconManuallyPicked(true);
                              }}
                              aria-label={`Select ${opt.label} icon`}
                              className={`btn-tactile w-8 h-8 rounded-lg flex items-center justify-center ${
                                newCatIcon === opt.name
                                  ? 'bg-[var(--mino-accent)]/45  text-slate-900  border border-[var(--mino-border)]'
                                  : 'bg-white  text-slate-600 '
                              }`}
                            >
                              <CategoryIcon name={opt.name} className="w-4 h-4" />
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div
                    key={type}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-2 gap-1.5"
                  >
                    {filteredCategories.map((cat) => {
                      const selected = categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleSelectCategory(cat.id)}
                          aria-pressed={selected}
                          className={`btn-tactile min-h-[44px] px-2.5 py-2 rounded-xl flex items-center gap-2 text-left text-[13.5px] border focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] ${selected ? 'font-medium shadow-none' : 'hover:brightness-[.99]'}`} style={{borderColor:selected?getCategoryColor(cat,categories).strong:getCategoryColor(cat,categories).tile,backgroundColor:getCategoryColor(cat,categories).tile,color:getCategoryColor(cat,categories).strong}}
                        >
                          <CategoryBadge
                            icon={cat.icon}
                            type={cat.type}
                            category={cat}
                            categories={categories}
                            isCustom={cat.type === 'expense' && !cat.isDefault}
                            selected={selected}
                            size="sm"
                          />
                          <span className="truncate">{cat.name}</span>
                        </button>
                      );
                    })}
                  </motion.div>
                </div>

                {/* 4. Subcategory Selector */}
                {categoryId && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[12px] font-medium text-slate-600 ">
                        Subcategory (optional)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNewSubcat((prev) => !prev)}
                        className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[var(--mino-accent)]  hover:opacity-80 min-h-11 px-1 rounded focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {showNewSubcat ? 'Cancel' : 'New subcategory'}
                      </button>
                    </div>

                    <AnimatePresence>
                      {showNewSubcat && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                          className="mb-2.5 flex gap-2"
                        >
                          <input
                            type="text"
                            value={newSubcatName}
                            onChange={(e) => setNewSubcatName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCreateSubcategory();
                              }
                            }}
                            placeholder="Subcategory name"
                            maxLength={28}
                            aria-label="New subcategory name"
                            className="flex-1 min-w-0 min-h-11 px-3 rounded-xl bg-white  border border-[#111111]/[0.1]  text-sm focus:outline-none focus:border-[var(--mino-border)]"
                          />
                          <button
                            type="button"
                            onClick={handleCreateSubcategory}
                            disabled={!newSubcatName.trim()}
                            className="btn-tactile min-h-11 px-3.5 rounded-xl bg-[var(--mino-field)]  border border-[var(--mino-border)] disabled:opacity-40 text-[var(--mino-accent)]  text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            Add
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {relevantSubcategories.length > 0 && (
                      <motion.div
                        key={categoryId}
                        initial={{ opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        role="group"
                        aria-label="Subcategory"
                        className="flex flex-wrap gap-1.5"
                      >
                        {relevantSubcategories.map((sub) => {
                          const active = subcategoryId === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSubcategoryId(active ? '' : sub.id)}
                              className={`btn-tactile min-h-11 px-3 py-1.5 rounded-xl text-[13px] border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)] ${
                                active
                                  ? 'bg-[var(--mino-subtle)] border-[var(--mino-accent)]/30 text-[var(--mino-accent)]  font-medium'
                                  : 'bg-white/75  border-white/85  text-slate-600  hover:bg-[var(--mino-field)] '
                              }`}
                            >
                              {sub.name}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </div>
                )}

                {/* 5 & 6. Payment Method & Date */}
                <div className="grid grid-cols-1 gap-3.5">
                  <div>
                    <label
                      htmlFor="tx-payment-method"
                      className="block text-[12px] font-medium text-slate-600  mb-1.5"
                    >
                      Payment method (optional)
                    </label>
                    <select
                      id="tx-payment-method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod | '')}
                      className="box-border w-full min-w-0 max-w-full min-h-[44px] appearance-none px-3.5 rounded-xl bg-white/85  border border-white/90  text-sm text-slate-900  focus:outline-none focus:border-[var(--mino-border)] transition-colors duration-150"
                    >
                      <option value="" className="bg-white ">
                        Not specified
                      </option>
                      {PAYMENT_METHODS.map((pm) => (
                        <option
                          key={pm.id}
                          value={pm.id}
                          className="bg-white "
                        >
                          {pm.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tx-date"
                      className="block text-[12px] font-medium text-slate-600  mb-1.5"
                    >
                      Date
                    </label>
                    <input
                      id="tx-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="box-border w-full min-w-0 max-w-full min-h-[44px] appearance-none px-3.5 rounded-xl bg-white/85  border border-white/90  text-sm text-slate-900  focus:outline-none focus:border-[var(--mino-border)] transition-colors duration-150"
                    />
                  </div>
                </div>

                {/* Title / Description (optional) */}
                <div>
                  <label
                    htmlFor="tx-description"
                    className="block text-[12px] font-medium text-slate-600  mb-1.5"
                  >
                    Description (optional)
                  </label>
                  <input
                    id="tx-description"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Coffee, groceries..."
                    maxLength={80}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/85  border border-white/90  text-sm text-slate-900  placeholder:text-slate-500 focus:outline-none focus:border-[var(--mino-border)] transition-colors duration-150"
                  />
                </div>

                {/* 7. Notes (optional multiline) */}
                <div>
                  <label
                    htmlFor="tx-notes"
                    className="block text-[12px] font-medium text-slate-600  mb-1.5"
                  >
                    Notes (optional)
                  </label>
                  <textarea
                    id="tx-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add a note..."
                    maxLength={300}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/85  border border-white/90  text-sm text-slate-900  placeholder:text-slate-500 focus:outline-none focus:border-[var(--mino-border)] transition-colors duration-150 resize-y min-h-[68px]"
                  />
                </div>
              </div>

            </form>
            )}

            {/* Fixed Bottom Save / Delete Bar */}
            <div className="shrink-0 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] border-t border-[#111111]/[0.06]  transaction-modal-footer space-y-2.5">
                <button
                  form="transaction-form"
                  type="submit"
                  disabled={!(Number.parseFloat(amountInput.replace(/,/g, '')) > 0)}
                  className="btn-tactile mino-primary-action w-full min-h-[48px] rounded-xl text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
                >
                  Save transaction
                </button>

                {editingTransaction && (
                    <button
                      type="button"
                      onClick={() => onDuplicate(editingTransaction)}
                      className="btn-tactile min-h-11 rounded-xl border border-[var(--mino-border)] bg-[var(--mino-field)] text-xs font-medium text-[var(--mino-ink)] hover:bg-[var(--mino-field)] focus-visible:outline-2 focus-visible:outline-[var(--mino-accent)]   "
                    >
                      <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                )}

                {editingTransaction && onDelete && (
                  <div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="btn-tactile w-full min-h-[44px] rounded-xl text-sm font-medium text-[var(--mino-secondary)]  hover:bg-[var(--mino-field)]  inline-flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        Delete transaction
                      </button>
                    ) : (
                      <div role="alertdialog" aria-labelledby="delete-transaction-title" className="rounded-xl bg-[var(--mino-field)] p-3 ">
                        <p id="delete-transaction-title" className="mb-2 text-center text-xs text-[var(--mino-secondary)] ">
                          Delete this transaction? This cannot be undone.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="btn-tactile min-h-[44px] rounded-xl bg-white  border border-[#111111]/[0.1]  text-sm font-medium text-slate-900 "
                          >
                            Keep transaction
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(editingTransaction.id);
                              onClose();
                            }}
                            className="btn-tactile min-h-[44px] rounded-xl bg-[var(--mino-field)] border border-[var(--mino-border)] text-[var(--mino-secondary)] text-sm font-medium"
                          >
                            Delete permanently
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
