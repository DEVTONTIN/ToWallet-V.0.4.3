/*
  # Création de la table de staking

  1. Nouvelle table
    - `staking_positions`
      - `id` (uuid, clé primaire)
      - `wallet_id` (uuid, référence vers wallets)
      - `asset` (text, 'FRE' principalement)
      - `amount` (numeric)
      - `apy` (numeric, taux annuel en pourcentage)
      - `duration_days` (integer)
      - `start_date` (timestamp)
      - `end_date` (timestamp)
      - `estimated_reward` (numeric)
      - `actual_reward` (numeric, défaut 0)
      - `status` (text, 'active' | 'completed' | 'cancelled')
      - `is_special_offer` (boolean, défaut false)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `staking_positions`
    - Politique pour que les utilisateurs puissent gérer leurs positions de staking
*/

CREATE TABLE IF NOT EXISTS staking_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid REFERENCES wallets(id) ON DELETE CASCADE,
  asset text NOT NULL DEFAULT 'FRE',
  amount numeric NOT NULL CHECK (amount > 0),
  apy numeric NOT NULL CHECK (apy >= 0),
  duration_days integer NOT NULL CHECK (duration_days > 0),
  start_date timestamptz NOT NULL DEFAULT now(),
  end_date timestamptz NOT NULL,
  estimated_reward numeric NOT NULL DEFAULT 0,
  actual_reward numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  is_special_offer boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_staking_wallet_id ON staking_positions(wallet_id);
CREATE INDEX idx_staking_status ON staking_positions(status);
CREATE INDEX idx_staking_end_date ON staking_positions(end_date);

-- Activer RLS
ALTER TABLE staking_positions ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent gérer leurs positions de staking
CREATE POLICY "Users can manage own staking positions"
  ON staking_positions
  FOR ALL
  TO authenticated
  USING (
    wallet_id IN (
      SELECT id FROM wallets WHERE user_id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_staking_positions_updated_at
  BEFORE UPDATE ON staking_positions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour calculer la date de fin
CREATE OR REPLACE FUNCTION calculate_end_date(start_date timestamptz, duration_days integer)
RETURNS timestamptz AS $$
BEGIN
  RETURN start_date + (duration_days || ' days')::interval;
END;
$$ LANGUAGE plpgsql;