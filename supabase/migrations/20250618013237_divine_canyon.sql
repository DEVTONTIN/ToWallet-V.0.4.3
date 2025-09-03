/*
  # Création du système de parrainage

  1. Nouvelle table
    - `referrals`
      - `id` (uuid, clé primaire)
      - `referrer_id` (uuid, référence vers users)
      - `referred_id` (uuid, référence vers users)
      - `referral_code` (text, unique)
      - `reward_amount` (numeric)
      - `reward_asset` (text, défaut 'FRE')
      - `status` (text, 'pending' | 'completed' | 'paid')
      - `completed_at` (timestamp, optionnel)
      - `created_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `referrals`
    - Politique pour que les utilisateurs puissent voir leurs parrainages
*/

CREATE TABLE IF NOT EXISTS referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid REFERENCES users(id) ON DELETE CASCADE,
  referred_id uuid REFERENCES users(id) ON DELETE CASCADE,
  referral_code text UNIQUE NOT NULL,
  reward_amount numeric DEFAULT 10,
  reward_asset text DEFAULT 'FRE',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'paid')),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_referrals_referrer_id ON referrals(referrer_id);
CREATE INDEX idx_referrals_referred_id ON referrals(referred_id);
CREATE INDEX idx_referrals_code ON referrals(referral_code);
CREATE INDEX idx_referrals_status ON referrals(status);

-- Activer RLS
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent voir leurs parrainages
CREATE POLICY "Users can view own referrals"
  ON referrals
  FOR SELECT
  TO authenticated
  USING (referrer_id = auth.uid() OR referred_id = auth.uid());

-- Politique pour créer des parrainages
CREATE POLICY "Users can create referrals"
  ON referrals
  FOR INSERT
  TO authenticated
  WITH CHECK (referrer_id = auth.uid());

-- Fonction pour générer un code de parrainage unique
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars))::integer + 1, 1);
  END LOOP;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;