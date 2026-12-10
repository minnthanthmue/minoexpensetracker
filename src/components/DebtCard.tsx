import React from 'react';
import {
  CreditCard,
  Landmark,
  Users,
  Wallet,
  CalendarDays,
  Percent,
  Plus,
  Check,
  ChevronRight,
} from 'lucide-react';

import type { Debt, DebtType } from '../types/debt';

interface DebtCardProps {
  debt: Debt;
  currencySymbol?: string;
  highestInterest?: boolean;
  onClick?: (debt: Debt) => void;
  onEdit?: (debt: Debt) => void;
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
  onEdit,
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
    ? ''
    : days < 0
      ? `Overdue ${Math.abs(days)}d`
      : days === 0
        ? 'Due today'
        : `Due in ${days}d`;
  const dueWarning = days !== null && days < 7;

  const money = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)}`;

  const openDetails = () => onClick?.(debt);
  const openEdit = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onEdit?.(debt);
  };
  const logPayment = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onLogPayment?.(debt);
  };

  return (
    <article
      className="glass-panel rounded-2xl p-3.5 transition active:scale-[0.995]"
      onClick={openDetails}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetails();
        }
      }}
      role="group"
      aria-label={`${debt.name}, remaining ${money(balance)}. Open details.`}
      tabIndex={0}
    >
      {/* Row 1: identity and priority */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mino-field)] text-[var(--mino-ink)]">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{debt.name}</span>
          <span className="block text-[11px] text-slate-600">{typeInfo.label}</span>
        </span>
        {highestInterest && (
          <span className="shrink-0 rounded-full bg-[var(--mino-subtle)] px-2 py-1 text-[10px] font-semibold text-[var(--mino-expense)]">
            Highest interest
          </span>
        )}
      </div>

      {/* Row 2: remaining balance */}
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-600">Remaining balance</span>
        <span className="text-lg font-semibold tabular-nums text-slate-900">{money(balance)}</span>
      </div>

      {/* Row 3: repayment progress */}
      <div className="mt-2">
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--mino-border)]">
          <div
            className="mino-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--mino-accent)] to-[var(--mino-accent)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-600">
          <span className="font-medium">{progress.toFixed(0)}% repaid</span>
          <span className="tabular-nums">{money(paid)} of {money(original)}</span>
        </div>
      </div>

      {/* Row 4: three editable mini-stats */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-900/[0.06] pt-3">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-[0.09em] text-slate-500">INTEREST</p>
          {interest > 0 ? (
            <p className="mt-1 truncate text-xs font-semibold tabular-nums text-slate-800">{interest}%</p>
          ) : (
            <button type="button" onClick={openEdit} className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--mino-accent)]" aria-label={`Set interest rate for ${debt.name}`}>
              <Plus size={11} /> Set
            </button>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-[0.09em] text-slate-500">MIN. PAYMENT</p>
          {minimum > 0 ? (
            <p className="mt-1 truncate text-xs font-semibold tabular-nums text-slate-800">{money(minimum)}</p>
          ) : (
            <button type="button" onClick={openEdit} className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--mino-accent)]" aria-label={`Set minimum payment for ${debt.name}`}>
              <Plus size={11} /> Set
            </button>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-[0.09em] text-slate-500">DUE DATE</p>
          {debt.due_date ? (
            <p className={`mt-1 truncate text-xs font-semibold ${dueWarning ? 'text-[var(--mino-expense)]' : 'text-slate-800'}`}>
              {dueLabel}
            </p>
          ) : (
            <button type="button" onClick={openEdit} className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--mino-accent)]" aria-label={`Set due date for ${debt.name}`}>
              <Plus size={11} /> Set
            </button>
          )}
        </div>
      </div>

      {/* Row 5: primary actions */}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={logPayment}
          className="mino-primary-action flex min-h-10 flex-[3] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
        >
          <Check size={14} aria-hidden="true" /> Log payment
        </button>
        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); openDetails(); }}
          className="flex min-h-10 flex-[2] items-center justify-center gap-1 rounded-xl border border-[var(--mino-border)] bg-white/65 text-xs font-semibold text-slate-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
        >
          Details <ChevronRight size={13} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
