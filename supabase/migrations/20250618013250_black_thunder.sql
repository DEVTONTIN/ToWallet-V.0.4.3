/*
  # Création de l'historique des prix

  1. Nouvelle table
    - `price_history`
      - `id` (uuid, clé primaire)
      - `asset` (text, 'FRE' | 'TON' | 'USDT' | 'BTC')
      - `price_usd` (numeric)
      - `change_24h` (numeric, pourcentage)
      - `volume_24h` (numeric)
      - `market_cap` (numeric, optionnel)
      - `timestamp` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `price_history`
    - Politique pour que tous les utilisateurs authentifiés puissent lire les prix
*/

CREATE TABLE IF NOT EXISTS price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset text NOT NULL CHECK (asset IN ('FRE', 'TON', 'USDT', 'BTC')),
  price_usd numeric NOT NULL CHECK (price_usd >= 0),
  change_24h numeric DEFAULT 0,
  volume_24h numeric DEFAULT 0,
  market_cap numeric,
  timestamp timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_price_history_asset ON price_history(asset);
CREATE INDEX idx_price_history_timestamp ON price_history(timestamp DESC);
CREATE INDEX idx_price_history_asset_timestamp ON price_history(asset, timestamp DESC);

-- Activer RLS
ALTER TABLE price_history ENABLE ROW LEVEL SECURITY;

-- Politique pour que tous les utilisateurs authentifiés puissent lire les prix
CREATE POLICY "Authenticated users can read price history"
  ON price_history
  FOR SELECT
  TO authenticated
  USING (true);

-- Insérer des données de prix initiales
INSERT INTO price_history (asset, price_usd, change_24h, volume_24h, market_cap) VALUES
('FRE', 0.000275, 5.67, 125000, 2750000),
('TON', 3.00, -2.34, 45000000, 15000000000),
('USDT', 1.00, 0.01, 85000000000, 95000000000),
('BTC', 105000.00, 3.45, 25000000000, 2100000000000);