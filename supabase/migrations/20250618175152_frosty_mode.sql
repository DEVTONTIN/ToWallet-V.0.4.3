-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Service can insert price data" ON price_history;
DROP POLICY IF EXISTS "Authenticated users can insert price data" ON price_history;
DROP POLICY IF EXISTS "Anonymous can insert price data" ON price_history;

-- Allow service role to insert price data (for automated price updates)
CREATE POLICY "Service can insert price data"
  ON price_history
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow authenticated users to insert price data (for admin functions or manual updates)
CREATE POLICY "Authenticated users can insert price data"
  ON price_history
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow anon role to insert price data (for public price feeds)
CREATE POLICY "Anonymous can insert price data"
  ON price_history
  FOR INSERT
  TO anon
  WITH CHECK (true);