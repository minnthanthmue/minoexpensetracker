import React from 'react';
import {
  CreditCard,
  Landmark,
  Users,
  Wallet,
  ChevronRight,
  CalendarDays,
  Percent,
} from 'lucide-react';

import type { Debt, DebtType } from '../types/debt';

interface DebtCardProps {
  debt: Debt;
  currencySymbol?: string;
  onClick?: (debt: Debt) => void;
}

const DEBT_TYPE_INFO: Record<
  DebtType,
  { label: string; icon: React.ElementType }
> = {
  credit_card: { label: 'Credit card', icon: CreditCard },
  personal_loan: { label: 'Personal loan', icon: Landmark },
  borrowed: { label: 'Borrowed money', icon: Users },
  other: { label: 'Other debt', icon: Wallet },
};

export function DebtCard({
  debt,
  currencySymbol = '',
  onClick,
}: DebtCardProps) {
  const original = Math.max(0, Number(debt.original_amount) || 0);
  const balance = Math.max(0, Number(debt.outstanding_balance) || 0);
  const paid = Math.max(0, original - balance);

  const progress =
    original > 0
      ? Math.min(100, Math.max(0, (paid / original) * 100))
      : 0;

  const typeInfo = DEBT_TYPE_INFO[debt.type];
  const Icon = typeInfo.icon;

  const formatMoney = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 2,
    }).format(value)}`;

  const formatDueDate = (value: string) => {
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  return (
    <button
      type="button"
      onClick={() => onClick?.(debt)}
      className="group w-full rounded-3xl border border-white/70 bg-white/65 p-4 text-left shadow-[0_8px_30px_rgba(65,48,85,0.06)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(65,48,85,0.10)] active:scale-[0.99] dark:border-white/[0.08] dark:bg-white/[0.055]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E9DDFB] to-[#DDE7FF] text-[#8065AE] dark:from-[#A58BD6]/20 dark:to-[#8E9FD8]/20 dark:text-[#C8B5F0]">
            <Icon size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#302A36] dark:text-[#F5F2F8]">
              {debt.name}
            </h3>
            <p className="mt-1 text-xs text-[#968D9A] dark:text-[#A9A2AE]">
              {typeInfo.label}
            </p>
          </div>
        </div>

        <ChevronRight
          size={18}
          className="mt-1 shrink-0 text-[#A69CAA] transition-transform group-hover:translate-x-0.5"
        />
      </div>

      {/* Balance */}
      <div className="mt-5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#968D9A] dark:text-[#A9A2AE]">
          Remaining balance
        </p>

        <p className="mt-1 text-2xl font-semibold tracking-tight text-[#302A36] dark:text-[#F5F2F8]">
          {formatMoney(balance)}
        </p>
      </div>

      {/* Progress */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-[#968D9A] dark:text-[#A9A2AE]">
            Repayment progress
          </span>
          <span className="font-semibold text-[#8065AE] dark:text-[#C8B5F0]">
            {progress.toFixed(0)}% paid
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[#EDE8F1] dark:bg-white/[0.09]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B69AE3] to-[#91A7E6] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-2 flex justify-between text-[10px] text-[#A49AA8] dark:text-[#938B9B]">
          <span>Paid {formatMoney(paid)}</span>
          <span>Original {formatMoney(original)}</span>
        </div>
      </div>

      {/* Details */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-[#F6F2FA]/80 p-3 dark:bg-white/[0.045]">
          <div className="flex items-center gap-1.5 text-[#968D9A] dark:text-[#A9A2AE]">
            <Percent size={12} />
            <span className="text-[10px]">Interest rate</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-[#302A36] dark:text-[#F5F2F8]">
            {Number(debt.interest_rate || 0)}%
          </p>
        </div>

        <div className="rounded-2xl bg-[#F6F2FA]/80 p-3 dark:bg-white/[0.045]">
          <div className="flex items-center gap-1.5 text-[#968D9A] dark:text-[#A9A2AE]">
            <Wallet size={12} />
            <span className="text-[10px]">Minimum payment</span>
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-[#302A36] dark:text-[#F5F2F8]">
            {formatMoney(Number(debt.minimum_payment) || 0)}
          </p>
        </div>
      </div>

      {/* Due date */}
      {debt.due_date && (
        <div className="mt-3 flex items-center gap-2 text-xs text-[#968D9A] dark:text-[#A9A2AE]">
          <CalendarDays size={14} />
          <span>Due {formatDueDate(debt.due_date)}</span>
        </div>
      )}
    </button>
  );
}