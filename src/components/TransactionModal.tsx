import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MinoCheckIcon,
  MinoChevronDownIcon,
  MinoCloseIcon,
  MinoPlusIcon,
  MinoTrashIcon,
} from './MinoIcons';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import type {
  Category,
  CategoryIconName,
  CurrencyCode,
  PaymentMethod,
  PaymentMethodItem,
  Subcategory,
  Transaction,
  TransactionType,
} from '../types/mino';
import { formatMoney, getCurrencyMeta, getTodayLocalDate, roundCurrencyAmount } from '../utils/format';
import {
  buildCommonSuggestions,
  getPreferredPaymentMethod,
  type SuggestedEntry,
} from '../utils/suggestions';
import { CategoryBadge, suggestCategoryIcon } from './CategoryIcon';
import { PaymentMethodLogo } from './PaymentMethodLogo';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  defaultDate?: string;
  transactions: Transaction[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentMethods: PaymentMethodItem[];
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
    receiptImage?: string;
  }) => void;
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
  defaultDate,
  transactions,
  categories,
  subcategories,
  paymentMethods,
  currency,
  onClose,
  onSave,
  onDelete,
  onAddCategory,
  onAddSubcategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('exp-food');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [paymentTouched, setPaymentTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(getTodayLocalDate());

  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [showNewSubcat, setShowNewSubcat] = useState(false);
  const [newSubcatName, setNewSubcatName] = useState('');
  const [showPaymentPicker, setShowPaymentPicker] = useState(false);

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

  const commonSuggestions = useMemo(() => {
    if (editingTransaction) return [];
    const scoped = buildCommonSuggestions(transactions, type, undefined, 5);
    const q = description.trim().toLowerCase();
    if (!q) return scoped.slice(0, 3);
    return scoped.filter((s) => s.description.toLowerCase().includes(q)).slice(0, 3);
  }, [transactions, type, description, editingTransaction]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    setShowNewCat(false);
    setNewCatName('');
    setShowNewSubcat(false);
    setNewSubcatName('');
    setShowPaymentPicker(false);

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
      setPaymentTouched(true);
      setDescription(editingTransaction.description ?? '');
      setNotes(editingTransaction.notes ?? '');
      setDate(editingTransaction.date);
    } else {
      const initialCat = 'exp-food';
      setType('expense');
      setAmountInput('');
      setCategoryId(initialCat);
      setSubcategoryId('');
      setPaymentMethod(getPreferredPaymentMethod(transactions, 'expense', initialCat));
      setPaymentTouched(false);
      setDescription('');
      setNotes('');
      setDate(defaultDate || getTodayLocalDate());
      setTimeout(() => amountRef.current?.focus(), 80);
    }
  }, [isOpen, editingTransaction, defaultDate]);

  useEffect(() => {
    if (!isOpen) return;
    const exists = filteredCategories.some((c) => c.id === categoryId);
    if (!exists && filteredCategories.length > 0) {
      const nextCatId = filteredCategories[0].id;
      setCategoryId(nextCatId);
      setSubcategoryId('');
      setShowNewSubcat(false);
      setNewSubcatName('');
      if (!editingTransaction && !paymentTouched) {
        setPaymentMethod(getPreferredPaymentMethod(transactions, type, nextCatId));
      }
    }
  }, [type, filteredCategories, categoryId, isOpen, editingTransaction, paymentTouched, transactions]);

  useEffect(() => {
    if (!isOpen || !subcategoryId) return;
    const belongs = subcategories.some(
      (s) => s.id === subcategoryId && s.categoryId === categoryId
    );
    if (!belongs) {
      setSubcategoryId('');
    }
  }, [categoryId, subcategoryId, subcategories, isOpen]);

  const selectedPaymentMethod = useMemo(
    () => paymentMethods.find((pm) => pm.id === paymentMethod),
    [paymentMethods, paymentMethod]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPaymentPicker) {
          setShowPaymentPicker(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, showPaymentPicker]);

  const handleSelectCategory = (nextCategoryId: string) => {
    if (nextCategoryId !== categoryId) {
      setCategoryId(nextCategoryId);
      setSubcategoryId('');
      setShowNewSubcat(false);
      setNewSubcatName('');
      if (!editingTransaction && !paymentTouched) {
        setPaymentMethod(getPreferredPaymentMethod(transactions, type, nextCategoryId));
      }
    }
  };

  const handleApplySuggestion = (entry: SuggestedEntry) => {
    setError(null);
    setType(entry.type);
    setCategoryId(entry.categoryId);
    setSubcategoryId(entry.subcategoryId ?? '');
    if (entry.paymentMethod) {
      setPaymentMethod(entry.paymentMethod);
      setPaymentTouched(true);
    }
    setDescription(entry.description);
    if (!amountInput.trim()) {
      setAmountInput(String(entry.amount));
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
      setError('Enter an amount.');
      amountRef.current?.focus();
      return;
    }
    const rounded = roundCurrencyAmount(numeric, currency);
    if (rounded <= 0) {
      setError('Enter an amount.');
      return;
    }
    const finalDate = date || getTodayLocalDate();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(finalDate)) {
      setError('Invalid date.');
      return;
    }

    const trimmedNotes = notes.trim();
    onSave({
      type,
      amount: rounded,
      categoryId,
      ...(subcategoryId ? { subcategoryId } : {}),
      description,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
      ...(editingTransaction?.receiptImage
        ? { receiptImage: editingTransaction.receiptImage }
        : {}),
      date: finalDate,
    });
    onClose();
  };

  const handleCreateCategory = () => {
    const created = onAddCategory({
      name: newCatName,
      type,
      icon: suggestCategoryIcon(newCatName, type),
    });
    if (created) {
      setCategoryId(created.id);
      setSubcategoryId('');
      setNewCatName('');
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
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-9 h-1 rounded-full bg-[#29252B]/15 dark:bg-white/20" />
            </div>

            <div className="px-5 pt-2 pb-3 sm:pt-5 flex items-center justify-between gap-2 shrink-0">
              <h2 id="transaction-modal-title" className="text-[16px] font-semibold tracking-tight">
                {editingTransaction ? 'Edit' : 'New'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="btn-tactile min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#6D6771] dark:text-[#A29CA8] hover:text-[#29252B] dark:hover:text-[#F5F2F8] hover:bg-[#EEE9FA]/60 dark:hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-[#C9B9E8]"
              >
                <MinoCloseIcon className="w-5 h-5" strokeWidth={1.85} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
              <div className="px-5 pb-6 space-y-4">
                {/* Amount */}
                <div className="glass-subtle rounded-2xl px-4 py-3">
                  <div
                    className={`flex items-baseline gap-2 border-b pb-1 transition-colors duration-200 ${
                      type === 'expense'
                        ? 'border-[#29252B]/[0.1] dark:border-white/[0.12] focus-within:border-[#EABFD0]'
                        : 'border-[#29252B]/[0.1] dark:border-white/[0.12] focus-within:border-[#BBD3F0]'
                    }`}
                  >
                    <span className="text-[28px] font-medium text-[#89838D] dark:text-[#A29CA8] select-none">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      ref={amountRef}
                      id="tx-amount"
                      aria-label="Amount"
                      type="text"
                      inputMode={currencyMeta.decimals === 0 ? 'numeric' : 'decimal'}
                      placeholder="0"
                      value={amountInput}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-[38px] font-semibold tracking-[-0.03em] leading-[1.1] tabular-nums text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#29252B]/20 dark:placeholder:text-white/20 focus:outline-none"
                    />
                  </div>
                  {error && (
                    <p role="alert" className="mt-2 text-xs text-[#9B3B5E] dark:text-[#F1A3BE]">
                      {error}
                    </p>
                  )}
                </div>

                {/* Expense / Income */}
                <LayoutGroup id="tx-type-switch">
                  <div
                    role="group"
                    aria-label="Type"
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
                          className={`relative btn-tactile min-h-[40px] rounded-lg text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-[#C9B9E8] ${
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

                {/* Recent quick suggestions */}
                {!editingTransaction && commonSuggestions.length > 0 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                    {commonSuggestions.map((entry) => (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => handleApplySuggestion(entry)}
                        className="btn-tactile min-h-[34px] px-3 rounded-xl bg-white/75 dark:bg-white/[0.05] border border-white/85 dark:border-white/[0.09] hover:border-[#C9B9E8] text-xs font-medium text-[#29252B] dark:text-[#F5F2F8] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                      >
                        <span>{entry.description}</span>
                        <span className="text-[11px] tabular-nums text-[#89838D] dark:text-[#A29CA8]">
                          {formatMoney(entry.amount, currency)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Category */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                      Category
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNewCat((prev) => !prev)}
                      className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 min-h-[32px] px-1 rounded"
                    >
                      <MinoPlusIcon className="w-3.5 h-3.5" strokeWidth={2} />
                      {showNewCat ? 'Cancel' : 'New'}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showNewCat && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="mb-2.5 flex gap-2"
                      >
                        <input
                          type="text"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="Category name"
                          maxLength={24}
                          className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1E1D26] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm focus:outline-none focus:border-[#C9B9E8]"
                        />
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          disabled={!newCatName.trim()}
                          className="btn-tactile min-h-[40px] px-3.5 rounded-xl bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-40 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1"
                        >
                          <MinoCheckIcon className="w-3.5 h-3.5" strokeWidth={2} />
                          Add
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {filteredCategories.map((cat) => {
                      const selected = categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleSelectCategory(cat.id)}
                          aria-pressed={selected}
                          className={`btn-tactile min-h-[44px] px-2.5 py-2 rounded-xl flex items-center gap-2 text-left text-[13.5px] border ${
                            selected
                              ? 'bg-[#EEE9FA]/95 dark:bg-[#C9B9E8]/24 border-[#C9B9E8] dark:border-[#C9B9E8]/55 text-[#3F3163] dark:text-[#F5F2F8] font-medium'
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
                  </div>
                </div>

                {/* Subcategory */}
                {categoryId && (relevantSubcategories.length > 0 || showNewSubcat) && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8]">
                        Subcategory
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNewSubcat((prev) => !prev)}
                        className="btn-tactile inline-flex items-center gap-1 text-xs font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:opacity-80 min-h-[32px] px-1 rounded"
                      >
                        <MinoPlusIcon className="w-3.5 h-3.5" strokeWidth={2} />
                        {showNewSubcat ? 'Cancel' : 'New'}
                      </button>
                    </div>

                    <AnimatePresence>
                      {showNewSubcat && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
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
                            className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1E1D26] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm focus:outline-none focus:border-[#C9B9E8]"
                          />
                          <button
                            type="button"
                            onClick={handleCreateSubcategory}
                            disabled={!newSubcatName.trim()}
                            className="btn-tactile min-h-[40px] px-3.5 rounded-xl bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border border-[#C9B9E8]/70 disabled:opacity-40 text-[#3F3163] dark:text-[#F5F2F8] text-xs font-medium inline-flex items-center gap-1"
                          >
                            <MinoCheckIcon className="w-3.5 h-3.5" strokeWidth={2} />
                            Add
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div role="group" aria-label="Subcategory" className="flex flex-wrap gap-1.5">
                      {relevantSubcategories.map((sub) => {
                        const active = subcategoryId === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSubcategoryId(active ? '' : sub.id)}
                            className={`btn-tactile min-h-[36px] px-3 py-1 rounded-xl text-[13px] border ${
                              active
                                ? 'bg-[#EEE9FA] dark:bg-[#C9B9E8]/25 border-[#C9B9E8] dark:border-[#C9B9E8]/55 text-[#3F3163] dark:text-[#F5F2F8] font-medium'
                                : 'bg-white/75 dark:bg-white/[0.04] border-white/85 dark:border-white/[0.1] text-[#6D6771] dark:text-[#B5AFBC]'
                            }`}
                          >
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Payment & Date */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="tx-payment-method"
                        className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1"
                      >
                        Payment
                      </label>
                      <button
                        id="tx-payment-method"
                        type="button"
                        onClick={() => setShowPaymentPicker((v) => !v)}
                        aria-expanded={showPaymentPicker}
                        aria-haspopup="listbox"
                        className={`w-full min-h-[42px] px-3 rounded-xl border text-sm flex items-center justify-between gap-2 text-left transition-colors focus:outline-none ${
                          showPaymentPicker
                            ? 'bg-white border-[#C9B9E8] text-[#29252B]'
                            : 'bg-white/85 dark:bg-white/[0.05] border-white/90 dark:border-white/[0.12] text-[#29252B] dark:text-[#F5F2F8] hover:border-[#C9B9E8]/70'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {selectedPaymentMethod ? (
                            <>
                              <PaymentMethodLogo
                                methodId={selectedPaymentMethod.id}
                                label={selectedPaymentMethod.label}
                                size="sm"
                              />
                              <span className="truncate">{selectedPaymentMethod.label}</span>
                            </>
                          ) : (
                            <span className="text-[#89838D] truncate">None</span>
                          )}
                        </span>
                        <MinoChevronDownIcon
                          className={`w-4 h-4 shrink-0 text-[#6D6771] transition-transform duration-150 ${
                            showPaymentPicker ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.85}
                        />
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="tx-date"
                        className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1"
                      >
                        Date
                      </label>
                      <input
                        id="tx-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        required
                        className="w-full min-h-[42px] px-3 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] focus:outline-none focus:border-[#C9B9E8]"
                      />
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {showPaymentPicker && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.16 }}
                        className="overflow-hidden"
                      >
                        <div
                          role="listbox"
                          aria-label="Payment methods"
                          className="glass-subtle rounded-2xl p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5"
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={paymentMethod === ''}
                            onClick={() => {
                              setPaymentMethod('');
                              setPaymentTouched(true);
                              setShowPaymentPicker(false);
                            }}
                            className={`btn-tactile min-h-[40px] px-2.5 rounded-xl text-xs font-medium flex items-center gap-2 text-left transition-colors ${
                              paymentMethod === ''
                                ? 'bg-[#EEE9FA] border border-[#C9B9E8]/80 text-[#3F3163]'
                                : 'bg-white/75 border border-white/90 text-[#6D6771] hover:bg-white'
                            }`}
                          >
                            <span className="w-[18px] h-[18px] rounded-[5px] border border-dashed border-[#C7C0CE] shrink-0" />
                            <span className="truncate">None</span>
                          </button>

                          {paymentMethods.map((pm) => {
                            const selected = paymentMethod === pm.id;
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setPaymentMethod(pm.id);
                                  setPaymentTouched(true);
                                  setShowPaymentPicker(false);
                                }}
                                className={`btn-tactile min-h-[40px] px-2.5 rounded-xl text-xs font-medium flex items-center gap-2 text-left transition-colors ${
                                  selected
                                    ? 'bg-[#EEE9FA] border border-[#C9B9E8]/80 text-[#3F3163]'
                                    : 'bg-white/75 border border-white/90 text-[#29252B] hover:bg-white'
                                }`}
                              >
                                <PaymentMethodLogo
                                  methodId={pm.id}
                                  label={pm.label}
                                  size="sm"
                                />
                                <span className="truncate">{pm.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Description & Note */}
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="tx-description"
                      className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1"
                    >
                      Description
                    </label>
                    <input
                      id="tx-description"
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Coffee, groceries..."
                      maxLength={80}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tx-notes"
                      className="block text-[12px] font-medium text-[#6D6771] dark:text-[#A29CA8] mb-1"
                    >
                      Note
                    </label>
                    <input
                      id="tx-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional note"
                      maxLength={300}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-white/[0.05] border border-white/90 dark:border-white/[0.12] text-sm text-[#29252B] dark:text-[#F5F2F8] placeholder:text-[#89838D] focus:outline-none focus:border-[#C9B9E8]"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-auto px-5 py-4 pb-safe border-t border-[#29252B]/[0.06] dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.03] backdrop-blur-md space-y-2 shrink-0">
                <button
                  type="submit"
                  className="btn-tactile w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] dark:from-[#EABFD0]/30 dark:via-[#C9B9E8]/30 dark:to-[#BBD3F0]/30 border border-[#C9B9E8]/75 dark:border-[#C9B9E8]/40 hover:brightness-[0.98] text-[#29252B] dark:text-[#F5F2F8] text-[15px] font-semibold"
                >
                  Save
                </button>

                {editingTransaction && onDelete && (
                  <div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="btn-tactile w-full min-h-[42px] rounded-xl text-sm font-medium text-[#9B3B5E] dark:text-[#F1A3BE] hover:bg-[#FCE8F0]/70 dark:hover:bg-[#EABFD0]/10 inline-flex items-center justify-center gap-1.5"
                      >
                        <MinoTrashIcon className="w-4 h-4" strokeWidth={1.75} />
                        Delete
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="btn-tactile min-h-[42px] rounded-xl bg-white dark:bg-white/[0.05] border border-[#29252B]/[0.1] dark:border-white/[0.12] text-sm font-medium text-[#29252B] dark:text-[#F5F2F8]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(editingTransaction.id);
                            onClose();
                          }}
                          className="btn-tactile min-h-[42px] rounded-xl bg-[#FCE8F0] dark:bg-[#EABFD0]/30 border border-[#EABFD0] text-[#7A2948] dark:text-[#F8C4D7] text-sm font-medium"
                        >
                          Confirm delete
                        </button>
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
