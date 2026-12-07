import React from 'react';
import {
  Book,
  Briefcase,
  Car,
  Coffee,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Music,
  Plane,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  Train,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react';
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
  const props = { className, strokeWidth: 1.75, 'aria-hidden': true as const };

  switch (name) {
    case 'utensils':
      return <Utensils {...props} />;
    case 'train':
      return <Train {...props} />;
    case 'shopping-bag':
      return <ShoppingBag {...props} />;
    case 'receipt':
      return <Receipt {...props} />;
    case 'film':
      return <Film {...props} />;
    case 'heart-pulse':
      return <HeartPulse {...props} />;
    case 'graduation-cap':
      return <GraduationCap {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'laptop':
      return <Laptop {...props} />;
    case 'gift':
      return <Gift {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'home':
      return <Home {...props} />;
    case 'car':
      return <Car {...props} />;
    case 'plane':
      return <Plane {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'book':
      return <Book {...props} />;
    case 'wrench':
      return <Wrench {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'tag':
    default:
      return <Tag {...props} />;
  }
};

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
    ? 'bg-white/85 dark:bg-white/15 border-white/90 dark:border-white/25 text-[#4B3B78] dark:text-[#E2D7FA]'
    : type === 'income'
      ? 'bg-[#E5F0FC]/90 dark:bg-[#BBD3F0]/18 border-[#BBD3F0]/75 dark:border-[#BBD3F0]/28 text-[#386396] dark:text-[#A9CEF7]'
      : isCustom
        ? 'bg-[#EEE9FA]/95 dark:bg-[#C9B9E8]/18 border-[#C9B9E8]/70 dark:border-[#C9B9E8]/28 text-[#5E4B8A] dark:text-[#D5C7F2]'
        : 'bg-[#FCE8F0]/90 dark:bg-[#EABFD0]/18 border-[#EABFD0]/75 dark:border-[#EABFD0]/28 text-[#8E4865] dark:text-[#F1B8CE]';

  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 rounded-[10px]'
      : 'w-[38px] h-[38px] rounded-[13px]';

  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-[17px] h-[17px]';

  return (
    <span
      className={`${boxClass} border flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-none transition-colors duration-150 ${toneClass}`}
    >
      <CategoryIcon name={icon} className={iconClass} />
    </span>
  );
};
