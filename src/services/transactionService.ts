import { supabase } from '../lib/supabase';
import type { Transaction } from '../types/mino';

function toDatabaseRow(transaction: Transaction, userId: string) {
  return {
    user_id: userId,
    local_id: transaction.id,
    type: transaction.type,
    amount: transaction.amount,
    category: transaction.categoryId,
    subcategory_id: transaction.subcategoryId ?? null,
    description: transaction.description,
    notes: transaction.notes ?? null,
    payment_method: transaction.paymentMethod ?? null,
    transaction_date: transaction.date,
    transaction_created_at: transaction.createdAt,
  };
}

function fromDatabaseRow(row: any): Transaction {
  return {
    id: row.local_id,
    type: row.type,
    amount: Number(row.amount),
    categoryId: row.category,
    subcategoryId: row.subcategory_id ?? undefined,
    description: row.description ?? '',
    notes: row.notes ?? undefined,
    paymentMethod: row.payment_method ?? undefined,
    date: row.transaction_date,
    createdAt: Number(row.transaction_created_at ?? Date.now()),
  };
}

export async function fetchTransactions(
  userId: string
): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false });

  if (error) throw error;

  return (data ?? []).map(fromDatabaseRow);
}

export async function addTransactionToCloud(
  transaction: Transaction,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .upsert(toDatabaseRow(transaction, userId), {
      onConflict: 'user_id,local_id',
    });

  if (error) throw error;
}

export async function updateTransactionInCloud(
  transaction: Transaction,
  userId: string
): Promise<void> {
  await addTransactionToCloud(transaction, userId);
}

export async function deleteTransactionFromCloud(
  transactionId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .eq('local_id', transactionId);

  if (error) throw error;
}