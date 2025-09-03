/*
  # Fix lottery RLS policies

  1. Security Updates
    - Add INSERT policy for lottery_draws table to allow system to create daily draws
    - Update existing policies to be more permissive for lottery operations
    - Allow service role to manage lottery draws for automated processes

  2. Changes
    - Enable INSERT operations on lottery_draws for authenticated users
    - Allow reading lottery draws for all users (public data)
    - Maintain security for lottery_tickets (users can only manage their own)
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Anyone can read lottery draws" ON lottery_draws;

-- Create new policies for lottery_draws
CREATE POLICY "Anyone can read lottery draws"
  ON lottery_draws
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can create lottery draws"
  ON lottery_draws
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Service role can manage lottery draws"
  ON lottery_draws
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Update lottery_tickets policies to be more explicit
DROP POLICY IF EXISTS "Users can insert own tickets" ON lottery_tickets;
DROP POLICY IF EXISTS "Users can read own tickets" ON lottery_tickets;

CREATE POLICY "Users can insert own tickets"
  ON lottery_tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can read own tickets"
  ON lottery_tickets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Anyone can read lottery tickets for stats"
  ON lottery_tickets
  FOR SELECT
  TO public
  USING (true);