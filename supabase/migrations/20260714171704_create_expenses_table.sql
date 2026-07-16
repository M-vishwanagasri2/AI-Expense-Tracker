/*
# Create expenses table (single-tenant, no auth)

1. New Tables
- `expenses`
  - `id` (uuid, primary key)
  - `description` (text, not null) - what the expense was for
  - `amount` (numeric(12,2), not null) - cost in dollars
  - `category` (text, not null) - AI-assigned category
  - `expense_date` (date, not null) - when the expense occurred
  - `merchant` (text) - optional merchant/vendor name
  - `payment_method` (text) - optional card/cash/etc
  - `notes` (text) - optional user notes
  - `created_at` (timestamptz, default now())
2. Indexes
- index on `expense_date` for date-range queries
- index on `category` for category aggregation
3. Security
- Enable RLS on `expenses`.
- Allow anon + authenticated CRUD because the data is intentionally shared/public (single-tenant app, no sign-in).
*/

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  category text NOT NULL DEFAULT 'Other',
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  merchant text,
  payment_method text,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_expenses" ON expenses;
CREATE POLICY "anon_select_expenses" ON expenses FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_expenses" ON expenses;
CREATE POLICY "anon_insert_expenses" ON expenses FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_expenses" ON expenses;
CREATE POLICY "anon_update_expenses" ON expenses FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_expenses" ON expenses;
CREATE POLICY "anon_delete_expenses" ON expenses FOR DELETE
  TO anon, authenticated USING (true);
