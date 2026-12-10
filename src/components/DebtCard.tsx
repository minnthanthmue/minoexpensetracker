import React from 'react';
import {
  CreditCard,
  Landmark,
  Users,
  Wallet,
  CalendarDays,
  Percent,
} from 'lucide-react';

import type { Debt, DebtType } from '../types/debt';

interface DebtCardProps {
  debt: Debt;
  currencySymbol?: string;
  highestInterest?: boolean;
  onClick?: (debt: Debt) => void;
  onLogPayment?: (debt: Debt) => void;
}

const DEBT_TYPE_INFO: Record<DebtType, { label: string; icon: React.ElementType }> = {
  credit_card: { label: 'Credit card', icon: CreditCard },
  personal_loan: { label: 'Personal loan', icon: Landmark },
  borrowed: { label: 'Borrowed money', icon: Users },
  other: { label: 'Other', icon: Wallet },
};

const daysUntil = (value: string) => {
  const due = new Date(`${value}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(due.getTime())) return null;
  return Math.round((due.getTime() - today.getTime()) / 86400000);
};

export function DebtCard({
  debt,
  currencySymbol = '',
  highestInterest = false,
  onClick,
  onLogPayment,
}: DebtCardProps) {
  const original = Math.max(0, Number(debt.original_amount) || 0);
  const balance = Math.max(0, Number(debt.outstanding_balance) || 0);
  const paid = Math.max(0, original - balance);
  const progress = original > 0 ? Math.min(100, Math.max(0, (paid / original) * 100)) : 0;
  const typeInfo = DEBT_TYPE_INFO[debt.type];
  const Icon = typeInfo.icon;
  const interest = Number(debt.interest_rate) || 0;
  const minimum = Number(debt.minimum_payment) || 0;
  const days = debt.due_date ? daysUntil(debt.due_date) : null;
  const dueLabel = days === null
    ? 'Not set'
    : days < 0
      ? `Overdue ${Math.abs(days)}d`
      : days === 0
        ? 'Due today'
        : `Due in ${days} days`;
  const dueWarning = days !== null && days < 7;

  const money = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)}`;

  return (
    <article className="rounded-2xl border border-white/75 bg-white/75 p-3 shadow-[0_6px_20px_-8px_rgba(65,48,85,0.07)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-white/[0.055]">
      <button
        type="button"
        onClick={() => onClick?.(debt)}
        className="block w-full min-w-0 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
        aria-label={`Edit ${debt.name}`}
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E9DDFB] to-[#DDE7FF] text-[#8065AE] dark:from-[#A58BD6]/20 dark:to-[#8E9FD8]/20 dark:text-[#C8B5F0]">
            <Icon size={18} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-[#302A36] dark:text-[#F5F2F8]">{debt.name}</span>
            <span className="block text-[10px] text-[#716978] dark:text-[#B8B2BF]">{typeInfo.label}</span>
          </span>
          {highestInterest && (
            <span className="shrink-0 rounded-full bg-[#FCE8F0] px-2 py-1 text-[9px] font-semibold text-[#8E4865] dark:bg-[#EABFD0]/15 dark:text-[#F1B8CE]">Highest interest</span>
          )}
        </span>
        <span className="mt-3 flex items-end justify-between gap-2">
          <span className="text-[10px] font-medium text-[#716978] dark:text-[#B8B2BF]">Remaining balance</span>
          <span className="text-lg font-semibold tabular-nums text-[#302A36] dark:text-[#F5F2F8]">{money(balance)}</span>
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#EDE8F1] dark:bg-white/[0.09]">
          <span className="block h-full rounded-full bg-gradient-to-r from-[#B69AE3] to-[#91A7E6]" style={{ width: `${progress}%` }} />
        </span>
        <span className="mt-1.5 block text-[10px] text-[#716978] dark:text-[#B8B2BF]">{progress.toFixed(0)}% repaid</span>
      </button>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F2FA] px-2 py-1 text-[10px] text-[#514B55] dark:bg-white/[0.06] dark:text-[#D4CFD9]">
          <Percent size={10} aria-hidden="true" /> {interest > 0 ? `${interest}%` : 'Not set'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F2FA] px-2 py-1 text-[10px] text-[#514B55] dark:bg-white/[0.06] dark:text-[#D4CFD9]">
          <Wallet size={10} aria-hidden="true" /> {minimum > 0 ? money(minimum) : 'Not set'}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] ${dueWarning ? 'bg-[#FCE8F0] text-[#8E4865] dark:bg-[#EABFD0]/15 dark:text-[#F1B8CE]' : 'bg-[#F6F2FA] text-[#514B55] dark:bg-white/[0.06] dark:text-[#D4CFD9]'}`}>
          <CalendarDays size={10} aria-hidden="true" /> {dueLabel}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onLogPayment?.(debt)}
        className="mt-3 min-h-10 w-full rounded-xl border border-[#C9B9E8]/65 bg-[#EEE9FA]/70 text-xs font-semibold text-[#4B3B78] transition hover:bg-[#EEE9FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8] dark:border-[#C9B9E8]/25 dark:bg-[#C9B9E8]/10 dark:text-[#D5C7F2]"
      >
        Log payment
      </button>
    </article>
  );
}
