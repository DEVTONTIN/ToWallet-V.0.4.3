/*
  # Création de la table des portefeuilles

  1. Nouvelle table
    - `wallets`
      - `id` (uuid, clé primaire)
      - `user_id` (uuid, référence vers users)
      - `name` (text)
      - `address` (text, unique)
      - `internal_id` (text, unique, identifiant à 6 caractères)
      - `encrypted_mnemonic` (text, phrase de récupération chiffrée)
      - `encrypted_private_key` (text, clé privée chiffrée)
      - `balance_fre` (numeric, défaut 0)
      - `balance_ton` (numeric, défaut 0)
      - `balance_usdt` (numeric, défaut 0)
      - `balance_btc` (numeric, défaut 0)
      - `is_active` (boolean, défaut true)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `wallets`
    - Politique pour que les utilisateurs puissent gérer leurs propres portefeuilles
*/

CREATE TABLE IF NOT EXISTS wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Mon Portefeuille',
  address text UNIQUE NOT NULL,
  internal_id text UNIQUE NOT NULL,
  encrypted_mnemonic text NOT NULL,
  encrypted_private_key text NOT NULL,
  balance_fre numeric DEFAULT 0,
  balance_ton numeric DEFAULT 0,
  balance_usdt numeric DEFAULT 0,
  balance_btc numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_wallets_user_id ON wallets(user_id);
CREATE INDEX idx_wallets_internal_id ON wallets(internal_id);
CREATE INDEX idx_wallets_address ON wallets(address);

-- Activer RLS
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent gérer leurs propres portefeuilles
CREATE POLICY "Users can manage own wallets"
  ON wallets
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid());

-- Trigger pour updated_at
CREATE TRIGGER update_wallets_updated_at
  BEFORE UPDATE ON wallets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour générer un internal_id unique
CREATE OR REPLACE FUNCTION generate_internal_id()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i integer;
BEGIN
  -- Premier caractère toujours une lettre
  result := result || substr(chars, floor(random() * 26)::integer + 1, 1);
  
  -- 5 caractères suivants peuvent être lettres ou chiffres
  FOR i IN 1..5 LOOP
    result := result || substr(chars, floor(random() * length(chars))::integer + 1, 1);
  END LOOP;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;