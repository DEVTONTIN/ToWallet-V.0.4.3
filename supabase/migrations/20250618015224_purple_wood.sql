/*
  # Fix RLS policies for user registration

  1. Security Changes
    - Allow anonymous users to insert during registration
    - Separate policies for different operations (SELECT, UPDATE, DELETE)
    - Use SECURITY DEFINER functions to bypass RLS when needed

  2. Policy Updates
    - Users table: separate policies for INSERT, SELECT, UPDATE
    - Wallets table: separate policies for INSERT, SELECT, UPDATE, DELETE
    - Functions with elevated privileges for registration process
*/

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;

-- Politique pour permettre l'insertion lors de l'inscription (anonyme)
CREATE POLICY "Allow user registration"
  ON users
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Politique pour que les utilisateurs authentifiés puissent lire leurs propres données
CREATE POLICY "Users can read own data"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Politique pour que les utilisateurs puissent modifier leurs propres données
CREATE POLICY "Users can update own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Supprimer l'ancienne politique des wallets
DROP POLICY IF EXISTS "Users can manage own wallets" ON wallets;

-- Politique pour permettre l'insertion de wallets lors de l'inscription
CREATE POLICY "Allow wallet creation during registration"
  ON wallets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Politique pour que les utilisateurs authentifiés puissent lire leurs propres wallets
CREATE POLICY "Users can read own wallets"
  ON wallets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Politique pour que les utilisateurs puissent modifier leurs propres wallets
CREATE POLICY "Users can update own wallets"
  ON wallets
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Politique pour que les utilisateurs puissent supprimer leurs propres wallets
CREATE POLICY "Users can delete own wallets"
  ON wallets
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Mettre à jour la fonction register_user_with_wallet pour utiliser SECURITY DEFINER
CREATE OR REPLACE FUNCTION register_user_with_wallet(
  user_email text,
  user_password_hash text,
  user_display_name text,
  wallet_name text,
  wallet_address text,
  wallet_internal_id text,
  encrypted_mnemonic_data text,
  encrypted_private_key_data text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- Permet à la fonction de contourner RLS
AS $$
DECLARE
  new_user_id uuid;
  new_wallet_id uuid;
  result jsonb;
BEGIN
  -- Vérifier si l'email existe déjà
  IF EXISTS (SELECT 1 FROM users WHERE email = user_email) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Un compte avec cet email existe déjà'
    );
  END IF;
  
  -- Vérifier si l'internal_id existe déjà
  IF EXISTS (SELECT 1 FROM wallets WHERE internal_id = wallet_internal_id) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'ID interne déjà utilisé'
    );
  END IF;
  
  -- Vérifier si l'adresse existe déjà
  IF EXISTS (SELECT 1 FROM wallets WHERE address = wallet_address) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Adresse de portefeuille déjà utilisée'
    );
  END IF;
  
  -- Créer l'utilisateur directement (contourne RLS avec SECURITY DEFINER)
  INSERT INTO users (
    email,
    password_hash,
    display_name,
    is_verified
  ) VALUES (
    user_email,
    user_password_hash,
    COALESCE(user_display_name, split_part(user_email, '@', 1)),
    false
  ) RETURNING id INTO new_user_id;
  
  -- Créer le portefeuille directement (contourne RLS avec SECURITY DEFINER)
  INSERT INTO wallets (
    user_id,
    name,
    address,
    internal_id,
    encrypted_mnemonic,
    encrypted_private_key,
    balance_fre,
    balance_ton,
    balance_usdt,
    balance_btc,
    is_active
  ) VALUES (
    new_user_id,
    wallet_name,
    wallet_address,
    wallet_internal_id,
    encrypted_mnemonic_data,
    encrypted_private_key_data,
    0, -- FRE balance starts at 0
    0, -- TON balance starts at 0
    0, -- USDT balance starts at 0
    0, -- BTC balance starts at 0
    true
  ) RETURNING id INTO new_wallet_id;
  
  -- Créer une notification de bienvenue
  INSERT INTO notifications (user_id, type, title, message, data) VALUES (
    new_user_id,
    'system',
    'Bienvenue sur ToWalletToWallet !',
    'Votre portefeuille a été créé avec succès. Commencez par recevoir vos premiers tokens.',
    jsonb_build_object('wallet_id', new_wallet_id)
  );
  
  -- Retourner le succès avec les IDs
  RETURN jsonb_build_object(
    'success', true,
    'user_id', new_user_id,
    'wallet_id', new_wallet_id,
    'message', 'Compte créé avec succès'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    -- En cas d'erreur, retourner l'erreur
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Erreur lors de la création du compte: ' || SQLERRM
    );
END;
$$;

-- Mettre à jour la fonction get_user_by_email avec SECURITY DEFINER
CREATE OR REPLACE FUNCTION get_user_by_email(user_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- Permet à la fonction de contourner RLS
AS $$
DECLARE
  user_data jsonb;
  wallet_data jsonb;
BEGIN
  -- Récupérer les données utilisateur
  SELECT jsonb_build_object(
    'id', id,
    'email', email,
    'password_hash', password_hash,
    'display_name', display_name,
    'is_verified', is_verified,
    'created_at', created_at
  ) INTO user_data
  FROM users
  WHERE email = user_email;
  
  IF user_data IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Utilisateur non trouvé');
  END IF;
  
  -- Récupérer les données du portefeuille principal
  SELECT jsonb_build_object(
    'id', id,
    'name', name,
    'address', address,
    'internal_id', internal_id,
    'encrypted_mnemonic', encrypted_mnemonic,
    'encrypted_private_key', encrypted_private_key,
    'balance_fre', balance_fre,
    'balance_ton', balance_ton,
    'balance_usdt', balance_usdt,
    'balance_btc', balance_btc
  ) INTO wallet_data
  FROM wallets
  WHERE user_id = (user_data->>'id')::uuid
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