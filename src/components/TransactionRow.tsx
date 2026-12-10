import React from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { Category, CurrencyCode, Subcategory, Transaction } from '../types/mino';
import { formatMoney, formatShortDate, getPaymentMethodLabel, getTodayLocalDate } from '../utils/format';
import { CategoryBadge } from './CategoryIcon';

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  categories?: Category[];
  subcategory?: Subcategory;
  currency: CurrencyCode;
  showDate?: boolean;
  onSelect: (transaction: Transaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  category,
  categories = [],
  subcategory,
  currency,
  showDate = true,
  onSelect,
}) => {
  const isIncome = transaction.type === 'income';
  const hasDescription = transaction.description.trim().length > 0;
  const title = hasDescription
    ? transaction.description
    : subcategory?.name || category?.name || 'Transaction';

  const subtitleParts: string[] = [];
  if (hasDescription) {
    if (category?.name) subtitleParts.push(category.name);
    if (subcategory?.name && subcategory.name !== category?.name) subtitleParts.push(subcategory.name);
  } else if (category?.name && category.name !== title) {
    subtitleParts.push(category.name);
  }
  const paymentLabel = getPaymentMethodLabel(transaction.paymentMethod);
  if (paymentLabel) subtitleParts.push(paymentLabel);

  const relativeDate = () => {
    const today = new Date(`${getTodayLocalDate()}T00:00:00`);
    const date = new Date(`${transaction.date}T00:00:00`);
    const days = Math.round((today.getTime() - date.getTime()) / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days > 1 && days < 7) return `${days} days ago`;
    return formatShortDate(transaction.date);
  };
  if (showDate) subtitleParts.push(relativeDate());

  const trimmedNotes = transaction.notes?.trim() ?? '';
  const isCustomSecondary = !isIncome && Boolean(category && !category.isDefault);

  return (
    <motion.button
      type="button"
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.985 }}
      onClick={() => onSelect(transaction)}
      className="w-full min-h-[60px] py-3 px-2 -mx-2 flex items-center justify-between gap-3.5 text-left transition-colors duration-150 hover:bg-white/60  active:bg-white/80  rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <CategoryBadge
          icon={category?.icon ?? 'tag'}
          type={transaction.type}
          category={category}
          categories={categories}
          isCustom={isCustomSecondary}
          size="md"
        />
        <div className="min-w-0">
          <div className="text-[15px] font-medium leading-snug text-slate-900  truncate">
            {title}
          </div>
          <div className="mt-0.5 text-[12.5px] leading-snug text-slate-500  truncate">
            {subtitleParts.join(' · ')}
          </div>
          {trimmedNotes && (
            <p className="mt-0.5 text-[12px] leading-snug text-slate-500  truncate">
              {trimmedNotes}
            </p>
          )}
        </div>
      </div>

      <div
        className={`inline-flex items-center gap-1 text-[15px] font-semibold tabular-nums shrink-0 transition-colors duration-200 ${
          isIncome ? 'text-[var(--mino-income)]' : 'text-[var(--mino-expense)]'
        }`}
      >
        {isIncome ? (
          <ArrowDownLeft className="h-[9px] w-[9px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <ArrowUpRight className="h-[9px] w-[9px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
        )}
        <span>{isIncome ? '+' : '−'}{formatMoney(transaction.amount, currency)}</span>
      </div>
    </motion.button>
  );
};
