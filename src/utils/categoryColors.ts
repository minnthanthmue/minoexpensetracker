import type { Category, TransactionType } from '../types/mino';

export interface CategoryColorSet {
  strong: string;
  tile: string;
}

type CategoryColorDefinition = CategoryColorSet & {
  type: TransactionType;
  names: string[];
};

/**
 * The single source of truth for category colours across the app.
 * Category identity is neutral; financial indicators use primary and secondary grayscale tokens.
 */
export const CATEGORY_COLOR_MAP: CategoryColorDefinition[] = [
  { type: 'expense', names: ['food'], strong: '#525252', tile: '#F4F4F5' },
  { type: 'expense', names: ['transport', 'transit'], strong: '#3F3F3F', tile: '#EDEDED' },
  { type: 'expense', names: ['groceries', 'grocery'], strong: '#717171', tile: '#F1F1F1' },
  { type: 'expense', names: ['shopping'], strong: '#525252', tile: '#ECECEC' },
  { type: 'expense', names: ['bills & utilities', 'bills', 'utilities'], strong: '#404040', tile: '#F1F1F1' },
  { type: 'expense', names: ['entertainment'], strong: '#646464', tile: '#E7E7E7' },
  { type: 'expense', names: ['health'], strong: '#3E3E3E', tile: '#F2F2F2' },
  { type: 'expense', names: ['education'], strong: '#6F6F6F', tile: '#EAEAEA' },
  { type: 'expense', names: ['travel'], strong: '#505050', tile: '#F3F3F3' },
  { type: 'expense', names: ['housing', 'home'], strong: '#717171', tile: '#E8E8E8' },
  { type: 'expense', names: ['other'], strong: '#A1A1AA', tile: '#F4F4F5' },
  { type: 'income', names: ['salary'], strong: '#181818', tile: '#E4E4E4' },
  { type: 'income', names: ['part-time job', 'part time job', 'freelance'], strong: '#3F3F3F', tile: '#EBEBEB' },
  { type: 'income', names: ['allowance'], strong: '#525252', tile: '#F0F0F0' },
  { type: 'income', names: ['scholarship'], strong: '#717171', tile: '#E8E8E8' },
  { type: 'income', names: ['gift'], strong: '#A1A1AA', tile: '#F4F4F5' },
  { type: 'income', names: ['other income', 'other'], strong: '#717171', tile: '#E8E8E8' },
];

const CUSTOM_CATEGORY_PALETTE: CategoryColorSet[] = [
  { strong: '#272727', tile: '#E4E4E4' },
  { strong: '#3F3F3F', tile: '#EDEDED' },
  { strong: '#525252', tile: '#F4F4F5' },
  { strong: '#717171', tile: '#E8E8E8' },
  { strong: '#A1A1AA', tile: '#F4F4F5' },
  { strong: '#404040', tile: '#EAEAEA' },
  { strong: '#646464', tile: '#F1F1F1' },
];

const normalizeCategoryName = (name: string) =>
  name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');

export function getFixedCategoryColor(
  name: string,
  type: TransactionType,
): CategoryColorSet | undefined {
  const normalized = normalizeCategoryName(name);
  return CATEGORY_COLOR_MAP.find(
    (entry) => entry.type === type && entry.names.includes(normalized),
  );
}

/**
 * Custom categories receive the first colour not already used by a named
 * category, following their stable order in the category list. Once the
 * palette is exhausted it cycles deterministically rather than losing colour.
 */
export function buildCategoryColorMap(categories: Category[]): Record<string, CategoryColorSet> {
  const result: Record<string, CategoryColorSet> = {};
  const usedColors = new Set<string>();
  const customCategories: Category[] = [];

  for (const category of categories) {
    const fixed = getFixedCategoryColor(category.name, category.type);
    if (fixed) {
      result[category.id] = fixed;
      usedColors.add(fixed.strong);
    } else {
      customCategories.push(category);
    }
  }

  let fallbackIndex = 0;
  for (const category of customCategories) {
    const nextAvailable = CUSTOM_CATEGORY_PALETTE.find(
      (color) => !usedColors.has(color.strong),
    );
    const color = nextAvailable ?? CUSTOM_CATEGORY_PALETTE[fallbackIndex % CUSTOM_CATEGORY_PALETTE.length];
    result[category.id] = color;
    usedColors.add(color.strong);
    fallbackIndex += 1;
  }

  return result;
}

export function getCategoryColor(
  category: Pick<Category, 'id' | 'name' | 'type'> | undefined,
  categories: Category[] = [],
): CategoryColorSet {
  if (!category) return { strong: '#717171', tile: '#F4F4F5' };
  const fixed = getFixedCategoryColor(category.name, category.type);
  if (fixed) return fixed;
  const colorMap = buildCategoryColorMap(categories.length ? categories : [category as Category]);
  return colorMap[category.id] ?? CUSTOM_CATEGORY_PALETTE[0];
}
