import React, { useState } from 'react';
import { Home, History, PieChart, Landmark, Plus } from 'lucide-react';

export interface LiquidGlassTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface LiquidGlassTabBarProps {
  items?: LiquidGlassTabItem[];
  value?: string;
  onChange?: (id: string) => void;
  centerAction?: () => void;
  className?: string;
}

const DEFAULT_ITEMS: LiquidGlassTabItem[] = [
  { id: 'home', label: 'Home', icon: <Home strokeWidth={1.85} /> },
  { id: 'history', label: 'History', icon: <History strokeWidth={1.85} /> },
  { id: 'insights', label: 'Insights', icon: <PieChart strokeWidth={1.85} /> },
  { id: 'debts', label: 'Debts', icon: <Landmark strokeWidth={1.85} /> },
];

/** Compact light frosted-glass navigation with a raised centre quick-add action. */
export function LiquidGlassTabBar({
  items = DEFAULT_ITEMS,
  value: controlledValue,
  onChange,
  centerAction,
  className = '',
}: LiquidGlassTabBarProps) {
  const [internalValue, setInternalValue] = useState(items[0]?.id ?? 'home');
  const activeValue = controlledValue ?? internalValue;

  const selectTab = (id: string) => {
    if (controlledValue === undefined) setInternalValue(id);
    onChange?.(id);
  };

  const renderTab = (item: LiquidGlassTabItem, index: number) => {
    const active = item.id === activeValue;
    return (
      <button
        key={item.id}
        id={`mino-tab-${item.id}`}
        type="button"
        aria-current={active ? 'page' : undefined}
        aria-controls="mino-active-panel"
        tabIndex={active ? 0 : -1}
        onClick={() => selectTab(item.id)}
        onKeyDown={(event) => {
          let next = -1;
          if (event.key === 'ArrowRight') next = (index + 1) % items.length;
          if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = items.length - 1;
          if (next >= 0) {
            event.preventDefault();
            const target = items[next];
            if (target) {
              selectTab(target.id);
              document.getElementById(`mino-tab-${target.id}`)?.focus();
            }
          }
        }}
        className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--mino-accent)]"
      >
        <span className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 [&>svg]:h-[18px] [&>svg]:w-[18px] ${active ? 'bg-transparent text-[var(--mino-ink)]' : 'bg-transparent text-[var(--mino-muted)]'}`}>
          {item.icon}
        </span>
        <span className={`h-1 w-1 rounded-full transition-opacity duration-150 ${active ? 'bg-[var(--mino-accent)] opacity-100' : 'opacity-0'}`} aria-hidden="true" />
        <span className={`max-w-full truncate text-[10.5px] font-semibold leading-[12px] tracking-[-0.01em] transition-colors duration-150 ${active ? 'text-[var(--mino-ink)]' : 'text-[var(--mino-muted)]'}`}>
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div className={`relative w-full ${className}`}>
      <div
        className="grid h-[62px] w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_52px_minmax(0,1fr)_minmax(0,1fr)] items-center rounded-full border border-white/85 bg-white/70 px-2 py-1 shadow-none backdrop-blur-2xl supports-[backdrop-filter]:bg-white/60"
      >
        {items.slice(0, 2).map((item, index) => renderTab(item, index))}
        <button
          type="button"
          onClick={centerAction}
          aria-label="Add transaction"
          title="Add transaction"
          className="mino-primary-action relative z-20 -mt-5 mx-auto flex h-[48px] w-[48px] items-center justify-center rounded-full border-[5px] border-[var(--mino-bg)] shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mino-accent)]"
        >
          <Plus className="h-[19px] w-[19px]" strokeWidth={2.4} aria-hidden="true" />
        </button>
        {items.slice(2).map((item, offset) => renderTab(item, offset + 2))}
      </div>
    </div>
  );
}

export const Component = LiquidGlassTabBar;
export default LiquidGlassTabBar;
