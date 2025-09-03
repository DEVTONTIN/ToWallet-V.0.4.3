/*
  # Ajout du système d'identifiant interne à 6 caractères

  1. Modifications de la table wallets
    - Ajout de la colonne internal_id (6 caractères alphanumériques)
    - Index et contrainte unique sur internal_id

  2. Modifications de la table transactions
    - Ajout des colonnes from_internal_id et to_internal_id
    - Mise à jour des types de transactions autorisés

  3. Fonctions utilitaires
    - Fonction pour générer un ID interne unique
    - Fonction pour effectuer des transferts internes
*/

-- Ajouter la colonne internal_id à la table wallets
ALTER TABLE wallets ADD COLUMN IF NOT EXISTS internal_id text UNIQUE;

-- Créer un index sur internal_id pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_wallets_internal_id ON wallets(internal_id);

-- Fonction pour générer un internal_id unique à 6 caractères
CREATE OR REPLACE FUNCTION generate_internal_id()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i integer;
  is_unique boolean := false;
  attempts integer := 0;
  max_attempts integer := 100;
BEGIN
  WHILE NOT is_unique AND attempts < max_attempts LOOP
    result := '';
    
    -- Premier caractère toujours une lettre
    result := result || substr(chars, floor(random() * 26)::integer + 1, 1);
    
    -- 5 caractères suivants peuvent être lettres ou chiffres
    FOR i IN 1..5 LOOP
      result := result || substr(chars, floor(random() * length(chars))::integer + 1, 1);
    END LOOP;
    
    -- Vérifier l'unicité
    SELECT NOT EXISTS(SELECT 1 FROM wallets WHERE internal_id = result) INTO is_unique;
    attempts := attempts + 1;
  END LOOP;
  
  IF NOT is_unique THEN
    RAISE EXCEPTION 'Impossible de générer un ID interne unique après % tentatives', max_attempts;
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Générer des internal_id pour les wallets existants qui n'en ont pas
UPDATE wallets 
SET internal_id = generate_internal_id() 
WHERE internal_id IS NULL;

-- Rendre la colonne internal_id obligatoire maintenant qu'elle est remplie
ALTER TABLE wallets ALTER COLUMN internal_id SET NOT NULL;

-- Ajouter les colonnes pour les transferts internes dans la table transactions
ALTER TABLE transactions 
  ADD COLUMN IF NOT EXISTS from_internal_id text,
  ADD COLUMN IF NOT EXISTS to_internal_id text;

-- Mettre à jour les types de transactions autorisés
ALTER TABLE transactions 
  DROP CONSTRAINT IF EXISTS transactions_type_check;

ALTER TABLE transactions 
  ADD CONSTRAINT transactions_type_check 
  CHECK (type IN ('sent', 'received', 'internal_sent', 'internal_received'));

-- Fonction pour effectuer un transfert interne
CREATE OR REPLACE FUNCTION perform_internal_transfer(
  from_wallet_id uuid,
  to_internal_id text,
  transfer_amount numeric,
  transfer_asset text,
  transfer_comment text DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  to_wallet_id uuid;
  from_internal_id text;
  transaction_id uuid;
  fee_amount numeric := 0.015; -- Frais fixe de 0.015 TON
BEGIN
  -- Trouver le portefeuille destinataire
  SELECT id INTO to_wallet_id
  FROM wallets
  WHERE internal_id = to_internal_id AND is_active = true;
  
  IF to_wallet_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Portefeuille destinataire introuvable');
  END IF;
  
  -- Obtenir l'internal_id de l'expéditeur
  SELECT internal_id INTO from_internal_id
  FROM wallets
  WHERE id = from_wallet_id;
  
  -- Vérifier que ce n'est pas un auto-transfert
  IF from_wallet_id = to_wallet_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Auto-transfert non autorisé');
  END IF;
  
  -- Vérifier le solde suffisant pour le montant + frais TON
  IF NOT check_sufficient_balance(from_wallet_id, transfer_asset, transfer_amount) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde insuffisant pour le montant');
  END IF;
  
  -- Vérifier le solde TON suffisant pour les frais (sauf si on transfère des TON)
  IF transfer_asset != 'TON' AND NOT check_sufficient_balance(from_wallet_id, 'TON', fee_amount) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde TON insuffisant pour les frais (0.015 TON requis)');
  END IF;
  
  -- Si on transfère des TON, vérifier qu'on a assez pour le montant + frais
  IF transfer_asset = 'TON' AND NOT check_sufficient_balance(from_wallet_id, 'TON', transfer_amount + fee_amount) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde TON insuffisant (montant + 0.015 TON de frais requis)');
  END IF;
  
  -- Créer la transaction d'envoi
  INSERT INTO transactions (
    wallet_id, type, asset, amount, fee, to_internal_id, comment, status
  ) VALUES (
    from_wallet_id, 'internal_sent', transfer_asset, transfer_amount, fee_amount, to_internal_id, transfer_comment, 'confirmed'
  ) RETURNING id INTO transaction_id;
  
  -- Créer la transaction de réception
  INSERT INTO transactions (
    wallet_id, type, asset, amount, fee, from_internal_id, comment, status
  ) VALUES (
    to_wallet_id, 'internal_received', transfer_asset, transfer_amount, 0, from_internal_id, transfer_comment, 'confirmed'
  );
  
  -- Mettre à jour les soldes
  PERFORM update_wallet_balance(from_wallet_id, transfer_asset, -transfer_amount);
  PERFORM update_wallet_balance(to_wallet_id, transfer_asset, transfer_amount);
  
  -- Déduire les frais en TON (sauf si on a déjà déduit lors du transfert TON)
  IF transfer_asset != 'TON' THEN
    PERFORM update_wallet_balance(from_wallet_id, 'TON', -fee_amount);
  END IF;
  
  RETURN jsonb_build_object('success', true, 'transaction_id', transaction_id, 'fee', fee_amount);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier le solde suffisant
CREATE OR REPLACE FUNCTION check_sufficient_balance(
  wallet_uuid uuid,
  asset_name text,
  required_amount numeric
)
RETURNS boolean AS $$
DECLARE
  current_balance numeric;
BEGIN
  CASE asset_name
    WHEN 'FRE' THEN
      SELECT balance_fre INTO current_balance FROM wallets WHERE id = wallet_uuid;
    WHEN 'TON' THEN
      SELECT balance_ton INTO current_balance FROM wallets WHERE id = wallet_uuid;
    WHEN 'USDT' THEN
      SELECT balance_usdt INTO current_balance FROM wallets WHERE id = wallet_uuid;
    WHEN 'BTC' THEN
      SELECT balance_btc INTO current_balance FROM wallets WHERE id = wallet_uuid;
    ELSE
      RETURN false;
  END CASE;
  
  RETURN current_balance >= required_amount;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour mettre à jour le solde d'un portefeuille
CREATE OR REPLACE FUNCTION update_wallet_balance(
  wallet_uuid uuid,
  asset_name text,
  amount_change numeric
)
RETURNS void AS $$
BEGIN
  CASE asset_name
    WHEN 'FRE' THEN
      UPDATE wallets SET balance_fre = balance_fre + amount_change WHERE id = wallet_uuid;
    WHEN 'TON' THEN
      UPDATE wallets SET balance_ton = balance_ton + amount_change WHERE id = wallet_uuid;
    WHEN 'USDT' THEN
      UPDATE wallets SET balance_usdt = balance_usdt + amount_change WHERE id = wallet_uuid;
    WHEN 'BTC' THEN
      UPDATE wallets SET balance_btc = balance_btc + amount_change WHERE id = wallet_uuid;
  END CASE;
END;
$$ LANGUAGE plpgsql;