/*
  # Fix price_history table RLS policies

  1. Security Changes
    - Add policy to allow service role to insert price data
    - Add policy to allow authenticated users to insert price data (for admin functions)
    - Keep existing SELECT policy for authenticated users

  This migration fixes the RLS violation error when the price service tries to insert new price data.
*/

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