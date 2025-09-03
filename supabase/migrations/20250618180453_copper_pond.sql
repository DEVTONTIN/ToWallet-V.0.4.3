-- Création d'une fonction pour nettoyer l'historique des prix
CREATE OR REPLACE FUNCTION clean_old_price_history(keep_count integer DEFAULT 1000)
RETURNS void AS $$
DECLARE
  asset_name text;
BEGIN
  -- Pour chaque asset
  FOR asset_name IN SELECT DISTINCT asset FROM price_history LOOP
    -- Supprimer les entrées les plus anciennes au-delà de keep_count
    DELETE FROM price_history
    WHERE id IN (
      SELECT id FROM price_history
      WHERE asset = asset_name
      ORDER BY timestamp DESC
      OFFSET keep_count
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql;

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