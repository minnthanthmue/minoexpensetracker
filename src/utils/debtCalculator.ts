import type { Debt, DebtRepaymentPlan } from '../types/debt';

/**
 * Calculates the repayment plan for one debt.
 *
 * interest_rate is treated as an annual percentage.
 * monthlyPayment is the amount the user plans to pay each month.
 */
export function calculateDebtRepayment(
  debt: Debt,
  monthlyPayment: number
): DebtRepaymentPlan | null {
  const balance = Number(debt.outstanding_balance);
  const annualRate = Number(debt.interest_rate);
  const payment = Number(monthlyPayment);

  if (
    !Number.isFinite(balance) ||
    !Number.isFinite(annualRate) ||
    !Number.isFinite(payment) ||
    balance < 0 ||
    annualRate < 0 ||
    payment <= 0
  ) {
    return null;
  }

  if (balance === 0) {
    const today = new Date();

    return {
      monthly_payment: 0,
      estimated_months: 0,
      estimated_payoff_date: formatDate(today),
      total_interest: 0,
      total_payment: 0,
    };
  }

  const monthlyRate = annualRate / 100 / 12;

  // The payment must exceed the monthly interest.
  const firstMonthInterest = balance * monthlyRate;

  if (payment <= firstMonthInterest) {
    return null;
  }

  let remainingBalance = balance;
  let totalInterest = 0;
  let totalPayment = 0;
  let months = 0;

  // Safety limit: 100 years.
  const maxMonths = 1200;

  while (remainingBalance > 0.005 && months < maxMonths) {
    const interest = remainingBalance * monthlyRate;
    const amountDue = remainingBalance + interest;
    const actualPayment = Math.min(payment, amountDue);

    totalInterest += interest;
    totalPayment += actualPayment;
    remainingBalance = Math.max(0, amountDue - actualPayment);

    months += 1;
  }

  if (remainingBalance > 0.005) {
    return null;
  }

  const payoffDate = new Date();
  payoffDate.setMonth(payoffDate.getMonth() + months);

  return {
    monthly_payment: payment,
    estimated_months: months,
    estimated_payoff_date: formatDate(payoffDate),
    total_interest: roundMoney(totalInterest),
    total_payment: roundMoney(totalPayment),
  };
}

/**
 * Uses the debt's minimum payment as the monthly payment.
 */
export function calculateMinimumRepayment(
  debt: Debt
): DebtRepaymentPlan | null {
  return calculateDebtRepayment(debt, debt.minimum_payment);
}

/**
 * Calculates the total outstanding debt balance.
 */
export function calculateTotalDebt(debts: Debt[]): number {
  return roundMoney(
    debts.reduce(
      (total, debt) => total + Math.max(0, Number(debt.outstanding_balance) || 0),
      0
    )
  );
}

/**
 * Calculates the combined minimum monthly payment.
 */
export function calculateTotalMinimumPayment(debts: Debt[]): number {
  return roundMoney(
    debts.reduce(
      (total, debt) => total + Math.max(0, Number(debt.minimum_payment) || 0),
      0
    )
  );
}

/**
 * Estimates how many months remain for all debts
 * when the user makes the same total monthly payment.
 *
 * This uses a simple combined-balance estimate, not a
 * debt-avalanche or debt-snowball payment allocation.
 */
export function calculateCombinedDebtPlan(
  debts: Debt[],
  monthlyPayment: number
): DebtRepaymentPlan | null {
  const activeDebts = debts.filter(
    (debt) => Number(debt.outstanding_balance) > 0
  );

  if (activeDebts.length === 0) {
    return calculateDebtRepayment(
      {
        outstanding_balance: 0,
        interest_rate: 0,
      } as Debt,
      monthlyPayment
    );
  }

  const totalBalance = calculateTotalDebt(activeDebts);

  // Weighted average annual interest rate.
  const weightedRate =
    activeDebts.reduce((total, debt) => {
      const balance = Number(debt.outstanding_balance) || 0;
      const rate = Number(debt.interest_rate) || 0;

      return total + balance * rate;
    }, 0) / totalBalance;

  const averageDebt = {
    outstanding_balance: totalBalance,
    interest_rate: weightedRate,
  } as Debt;

  return calculateDebtRepayment(averageDebt, monthlyPayment);
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}