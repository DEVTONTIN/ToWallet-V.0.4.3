/*
  # Fix get_user_by_email function

  1. Changes
    - Remove encrypted_mnemonic and encrypted_private_key from the wallet data returned
    - These fields are not needed for login since we already have the decrypted data
    - This prevents errors when trying to decrypt data that might be corrupted

  2. Security
    - Keep SECURITY DEFINER to bypass RLS
    - Only return necessary wallet information for login
*/

-- Mettre à jour la fonction get_user_by_email pour ne pas retourner les données chiffrées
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
  
  -- Récupérer les données du portefeuille principal (SANS les données chiffrées)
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
$$;