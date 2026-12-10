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
    <article className="glass-panel rounded-2xl p-3">
      <button
        type="button"
        onClick={() => onClick?.(debt)}
        className="block w-full min-w-0 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
        aria-label={`Edit ${debt.name}`}
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E9DDFB] to-[#DDE7FF] text-[#8065AE]   ">
            <Icon size={18} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-900 ">{debt.name}</span>
            <span className="block text-[11px] text-slate-600 ">{typeInfo.label}</span>
          </span>
          {highestInterest && (
            <span className="shrink-0 rounded-full bg-[#FCE8F0] px-2 py-1 text-[11px] font-semibold text-rose-700  ">Highest interest</span>
          )}
        </span>
        <span className="mt-3 flex items-end justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-600 ">Remaining balance</span>
          <span className="text-lg font-semibold tabular-nums text-slate-900 ">{money(balance)}</span>
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#EDE8F1] ">
          <span className="block h-full rounded-full bg-gradient-to-r from-[#B69AE3] to-[#91A7E6]" style={{ width: `${progress}%` }} />
        </span>
        <span className="mt-1.5 block text-[11px] text-slate-600 ">{progress.toFixed(0)}% repaid</span>
      </button>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F2FA] px-2 py-1 text-[11px] text-slate-600  ">
          <Percent size={10} aria-hidden="true" /> {interest > 0 ? `${interest}%` : 'Not set'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F2FA] px-2 py-1 text-[11px] text-slate-600  ">
          <Wallet size={10} aria-hidden="true" /> Min. payment {minimum > 0 ? money(minimum) : 'Not set'}
        </span>
        {!debt.due_date ? (
          <button
            type="button"
            onClick={() => onClick?.(debt)}
            aria-label={`Set due date for ${debt.name}`}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#F6F2FA] px-2 py-1 text-[11px] text-slate-600 transition hover:bg-[#EEE9F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
          >
            <CalendarDays size={10} aria-hidden="true" /> {dueLabel}
          </button>
        ) : (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] ${dueWarning ? 'bg-[#FCE8F0] text-rose-700  ' : 'bg-[#F6F2FA] text-slate-600  '}`}>
            <CalendarDays size={10} aria-hidden="true" /> {dueLabel}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onLogPayment?.(debt)}
        className="mino-primary-action mt-3 min-h-11 w-full rounded-xl text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9B9E8]"
      >
        Log payment
      </button>
    </article>
  );
}
