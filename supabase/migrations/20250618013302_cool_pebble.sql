/*
  # Fonctions et triggers utilitaires

  1. Fonctions
    - Fonction pour mettre à jour les soldes des portefeuilles
    - Fonction pour calculer les récompenses de staking
    - Fonction pour gérer les transferts internes

  2. Triggers
    - Trigger pour mettre à jour les soldes après une transaction
    - Trigger pour créer des notifications automatiques
*/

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

-- Fonction pour calculer les récompenses de staking
CREATE OR REPLACE FUNCTION calculate_staking_reward(
  principal numeric,
  apy numeric,
  days integer
)
RETURNS numeric AS $$
BEGIN
  -- Calcul avec intérêts composés annuels
  RETURN principal * (power(1 + apy / 100, days::numeric / 365) - 1);
END;
$$ LANGUAGE plpgsql;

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
  transaction_id uuid;
  result jsonb;
BEGIN
  -- Trouver le portefeuille destinataire
  SELECT id INTO to_wallet_id
  FROM wallets
  WHERE internal_id = to_internal_id AND is_active = true;
  
  IF to_wallet_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Portefeuille destinataire introuvable');
  END IF;
  
  -- Vérifier que ce n'est pas un auto-transfert
  IF from_wallet_id = to_wallet_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Auto-transfert non autorisé');
  END IF;
  
  -- Vérifier le solde suffisant
  IF NOT check_sufficient_balance(from_wallet_id, transfer_asset, transfer_amount) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde insuffisant');
  END IF;
  
  -- Créer la transaction d'envoi
  INSERT INTO transactions (
    wallet_id, type, asset, amount, to_internal_id, comment, status
  ) VALUES (
    from_wallet_id, 'internal_sent', transfer_asset, transfer_amount, to_internal_id, transfer_comment, 'confirmed'
  ) RETURNING id INTO transaction_id;
  
  -- Créer la transaction de réception
  INSERT INTO transactions (
    wallet_id, type, asset, amount, from_internal_id, comment, status
  ) VALUES (
    to_wallet_id, 'internal_received', transfer_asset, transfer_amount, 
    (SELECT internal_id FROM wallets WHERE id = from_wallet_id), transfer_comment, 'confirmed'
  );
  
  -- Mettre à jour les soldes
  PERFORM update_wallet_balance(from_wallet_id, transfer_asset, -transfer_amount);
  PERFORM update_wallet_balance(to_wallet_id, transfer_asset, transfer_amount);
  
  RETURN jsonb_build_object('success', true, 'transaction_id', transaction_id);
END;
$$ LANGUAGE plpgsql;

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

-- Fonction pour créer une notification
CREATE OR REPLACE FUNCTION create_notification(
  target_user_id uuid,
  notification_type text,
  notification_title text,
  notification_message text,
  notification_data jsonb DEFAULT '{}'
)
RETURNS uuid AS $$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (target_user_id, notification_type, notification_title, notification_message, notification_data)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour créer des notifications automatiques lors des transactions
CREATE OR REPLACE FUNCTION notify_transaction()
RETURNS TRIGGER AS $$
DECLARE
  wallet_user_id uuid;
  notification_title text;
  notification_message text;
BEGIN
  -- Obtenir l'ID utilisateur du portefeuille
  SELECT user_id INTO wallet_user_id FROM wallets WHERE id = NEW.wallet_id;
  
  -- Créer le titre et message selon le type de transaction
  CASE NEW.type
    WHEN 'received', 'internal_received' THEN
      notification_title := 'Fonds reçus';
      notification_message := format('Vous avez reçu %s %s', NEW.amount, NEW.asset);
    WHEN 'sent', 'internal_sent' THEN
      notification_title := 'Fonds envoyés';
      notification_message := format('Vous avez envoyé %s %s', NEW.amount, NEW.asset);
  END CASE;
  
  -- Créer la notification
  PERFORM create_notification(
    wallet_user_id,
    'transaction',
    notification_title,
    notification_message,
    jsonb_build_object('transaction_id', NEW.id, 'amount', NEW.amount, 'asset', NEW.asset)
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer le trigger sur les transactions
CREATE TRIGGER trigger_notify_transaction
  AFTER INSERT ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION notify_transaction();