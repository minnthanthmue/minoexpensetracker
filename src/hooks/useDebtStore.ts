import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Debt, DebtPayment } from '../types/debt';

interface UseDebtStoreReturn {
  debts: Debt[];
  payments: DebtPayment[];
  loading: boolean;
  error: string | null;
  loadError: string | null;
  addDebt: (debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
  updateDebt: (id: string, updates: Partial<Debt>) => Promise<boolean>;
  deleteDebt: (id: string) => Promise<boolean>;
  addPayment: (payment: Omit<DebtPayment, 'id' | 'user_id' | 'created_at'>) => Promise<boolean>;
  refreshDebts: () => Promise<void>;
}

export function useDebtStore(userId: string | null): UseDebtStoreReturn {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshDebts = useCallback(async () => {
    if (!userId) {
      setDebts([]);
      setPayments([]);
      return;
    }

    setLoading(true);
    setError(null);
    setLoadError(null);

    try {
      const [debtResult, paymentResult] = await Promise.all([
        supabase
          .from('debts')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),

        supabase
          .from('debt_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false }),
      ]);

      if (debtResult.error) throw debtResult.error;
      if (paymentResult.error) throw paymentResult.error;

      setDebts(debtResult.data ?? []);
      setPayments(paymentResult.data ?? []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load debts.';
      setError(message);
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refreshDebts();
  }, [refreshDebts]);

  const addDebt = async (
    debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ): Promise<boolean> => {
    if (!userId) return false;

    setError(null);

    const { error } = await supabase.from('debts').insert({
      ...debt,
      user_id: userId,
    });

    if (error) {
      setError(error.message);
      return false;
    }

    await refreshDebts();
    return true;
  };

  const updateDebt = async (
    id: string,
    updates: Partial<Debt>
  ): Promise<boolean> => {
    if (!userId) return false;

    setError(null);

    const { error } = await supabase
      .from('debts')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      setError(error.message);
      return false;
    }

    await refreshDebts();
    return true;
  };

  const deleteDebt = async (id: string): Promise<boolean> => {
    if (!userId) return false;

    setError(null);

    const { error } = await supabase
      .from('debts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      setError(error.message);
      return false;
    }

    await refreshDebts();
    return true;
  };

  const addPayment = async (
    payment: Omit<DebtPayment, 'id' | 'user_id' | 'created_at'>
  ): Promise<boolean> => {
    if (!userId) return false;

    setError(null);

    const { error } = await supabase.rpc('record_debt_payment', {
      p_debt_id: payment.debt_id,
      p_amount: payment.amount,
      p_payment_date: payment.payment_date,
      p_notes: payment.notes,
    });

    if (error) {
      setError(error.message);
      return false;
    }

    await refreshDebts();
    return true;
  };

  return {
    debts,
    payments,
    loading,
    error,
    loadError,
    addDebt,
    updateDebt,
    deleteDebt,
    addPayment,
    refreshDebts,
  };
}