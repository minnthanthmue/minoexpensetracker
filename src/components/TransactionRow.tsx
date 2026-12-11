import React from 'react';
import { MinoRepeatIcon } from './MinoIcons';
import { motion } from 'motion/react';
import type {
  Category,
  CurrencyCode,
  DateFormatPreference,
  PaymentMethodItem,
  Subcategory,
  Transaction,
} from '../types/mino';
import { formatMoney, formatShortDate, getPaymentMethodLabel } from '../utils/format';
import { CategoryBadge } from './CategoryIcon';
import { PaymentMethodLogo } from './PaymentMethodLogo';

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  subcategory?: Subcategory;
  paymentMethods?: PaymentMethodItem[];
  dateFormat?: DateFormatPreference;
  currency: CurrencyCode;
  showDate?: boolean;
  onSelect: (transaction: Transaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  category,
  subcategory,
  paymentMethods,
  dateFormat = 'auto',
  currency,
  showDate = true,
  onSelect,
}) => {
  const isIncome = transaction.type === 'income';
  const hasDescription = transaction.description.trim().length > 0;
  const title = hasDescription
    ? transaction.description
    : subcategory?.name || category?.name || 'Transaction';

  const categoryParts = [category?.name || 'Other'];
  if (hasDescription && subcategory) {
    categoryParts.push(subcategory.name);
  }
  const paymentLabel = getPaymentMethodLabel(transaction.paymentMethod, paymentMethods);
  const dateLabel = showDate ? formatShortDate(transaction.date, dateFormat, currency) : null;

  const trimmedNotes = transaction.notes?.trim() ?? '';
  const isCustomSecondary = !isIncome && Boolean(category && !category.isDefault);
  const isAutoRecurring = Boolean(transaction.recurringId);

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
      className="w-full min-h-[60px] py-3 px-2 -mx-2 flex items-center justify-between gap-3.5 text-left transition-colors duration-150 hover:bg-white/60 dark:hover:bg-white/[0.04] active:bg-white/80 dark:active:bg-white/[0.06] rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <CategoryBadge
          icon={category?.icon ?? 'tag'}
          type={transaction.type}
          isCustom={isCustomSecondary}
          size="md"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[15px] font-medium leading-snug text-[#29252B] dark:text-[#F5F2F8] truncate">
              {title}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] leading-snug text-[#6D6771] dark:text-[#A29CA8] min-w-0">
            <span className="truncate">{categoryParts.join(' · ')}</span>
            {paymentLabel && (
              <span className="inline-flex items-center gap-1 shrink-0 min-w-0">
                <span aria-hidden="true">·</span>
                <PaymentMethodLogo
                  methodId={transaction.paymentMethod}
                  label={paymentLabel}
                  size="xs"
                />
                <span className="truncate max-w-[100px]">{paymentLabel}</span>
              </span>
            )}
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span aria-hidden="true">·</span>
                <span>{dateLabel}</span>
              </span>
            )}
            {isAutoRecurring && (
              <span
                className="inline-flex items-center gap-1 shrink-0 text-[11.5px] text-[#5E4B8A] dark:text-[#CBBBF0]"
                title="Automatically generated recurring transaction"
              >
                <span aria-hidden="true">·</span>
                <MinoRepeatIcon className="w-3 h-3" strokeWidth={1.75} />
                <span>Auto</span>
              </span>
            )}
          </div>
          {trimmedNotes && (
            <p className="mt-0.5 text-[12px] leading-snug text-[#89838D] dark:text-[#98929E] truncate">
              {trimmedNotes}
            </p>
          )}
        </div>
      </div>

      <div
        className={`text-[15px] font-semibold tabular-nums shrink-0 transition-colors duration-200 ${
          isIncome
            ? 'text-[#386396] dark:text-[#A9CEF7]'
            : 'text-[#8E4865] dark:text-[#F1B8CE]'
        }`}
      >
        {isIncome ? '+' : '−'}
        {formatMoney(transaction.amount, currency)}
      </div>
    </motion.button>
  );
};
