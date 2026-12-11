import React from 'react';
import type { CategoryIconName, TransactionType } from '../types/mino';

export const CATEGORY_ICON_OPTIONS: { name: CategoryIconName; label: string }[] = [
  { name: 'utensils', label: 'Food' },
  { name: 'coffee', label: 'Coffee' },
  { name: 'train', label: 'Transit' },
  { name: 'car', label: 'Car' },
  { name: 'plane', label: 'Travel' },
  { name: 'shopping-bag', label: 'Shopping' },
  { name: 'receipt', label: 'Bills' },
  { name: 'home', label: 'Home' },
  { name: 'film', label: 'Media' },
  { name: 'music', label: 'Music' },
  { name: 'heart-pulse', label: 'Health' },
  { name: 'graduation-cap', label: 'Study' },
  { name: 'book', label: 'Books' },
  { name: 'briefcase', label: 'Work' },
  { name: 'laptop', label: 'Tech' },
  { name: 'smartphone', label: 'Phone' },
  { name: 'wrench', label: 'Repair' },
  { name: 'gift', label: 'Gift' },
  { name: 'wallet', label: 'Money' },
  { name: 'tag', label: 'Other' },
];

export function suggestCategoryIcon(name: string, type: TransactionType): CategoryIconName {
  const q = name.trim().toLowerCase();
  if (!q) return type === 'income' ? 'wallet' : 'tag';
  if (/coffee|cafe|tea|latte|drink/.test(q)) return 'coffee';
  if (/food|lunch|dinner|eat|grocer|snack|meal|restaur/.test(q)) return 'utensils';
  if (/train|bus|metro|subway|transit|commute/.test(q)) return 'train';
  if (/car|taxi|uber|grab|fuel|gas|park/.test(q)) return 'car';
  if (/flight|travel|trip|hotel|air/.test(q)) return 'plane';
  if (/shop|cloth|mall|store|market/.test(q)) return 'shopping-bag';
  if (/home|rent|house|apart|furnit/.test(q)) return 'home';
  if (/bill|util|electric|water|tax|fee/.test(q)) return 'receipt';
  if (/movie|film|game|stream|netflix/.test(q)) return 'film';
  if (/music|spotify|concert/.test(q)) return 'music';
  if (/health|med|clinic|gym|fit|doctor|care/.test(q)) return 'heart-pulse';
  if (/school|tuition|course|class|study|edu/.test(q)) return 'graduation-cap';
  if (/book|read/.test(q)) return 'book';
  if (/salary|work|job|office|pay/.test(q)) return 'briefcase';
  if (/freelance|tech|laptop|dev|soft/.test(q)) return 'laptop';
  if (/phone|mobile|internet|sim/.test(q)) return 'smartphone';
  if (/repair|fix|maint/.test(q)) return 'wrench';
  if (/gift|bonus|present/.test(q)) return 'gift';
  return type === 'income' ? 'wallet' : 'tag';
}

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, className = 'w-4 h-4' }) => {
  const svgProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'utensils':
      return (
        <svg {...svgProps}>
          <path
            d="M4.5 12h15c0 4.1-3.1 7-7.5 7s-7.5-2.9-7.5-7Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M8.5 5.25c-.5 1-.5 2 0 3M12 4.5c-.5 1-.5 2 0 3M15.5 5.25c-.5 1-.5 2 0 3M9.5 19h5"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'coffee':
      return (
        <svg {...svgProps}>
          <path
            d="M5.25 10h10.5v5.25a4.25 4.25 0 0 1-4.25 4.25h-2a4.25 4.25 0 0 1-4.25-4.25V10Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M15.75 11.25h1.5a2.25 2.25 0 0 1 0 4.5h-1.5M8.5 5.25c-.45.75-.45 1.5 0 2.25M12.25 4.75c-.45.75-.45 1.5 0 2.25"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'train':
      return (
        <svg {...svgProps}>
          <rect
            x="6"
            y="4.25"
            width="12"
            height="12.75"
            rx="3.5"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M6.5 11h11M8.75 19.75l1.5-2.75M15.25 19.75l-1.5-2.75"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.25" cy="14" r="1" fill="currentColor" />
          <circle cx="14.75" cy="14" r="1" fill="currentColor" />
        </svg>
      );

    case 'car':
      return (
        <svg {...svgProps}>
          <path
            d="M5.5 11.5 7.2 7a2 2 0 0 1 1.88-1.3h5.84A2 2 0 0 1 16.8 7l1.7 4.5h.25a1.75 1.75 0 0 1 1.75 1.75v3.25a1.25 1.25 0 0 1-1.25 1.25h-1.5a1.25 1.25 0 0 1-1.25-1.25V16H7.5v.5a1.25 1.25 0 0 1-1.25 1.25h-1.5A1.25 1.25 0 0 1 3.5 16.5v-3.25A1.75 1.75 0 0 1 5.25 11.5h.25Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path d="M5.5 11.5h13" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
          <circle cx="7.5" cy="13.75" r="0.9" fill="currentColor" />
          <circle cx="16.5" cy="13.75" r="0.9" fill="currentColor" />
        </svg>
      );

    case 'plane':
      return (
        <svg {...svgProps}>
          <path
            d="M19.5 4.5 14 20l-2.6-5.6L5.75 11.8 19.5 4.5Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M19.25 4.75 11.4 14.4"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'shopping-bag':
      return (
        <svg {...svgProps}>
          <path
            d="M6.25 8.75h11.5l.85 9.2a2.25 2.25 0 0 1-2.24 2.45H7.64a2.25 2.25 0 0 1-2.24-2.45l.85-9.2Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M9 8.75V6.9a3 3 0 0 1 6 0v1.85"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'receipt':
      return (
        <svg {...svgProps}>
          <path
            d="M6.25 4.25h11.5v15.2l-2-1.4-2 1.4-1.75-1.4-1.75 1.4-2-1.4-2 1.4V4.25Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M9 9h6M9 12.75h4.25"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'home':
      return (
        <svg {...svgProps}>
          <path
            d="M4.5 10.6 11.2 4.9a1.25 1.25 0 0 1 1.6 0l6.7 5.7c.32.27.5.67.5 1.1v6.05A2.25 2.25 0 0 1 17.75 20H6.25A2.25 2.25 0 0 1 4 17.75V11.7c0-.43.18-.83.5-1.1Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M9.75 20v-4.5a2.25 2.25 0 0 1 4.5 0V20"
            stroke="currentColor"
            strokeWidth={strokeWidthFallback}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'film':
      return (
        <svg {...svgProps}>
          <rect
            x="4.25"
            y="5.75"
            width="15.5"
            height="12.5"
            rx="3.25"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M10.25 9.6c0-.66.72-1.07 1.28-.72l3.85 2.4c.52.33.52 1.11 0 1.44l-3.85 2.4c-.56.35-1.28-.06-1.28-.72V9.6Z"
            fill="currentColor"
            fillOpacity={0.28}
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'music':
      return (
        <svg {...svgProps}>
          <path
            d="M9.75 16.5V7l8.5-2v9.5"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="7.5"
            cy="16.75"
            r="2.4"
            fill="currentColor"
            fillOpacity={0.22}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <circle
            cx="15.85"
            cy="14.75"
            r="2.4"
            fill="currentColor"
            fillOpacity={0.22}
            stroke="currentColor"
            strokeWidth={1.75}
          />
        </svg>
      );

    case 'heart-pulse':
      return (
        <svg {...svgProps}>
          <path
            d="M12 19.25s-7-4.4-7-9.65A4.1 4.1 0 0 1 9.1 5.5c1.3 0 2.38.62 2.9 1.5.52-.88 1.6-1.5 2.9-1.5A4.1 4.1 0 0 1 19 9.6c0 5.25-7 9.65-7 9.65Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M7.5 11.75h2l1.35-2.25 2.1 4.5 1.3-2.25h2.25"
            stroke="currentColor"
            strokeWidth={1.65}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'graduation-cap':
      return (
        <svg {...svgProps}>
          <path
            d="M12 5.25 3.75 9.5 12 13.75l8.25-4.25L12 5.25Z"
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M7 11.4v4.35c0 1.4 2.25 2.75 5 2.75s5-1.35 5-2.75V11.4M20 9.75v5.25"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'book':
      return (
        <svg {...svgProps}>
          <path
            d="M5.5 6.25A2.25 2.25 0 0 1 7.75 4h10.75v15.25H7.75A2.25 2.25 0 0 0 5.5 21.5V6.25Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <path
            d="M5.5 18.25a2.25 2.25 0 0 1 2.25-2.25h10.75M9.5 8.25h5.25"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'briefcase':
      return (
        <svg {...svgProps}>
          <rect
            x="4.25"
            y="7.75"
            width="15.5"
            height="11.5"
            rx="3"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M9 7.75V6c0-.83.67-1.5 1.5-1.5h3c.83 0 1.5.67 1.5 1.5v1.75M4.5 12.25h15"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
          <circle cx="12" cy="12.25" r="1.15" fill="currentColor" />
        </svg>
      );

    case 'laptop':
      return (
        <svg {...svgProps}>
          <rect
            x="5.25"
            y="5.25"
            width="13.5"
            height="9.75"
            rx="2.25"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M3.5 18.25h17"
            stroke="currentColor"
            strokeWidth={1.85}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'smartphone':
      return (
        <svg {...svgProps}>
          <rect
            x="7"
            y="3.5"
            width="10"
            height="17"
            rx="2.75"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M10.75 6.5h2.5M10.75 17.25h2.5"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </svg>
      );

    case 'wrench':
      return (
        <svg {...svgProps}>
          <path
            d="M14.8 5.2a4.4 4.4 0 0 0-5.4 5.9l-4.9 4.9a1.85 1.85 0 0 0 2.6 2.6l4.9-4.9a4.4 4.4 0 0 0 5.9-5.4l-2.6 2.6-2.1-2.1 2.6-2.6Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'gift':
      return (
        <svg {...svgProps}>
          <rect
            x="5"
            y="9.75"
            width="14"
            height="9.5"
            rx="2.5"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M4 9.75h16M12 9.75v9.5M12 9.75C12 7.25 10.6 5 8.75 5A1.95 1.95 0 0 0 8.75 8.9c1.1 0 3.25.85 3.25.85Zm0 0C12 7.25 13.4 5 15.25 5a1.95 1.95 0 0 1 0 3.9c-1.1 0-3.25.85-3.25.85Z"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'wallet':
      return (
        <svg {...svgProps}>
          <rect
            x="4.25"
            y="5.75"
            width="15.5"
            height="12.5"
            rx="3.25"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
          />
          <path
            d="M14.75 10h5v4h-5a2 2 0 0 1 0-4Z"
            fill="currentColor"
            fillOpacity={0.22}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="12" r="0.85" fill="currentColor" />
        </svg>
      );

    case 'tag':
    default:
      return (
        <svg {...svgProps}>
          <path
            d="M11.6 4.75H6.5A1.75 1.75 0 0 0 4.75 6.5v5.1c0 .5.2.98.55 1.33l5.95 5.95a1.9 1.9 0 0 0 2.68 0l4.95-4.95a1.9 1.9 0 0 0 0-2.68L12.93 5.3a1.88 1.88 0 0 0-1.33-.55Z"
            fill="currentColor"
            fillOpacity={0.16}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <circle cx="8.75" cy="8.75" r="1.15" fill="currentColor" />
        </svg>
      );
  }
};

const strokeWidthFallback = 1.75;

interface CategoryBadgeProps {
  icon: CategoryIconName;
  type: TransactionType;
  isCustom?: boolean;
  selected?: boolean;
  size?: 'sm' | 'md';
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  icon,
  type,
  isCustom = false,
  selected = false,
  size = 'md',
}) => {
  const toneClass = selected
    ? 'bg-white/90 border-white text-[#4B3B78]'
    : type === 'income'
      ? 'bg-[#E5F0FC]/95 border-[#BBD3F0]/80 text-[#386396]'
      : isCustom
        ? 'bg-[#EEE9FA]/95 border-[#C9B9E8]/75 text-[#5E4B8A]'
        : 'bg-[#FCE8F0]/95 border-[#EABFD0]/80 text-[#8E4865]';

  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 rounded-[10px]'
      : 'w-[38px] h-[38px] rounded-[13px]';

  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-[18px] h-[18px]';

  return (
    <span
      className={`${boxClass} border flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors duration-150 ${toneClass}`}
    >
      <CategoryIcon name={icon} className={iconClass} />
    </span>
  );
};
