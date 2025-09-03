/*
  # Création de la table des transactions

  1. Nouvelle table
    - `transactions`
      - `id` (uuid, clé primaire)
      - `wallet_id` (uuid, référence vers wallets)
      - `type` (text, 'sent' | 'received' | 'internal_sent' | 'internal_received')
      - `asset` (text, 'FRE' | 'TON' | 'USDT' | 'BTC')
      - `amount` (numeric)
      - `fee` (numeric, optionnel)
      - `from_address` (text)
      - `to_address` (text)
      - `from_internal_id` (text, optionnel pour transferts internes)
      - `to_internal_id` (text, optionnel pour transferts internes)
      - `hash` (text, optionnel pour transactions blockchain)
      - `comment` (text, optionnel)
      - `status` (text, 'pending' | 'confirmed' | 'failed')
      - `confirmations` (integer, défaut 0)
      - `block_height` (integer, optionnel)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `transactions`
    - Politique pour que les utilisateurs puissent voir leurs propres transactions
*/

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid REFERENCES wallets(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('sent', 'received', 'internal_sent', 'internal_received')),
  asset text NOT NULL CHECK (asset IN ('FRE', 'TON', 'USDT', 'BTC')),
  amount numeric NOT NULL CHECK (amount > 0),
  fee numeric DEFAULT 0,
  from_address text,
  to_address text,
  from_internal_id text,
  to_internal_id text,
  hash text,
  comment text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
  confirmations integer DEFAULT 0,
  block_height integer,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_transactions_wallet_id ON transactions(wallet_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_asset ON transactions(asset);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_hash ON transactions(hash);

-- Activer RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent voir leurs propres transactions
CREATE POLICY "Users can view own transactions"
  ON transactions
  FOR SELECT
  TO authenticated
  USING (
    wallet_id IN (
      SELECT id FROM wallets WHERE user_id = auth.uid()
    )
  );

-- Politique pour créer des transactions
CREATE POLICY "Users can create transactions"
  ON transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    wallet_id IN (
      SELECT id FROM wallets WHERE user_id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();