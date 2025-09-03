/*
  # Mise à jour des valeurs par défaut pour les nouveaux portefeuilles

  1. Modifications des contraintes
    - S'assurer que tous les soldes commencent à 0
    - Pas de données pré-remplies
    
  2. Fonctions mises à jour
    - Création de portefeuille avec soldes à zéro
    - Pas d'historique initial
*/

-- Mettre à jour la table wallets pour s'assurer que les soldes par défaut sont à 0
ALTER TABLE wallets 
  ALTER COLUMN balance_fre SET DEFAULT 0,
  ALTER COLUMN balance_ton SET DEFAULT 0,
  ALTER COLUMN balance_usdt SET DEFAULT 0,
  ALTER COLUMN balance_btc SET DEFAULT 0;

-- Fonction pour créer un nouveau portefeuille avec soldes à zéro
CREATE OR REPLACE FUNCTION create_new_wallet(
  owner_user_id uuid,
  wallet_name text,
  wallet_address text,
  wallet_internal_id text,
  encrypted_mnemonic_data text,
  encrypted_private_key_data text
)
RETURNS uuid AS $$
DECLARE
  new_wallet_id uuid;
BEGIN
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
    owner_user_id,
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
  PERFORM create_notification(
    owner_user_id,
    'system',
    'Bienvenue sur ToWalletToWallet !',
    'Votre portefeuille a été créé avec succès. Commencez par recevoir vos premiers tokens.',
    jsonb_build_object('wallet_id', new_wallet_id)
  );
  
  RETURN new_wallet_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour créer un nouvel utilisateur
CREATE OR REPLACE FUNCTION create_new_user(
  user_email text,
  user_password_hash text,
  user_display_name text DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  new_user_id uuid;
BEGIN
  INSERT INTO users (
    email,
    password_hash,
    display_name,
    is_verified
  ) VALUES (
    user_email,
    user_password_hash,
    COALESCE(user_display_name, split_part(user_email, '@', 1)),
    false -- Les nouveaux utilisateurs ne sont pas vérifiés par défaut
  ) RETURNING id INTO new_user_id;
  
  RETURN new_user_id;
END;
$$ LANGUAGE plpgsql;