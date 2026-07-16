import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Expense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  expense_date: string;
  merchant: string | null;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
};

export type ExpenseInsert = {
  description: string;
  amount: number;
  category: string;
  expense_date: string;
  merchant?: string | null;
  payment_method?: string | null;
  notes?: string | null;
};

export type Budget = {
  id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
  updated_at: string;
};

export type BudgetInsert = {
  category: string;
  monthly_limit: number;
};

export async function fetchBudgets(): Promise<Budget[]> {
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .order('category', { ascending: true });
  if (error) {
    console.error('Budget fetch error:', error);
    return [];
  }
  return (data as Budget[]) || [];
}

export async function upsertBudget(category: string, monthlyLimit: number): Promise<boolean> {
  const { error } = await supabase
    .from('budgets')
    .upsert({ category, monthly_limit: monthlyLimit }, { onConflict: 'category' });
  if (error) {
    console.error('Budget upsert error:', error);
    return false;
  }
  return true;
}

export async function deleteBudget(id: string): Promise<boolean> {
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) {
    console.error('Budget delete error:', error);
    return false;
  }
  return true;
}

export type ParseResponse = {
  parsed: {
    description: string;
    amount: number | null;
    category: string;
    merchant: string | null;
    paymentMethod: string | null;
    expenseDate: string;
    confidence: number;
  };
  saved: boolean;
  id: string | null;
};

export async function parseExpenseAI(input: string, save = false): Promise<ParseResponse | null> {
  try {
    const url = `${supabaseUrl}/functions/v1/parse-expense`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({ input, save }),
    });
    if (!res.ok) {
      console.error('Edge function error:', res.status);
      return null;
    }
    const data = await res.json();
    if (data.error) {
      console.error('Edge function error:', data.error);
      return null;
    }
    return data as ParseResponse;
  } catch (err) {
    console.error('Edge function call failed:', err);
    return null;
  }
}
