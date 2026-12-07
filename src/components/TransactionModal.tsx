import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { PAYMENT_METHODS } from '../data/defaults';
import type {
  Category,
  CategoryIconName,
  CurrencyCode,
  PaymentMethod,
  Subcategory,
  Transaction,
  TransactionTemplate,
  TransactionType,
} from '../types/mino';
import { getCurrencyMeta, getTodayLocalDate, isValidLocalDate } from '../utils/format';
import type { TransactionTemplateInput } from '../hooks/useMinoStore';
import {
  CATEGORY_ICON_OPTIONS,
  CategoryBadge,
  CategoryIcon,
  suggestCategoryIcon,
} from './CategoryIcon';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  prefillTransaction: Transaction | TransactionTemplate | null;
  categories: Category[];
  subcategories: Subcategory[];
  currency: CurrencyCode;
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
  onSaveTemplate: (data: TransactionTemplateInput) => boolean;
  onDuplicate: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
  onAddCategory: (input: {
    name: string;
    type: TransactionType;
    icon: CategoryIconName;
  }) => Category | null;
  onAddSubcategory: (input: { categoryId: string; name: string }) => Subcategory | null;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  prefillTransaction,
  categories,
  subcategories,
  currency,
  onClose,
  onSave,
  onSaveTemplate,
  onDuplicate,
  onDelete,
  onAddCategory,
  onAddSubcategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('exp-food');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(getTodayLocalDate());
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [templateStatus, setTemplateStatus] = useState<string | null>(null);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconName>('tag');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);

  const [showNewSubcat, setShowNewSubcat] = useState(false);
  const [newSubcatName, setNewSubcatName] = useState('');

  const amountRef = useRef<HTMLInputElement>(null);
  const currencyMeta = getCurrencyMeta(currency);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const relevantSubcategories = useMemo(
    () => subcategories.filter((s) => s.categoryId === categoryId),
    [subcategories, categoryId]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    setTemplateStatus(null);
    setShowNewCat(false);
    setNewCatName('');
    setIconManuallyPicked(false);
    setShowNewSubcat(false);
    setNewSubcatName('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountInput(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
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
      setCategoryId(prefillTransaction.categoryId);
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
      setDate('date' in prefillTransaction ? prefillTransaction.date : getTodayLocalDate());
    } else {
      setType('expense');
      setAmountInput('');
      setCategoryId('exp-food');
      setSubcategoryId('');
      setPaymentMethod('');
      setDescription('');
      setNotes('');
      setDate(getTodayLocalDate());
      setTimeout(() => amountRef.current?.focus(), 80);
    }
  }, [isOpen, editingTransaction, prefillTransaction]);

  // Keep categoryId valid when type changes, and clear incompatible subcategoryId
  useEffect(() => {
    if (!isOpen) return;
    const exists = filteredCategories.some((c) => c.id === categoryId);
    if (!exists && filteredCategories.length > 0) {
      const nextCatId = filteredCategories[0].id;
      setCategoryId(nextCatId);
      setSubcategoryId('');
      setShowNewSubcat(false);
      setNewSubcatName('');
    }
  }, [type, filteredCategories, categoryId, isOpen]);

  // Clear subcategoryId if it no longer belongs to the selected category
  useEffect(() => {
    if (!isOpen || !subcategoryId) return;
    const belongs = subcategories.some(
      (s) => s.id === subcategoryId && s.categoryId === categoryId
    );
    if (!belongs) {
      setSubcategoryId('');
    }
  }, [categoryId, subcategoryId, subcategories, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number.parseFloat(amountInput);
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
    const saved = onSave({
      type,
      amount: rounded,
      categoryId,
      ...(subcategoryId ? { subcategoryId } : {}),
      description,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
      date,
    });
    if (!saved) {
      setError('This transaction could not be saved. Check its category and date.');
      return;
    }
    onClose();
  };

  const handleSaveTemplate = () => {
    const numeric = Number.parseFloat(amountInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter an amount greater than zero.');
      amountRef.current?.focus();
      return;
    }
    const amount = currencyMeta.decimals === 0
      ? Math.round(numeric)
      : Math.round(numeric * 100) / 100;
    if (amount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    const saved = onSaveTemplate({
      type,
      amount,
      categoryId,
      ...(subcategoryId ? { subcategoryId } : {}),
      description,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
    });
    if (saved) {
      setError(null);
      setTemplateStatus('Shortcut saved');
    } else {
      setError('This shortcut could not be saved. Check its category.');
    }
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#29252B]/28 backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transaction-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="tx-modal-sheet"
            initial={{ opacity: 0, y: 26, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full sm:max-w-md max-h-[92dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] glass-modal text-[#29252B] dark:text-[#F5F2F8] overflow-hidden"
          >
            {/* Mobile grab handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-9 h-1 rounded-full bg-[#29252B]/15 dark:bg-white/20" />
            </div>

            {/* Header */}
            <div className="px-5 pt-2 pb-3 sm:pt-5 flex items-center justify-between shrink-0">
              <h2 id="transaction-modal-title" className="text-[16px] font-semibold tracking-tight">
                {editingTransaction ? 'Edit transaction' : 'New transaction'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="btn-tactile min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-[#EEE9FA]/60 dark:hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
              >
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
              <div className="px-5 pb-6 space-y-5">
                {/* 1. Large Amount Input */}
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <label
                    htmlFor="tx-amount"
                    className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]"
                  >
                    Amount
                  </label>
                  <div
                    className={`mt-1 flex items-baseline gap-2 border-b pb-1.5 transition-colors duration-200 ${
                      type === 'expense'
                        ? 'border-[#29252B]/[0.1] dark:border-white/[0.12] focus-within:border-[#EABFD0] dark:focus-within:border-[#EABFD0]'
                        : 'border-[#29252B]/[0.1] dark:border-white/[0.12] focus-within:border-[#BBD3F0] dark:focus-within:border-[#BBD3F0]'
                    }`}
                  >
                    <span className="text-[28px] font-medium text-[#89838D] dark:text-[#A29CA8] select-none">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      ref={amountRef}
                      id="tx-amount"
                      type="text"
                      inputMode={currencyMeta.decimals === 0 ? 'numeric' : 'decimal'}
                      placeholder="0"
                      value={amountInput}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-[38px] font-semibold tracking-[-0.03em] leading-[1.1] tabular-nums text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#29252B]/20 dark:placeholder:text-white/20 focus:outline-none"
                    />
                  </div>
                  <AnimatePresence>
                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        role="alert"
                        className="mt-2 text-xs text-[#9B3B5E] dark:text-[#F1A3BE]"
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* 2. Expense / Income Segmented Control */}
                <LayoutGroup id="tx-type-switch">
                  <div
                    role="group"
                    aria-label="Transaction type"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/75 dark:bg-white/[0.05] border border-white/85 dark:border-white/[0.08]"
                  >
                    {(['expense', 'income'] as const).map((option) => {
                      const active = type === option;
                      const pillStyle =
                        option === 'expense'
                          ? 'bg-[#FCE8F0] dark:bg-[#EABFD0]/25 border-[#EABFD0]/75 dark:border-[#EABFD0]/35'
                          : 'bg-[#E5F0FC] dark:bg-[#BBD3F0]/25 border-[#BBD3F0]/75 dark:border-[#BBD3F0]/35';
                      const textStyle =
                        option === 'expense'
                          ? 'text-[#7A3B56] dark:text-[#F5C2D5]'
                          : 'text-[#2F5787] dark:text-[#BCD9FA]';

                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setType(option)}
                          className={`relative btn-tactile min-h-[42px] rounded-lg text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                            active
                              ? textStyle
                              : 'text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8]'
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
                    <span className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                      Category
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewCat((prev) => !prev);
                        setIconManuallyPicked(false);
                        setNewCatIcon(suggestCategoryIcon('', type));
                      }}
                      className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 min-h-[32px] px-1 rounded focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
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
                        className="mb-3 p-3 rounded-xl bg-[#EEE9FA]/60 dark:bg-white/[0.05] border border-[#C9B9E8]/45 dark:border-white/[0.08] space-y-2.5"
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
                            className="flex-1 min-w-0 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#1E1D26] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm focus:outline-none focus:border-[#C9B9E8]"
                          />
                          <button
                            type="button"
                            onClick={handleCreateCategory}
                            disabled={!newCatName.trim()}
                            className="btn-tactile min-h-[40px] px-3.5 rounded-lg bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-40 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1"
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
                                  ? 'bg-[#C9B9E8]/45 dark:bg-[#C9B9E8]/30 text-[#29252B] dark:text-[#F5F2F8] border border-[#C9B9E8]'
                                  : 'bg-white dark:bg-[#24232E] text-[#6D6771] dark:text-[#A29CA8]'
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
                    className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                  >
                    {filteredCategories.map((cat) => {
                      const selected = categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleSelectCategory(cat.id)}
                          aria-pressed={selected}
                          className={`btn-tactile min-h-[44px] px-2.5 py-2 rounded-xl flex items-center gap-2 text-left text-[13.5px] border focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                            selected
                              ? 'bg-[#EEE9FA]/95 dark:bg-[#C9B9E8]/24 border-[#C9B9E8] dark:border-[#C9B9E8]/55 text-[#3F3163] dark:text-[#F5F2F8] font-medium shadow-[0_2px_10px_-4px_rgba(94,75,138,0.18)]'
                              : 'bg-white/75 dark:bg-white/[0.04] border-white/85 dark:border-white/[0.1] text-[#29252B] dark:text-[#F5F2F8] hover:bg-[#EEE9FA]/45 dark:hover:bg-white/[0.07]'
                          }`}
                        >
                          <CategoryBadge
                            icon={cat.icon}
                            type={cat.type}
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
                      <span className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                        Subcategory (optional)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNewSubcat((prev) => !prev)}
                        className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 min-h-[32px] px-1 rounded focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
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
                            className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1E1D26] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm focus:outline-none focus:border-[#C9B9E8]"
                          />
                          <button
                            type="button"
                            onClick={handleCreateSubcategory}
                            disabled={!newSubcatName.trim()}
                            className="btn-tactile min-h-[40px] px-3.5 rounded-xl bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-40 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1"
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
                              className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl text-[13px] border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
                                active
                                  ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] dark:border-[#C9B9E8]/55 text-[#3F3163] dark:text-[#F5F2F8] font-medium'
                                  : 'bg-white/75 dark:bg-white/[0.04] border-white/85 dark:border-white/[0.1] text-[#6D6771] dark:text-[#B5AFBC] hover:bg-[#EEE9FA]/45 dark:hover:bg-white/[0.07]'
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="tx-payment-method"
                      className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1.5"
                    >
                      Payment method (optional)
                    </label>
                    <select
                      id="tx-payment-method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod | '')}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150"
                    >
                      <option value="" className="bg-[#FFFAF8] dark:bg-[#191820]">
                        Not specified
                      </option>
                      {PAYMENT_METHODS.map((pm) => (
                        <option
                          key={pm.id}
                          value={pm.id}
                          className="bg-[#FFFAF8] dark:bg-[#191820]"
                        >
                          {pm.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tx-date"
                      className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1.5"
                    >
                      Date
                    </label>
                    <input
                      id="tx-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150"
                    />
                  </div>
                </div>

                {/* Title / Description (optional) */}
                <div>
                  <label
                    htmlFor="tx-description"
                    className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1.5"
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
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150"
                  />
                </div>

                {/* 7. Notes (optional multiline) */}
                <div>
                  <label
                    htmlFor="tx-notes"
                    className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1.5"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8] transition-colors duration-150 resize-y min-h-[68px]"
                  />
                </div>
              </div>

              {/* 8. Sticky Bottom Save / Delete Bar */}
              <div className="mt-auto px-5 py-4 pb-safe border-t border-[#29252B]/[0.06] dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.03] backdrop-blur-md space-y-2.5 shrink-0">
                <button
                  type="submit"
                  className="btn-tactile w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/30 dark:via-[#C9B9E8]/30 dark:to-[#BBD3F0]/30 border border-[#C9B9E8]/75 dark:border-[#C9B9E8]/40 hover:brightness-[0.98] text-[#29252B] dark:text-[#F5F2F8] text-[15px] font-semibold shadow-[0_6px_18px_-8px_rgba(94,75,138,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
                >
                  Save transaction
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveTemplate}
                    className="btn-tactile min-h-[42px] rounded-xl border border-[#C9B9E8]/60 bg-[#EEE9FA]/55 text-xs font-medium text-[#4B3B78] hover:bg-[#EEE9FA]/80 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:border-[#C9B9E8]/30 dark:bg-[#C9B9E8]/10 dark:text-[#D5C7F2]"
                  >
                    <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                    Save as shortcut
                  </button>
                  {editingTransaction ? (
                    <button
                      type="button"
                      onClick={() => onDuplicate(editingTransaction)}
                      className="btn-tactile min-h-[42px] rounded-xl border border-[#BBD3F0]/70 bg-[#E5F0FC]/55 text-xs font-medium text-[#2F5787] hover:bg-[#E5F0FC]/85 focus-visible:outline-2 focus-visible:outline-[#C9B9E8] dark:border-[#BBD3F0]/30 dark:bg-[#BBD3F0]/10 dark:text-[#A9CEF7]"
                    >
                      <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                  ) : <span aria-hidden="true" />}
                </div>
                {templateStatus && (
                  <p role="status" className="text-center text-[11px] text-[#5E4B8A] dark:text-[#D5C7F2]">
                    {templateStatus}
                  </p>
                )}

                {editingTransaction && onDelete && (
                  <div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="btn-tactile w-full min-h-[44px] rounded-xl text-sm font-medium text-[#9B3B5E] dark:text-[#F1A3BE] hover:bg-[#FCE8F0]/70 dark:hover:bg-[#EABFD0]/10 inline-flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        Delete transaction
                      </button>
                    ) : (
                      <div role="alertdialog" aria-labelledby="delete-transaction-title" className="rounded-xl bg-[#FCE8F0]/55 p-3 dark:bg-[#EABFD0]/[0.08]">
                        <p id="delete-transaction-title" className="mb-2 text-center text-xs text-[#7A2948] dark:text-[#F8C4D7]">
                          Delete this transaction? This cannot be undone.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="btn-tactile min-h-[44px] rounded-xl bg-white dark:bg-white/[0.05] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
                          >
                            Keep transaction
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(editingTransaction.id);
                              onClose();
                            }}
                            className="btn-tactile min-h-[44px] rounded-xl bg-[#FCE8F0] dark:bg-[#EABFD0]/30 border border-[#EABFD0] text-[#7A2948] dark:text-[#F8C4D7] text-sm font-medium"
                          >
                            Delete permanently
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
