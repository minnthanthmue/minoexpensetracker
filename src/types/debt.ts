export type DebtType =
  | 'credit_card'
  | 'personal_loan'
  | 'borrowed'
  | 'other';

export interface Debt {
  id: string;
  user_id: string;
  name: string;
  type: DebtType;
  original_amount: number;
  outstanding_balance: number;
  interest_rate: number;
  minimum_payment: number;
  due_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DebtPayment {
  id: string;
  debt_id: string;
  user_id: string;
  amount: number;
  payment_date: string;
  notes: string;
  created_at: string;
}

export interface DebtRepaymentPlan {
  monthly_payment: number;
  estimated_months: number;
  estimated_payoff_date: string;
  total_interest: number;
  total_payment: number;
}