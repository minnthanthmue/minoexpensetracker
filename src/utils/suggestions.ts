import type { PaymentMethod, Transaction, TransactionType } from '../types/mino';

export interface SuggestedEntry {
  key: string;
  description: string;
  type: TransactionType;
  categoryId: string;
  subcategoryId?: string;
  paymentMethod?: PaymentMethod;
  amount: number;
  count: number;
  lastDate: string;
}

/**
 * Derive commonly used transaction entries from recent history so users can
 * re-enter everyday purchases (coffee, commute, groceries, rent) in one tap.
 */
export function buildCommonSuggestions(
  transactions: Transaction[],
  filterType?: TransactionType,
  filterCategoryId?: string,
  limit = 5
): SuggestedEntry[] {
  const buckets = new Map<string, SuggestedEntry>();

  // Transactions are generally sorted newest-first, so sort defensively by date/createdAt desc
  const ordered = [...transactions].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
  );

  for (const tx of ordered) {
    const desc = tx.description.trim();
    if (!desc) continue;
    if (filterType && tx.type !== filterType) continue;
    if (filterCategoryId && tx.categoryId !== filterCategoryId) continue;

    const normKey = `${tx.type}::${tx.categoryId}::${desc.toLowerCase()}`;
    const existing = buckets.get(normKey);
    if (!existing) {
      buckets.set(normKey, {
        key: normKey,
        description: desc,
        type: tx.type,
        categoryId: tx.categoryId,
        ...(tx.subcategoryId ? { subcategoryId: tx.subcategoryId } : {}),
        ...(tx.paymentMethod ? { paymentMethod: tx.paymentMethod } : {}),
        amount: tx.amount,
        count: 1,
        lastDate: tx.date,
      });
    } else {
      existing.count += 1;
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.lastDate.localeCompare(a.lastDate);
    })
    .slice(0, limit);
}

/**
 * Find the most commonly used (or most recent) payment method for a category or overall.
 */
export function getPreferredPaymentMethod(
  transactions: Transaction[],
  type: TransactionType,
  categoryId?: string
): PaymentMethod | '' {
  const ordered = [...transactions].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
  );

  if (categoryId) {
    const catCounts = new Map<string, number>();
    for (const tx of ordered) {
      if (tx.categoryId === categoryId && tx.paymentMethod) {
        catCounts.set(tx.paymentMethod, (catCounts.get(tx.paymentMethod) ?? 0) + 1);
      }
    }
    if (catCounts.size > 0) {
      return Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
    }
  }

  const latestMatching = ordered.find((tx) => tx.type === type && Boolean(tx.paymentMethod));
  if (latestMatching?.paymentMethod) return latestMatching.paymentMethod;

  const latestAny = ordered.find((tx) => Boolean(tx.paymentMethod));
  return latestAny?.paymentMethod ?? '';
}
