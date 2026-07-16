/*
# Add user_id to expenses & budgets, switch to owner-scoped RLS

1. Modified Tables
- `expenses`: add `user_id` (uuid, not null, defaults to auth.uid(), references auth.users)
- `budgets`: add `user_id` (uuid, not null, defaults to auth.uid(), references auth.users)
- Both tables get a DEFAULT auth.uid() so client inserts that omit user_id still pass RLS.
2. Indexes
- Add index on expenses(user_id) and budgets(user_id) for per-user queries.
3. Security
- Drop all existing anon-accessible policies on both tables.
- Create new owner-scoped policies (TO authenticated, auth.uid() = user_id) for SELECT/INSERT/UPDATE/DELETE.
- This is a multi-user app now — each user sees only their own data.
4. Important Notes
- Existing rows (if any) would need user_id backfilled, but tables are empty.
- The DEFAULT auth.uid() ensures inserts work without the frontend passing user_id.
*/

-- Add user_id to expenses
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON expenses(user_id);

-- Add user_id to budgets
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON budgets(user_id);

-- Drop old anon policies on expenses
DROP POLICY IF EXISTS "anon_select_expenses" ON expenses;
DROP POLICY IF EXISTS "anon_insert_expenses" ON expenses;
DROP POLICY IF EXISTS "anon_update_expenses" ON expenses;
DROP POLICY IF EXISTS "anon_delete_expenses" ON expenses;

-- New owner-scoped policies on expenses
CREATE POLICY "select_own_expenses" ON expenses FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_expenses" ON expenses FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_expenses" ON expenses FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_expenses" ON expenses FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Drop old anon policies on budgets
DROP POLICY IF EXISTS "anon_select_budgets" ON budgets;
DROP POLICY IF EXISTS "anon_insert_budgets" ON budgets;
DROP POLICY IF EXISTS "anon_update_budgets" ON budgets;
DROP POLICY IF EXISTS "anon_delete_budgets" ON budgets;

-- New owner-scoped policies on budgets
CREATE POLICY "select_own_budgets" ON budgets FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_budgets" ON budgets FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_budgets" ON budgets FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_budgets" ON budgets FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
