/*
  # Mise à jour des politiques pour utiliser l'authentification Supabase native

  1. Politiques mises à jour
    - Utilisation de auth.uid() pour les politiques RLS
    - Suppression des anciennes fonctions personnalisées
    - Simplification de l'authentification

  2. Sécurité
    - Utilisation du système d'authentification intégré de Supabase
    - Politiques RLS basées sur auth.uid()
*/

-- Supprimer les anciennes fonctions personnalisées
DROP FUNCTION IF EXISTS register_user_with_wallet(text, text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS get_user_by_email(text);
DROP FUNCTION IF EXISTS create_new_user(text, text, text);
DROP FUNCTION IF EXISTS create_new_wallet(uuid, text, text, text, text, text);

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow user registration" ON users;
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;

DROP POLICY IF EXISTS "Allow wallet creation during registration" ON wallets;
DROP POLICY IF EXISTS "Users can read own wallets" ON wallets;
DROP POLICY IF EXISTS "Users can update own wallets" ON wallets;
DROP POLICY IF EXISTS "Users can delete own wallets" ON wallets;

-- Nouvelles politiques pour users utilisant auth.uid()
CREATE POLICY "Users can insert own profile"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can read own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Nouvelles politiques pour wallets utilisant auth.uid()
CREATE POLICY "Users can insert own wallets"
  ON wallets
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own wallets"
  ON wallets
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own wallets"
  ON wallets
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own wallets"
  ON wallets
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Mettre à jour la table users pour ne plus avoir besoin de password_hash
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ALTER COLUMN password_hash SET DEFAULT '';

-- Fonction pour obtenir les informations utilisateur avec wallet
CREATE OR REPLACE FUNCTION get_user_with_wallet()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_data jsonb;
  wallet_data jsonb;
  current_user_id uuid;
BEGIN
  -- Obtenir l'ID de l'utilisateur authentifié
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Non authentifié');
  END IF;
  
  -- Récupérer les données utilisateur
  SELECT jsonb_build_object(
    'id', id,
    'email', email,
    'display_name', display_name,
    'is_verified', is_verified,
    'created_at', created_at
  ) INTO user_data
  FROM users
  WHERE id = current_user_id;
  
  -- Récupérer les données du portefeuille principal
  SELECT jsonb_build_object(
    'id', id,
    'name', name,
    'address', address,
    'internal_id', internal_id,
    'balance_fre', balance_fre,
    'balance_ton', balance_ton,
    'balance_usdt', balance_usdt,
    'balance_btc', balance_btc
  ) INTO wallet_data
  FROM wallets
  WHERE user_id = current_user_id
  AND is_active = true
  ORDER BY created_at ASC
  LIMIT 1;
  
  RETURN jsonb_build_object(
    'success', true,
    'user', user_data,
    'wallet', wallet_data
  );
END;
$$;