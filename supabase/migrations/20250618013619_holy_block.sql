/*
  # Fonction complète d'inscription utilisateur

  1. Création d'utilisateur
    - Validation email unique
    - Hash du mot de passe
    - Création du portefeuille associé
    
  2. Sécurité
    - Vérification des données
    - Gestion des erreurs
    - Transactions atomiques
*/

-- Fonction complète pour l'inscription d'un nouvel utilisateur avec portefeuille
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
RETURNS jsonb AS $$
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
  
  -- Créer l'utilisateur
  SELECT create_new_user(user_email, user_password_hash, user_display_name) INTO new_user_id;
  
  -- Créer le portefeuille
  SELECT create_new_wallet(
    new_user_id,
    wallet_name,
    wallet_address,
    wallet_internal_id,
    encrypted_mnemonic_data,
    encrypted_private_key_data
  ) INTO new_wallet_id;
  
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
$$ LANGUAGE plpgsql;

-- Fonction pour obtenir les informations d'un utilisateur par email
CREATE OR REPLACE FUNCTION get_user_by_email(user_email text)
RETURNS jsonb AS $$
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
$$ LANGUAGE plpgsql;