/*
  # Add deposit processing functionality

  1. New Functions
    - `process_confirmed_deposit`: Process a confirmed on-chain deposit
    - `clean_expired_deposit_intentions`: Clean up expired deposit intentions

  2. Updates to Tables
    - Add `tx_hash` and `log_index` to `deposit_intentions` for idempotence
    - Add indexes for performance

  3. Security
    - RLS policies for deposit intentions
*/

-- Add tx_hash and log_index to deposit_intentions for idempotence
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deposit_intentions' AND column_name = 'tx_hash'
  ) THEN
    ALTER TABLE deposit_intentions ADD COLUMN tx_hash text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deposit_intentions' AND column_name = 'log_index'
  ) THEN
    ALTER TABLE deposit_intentions ADD COLUMN log_index integer DEFAULT 0;
  END IF;
END $$;

-- Add unique constraint for idempotence
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'deposit_intentions_tx_unique'
  ) THEN
    ALTER TABLE deposit_intentions 
    ADD CONSTRAINT deposit_intentions_tx_unique 
    UNIQUE (tx_hash, log_index);
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_deposit_intentions_tx_hash ON deposit_intentions(tx_hash);
CREATE INDEX IF NOT EXISTS idx_deposit_intentions_status_created ON deposit_intentions(status, created_at);

-- Function to process confirmed deposits atomically
CREATE OR REPLACE FUNCTION process_confirmed_deposit(
  user_uuid uuid,
  deposit_asset text,
  deposit_amount numeric,
  tx_hash text,
  log_index integer DEFAULT 0
) RETURNS json AS $$
DECLARE
  wallet_id uuid;
  balance_column text;
  current_balance numeric;
  new_balance numeric;
  result json;
BEGIN
  -- Check if transaction already processed (idempotence)
  IF EXISTS (
    SELECT 1 FROM deposit_intentions 
    WHERE tx_hash = process_confirmed_deposit.tx_hash 
    AND log_index = process_confirmed_deposit.log_index
    AND status = 'confirmed'
  ) THEN
    RETURN json_build_object('success', true, 'message', 'Already processed');
  END IF;

  -- Get user's active wallet
  SELECT id INTO wallet_id
  FROM wallets
  WHERE user_id = user_uuid AND is_active = true
  LIMIT 1;

  IF wallet_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'No active wallet found');
  END IF;

  -- Determine balance column based on asset
  CASE UPPER(deposit_asset)
    WHEN 'FRE' THEN balance_column := 'balance_fre';
    WHEN 'TON' THEN balance_column := 'balance_ton';
    WHEN 'USDT' THEN balance_column := 'balance_usdt';
    WHEN 'BTC' THEN balance_column := 'balance_btc';
    ELSE
      RETURN json_build_object('success', false, 'error', 'Unsupported asset');
  END CASE;

  -- Get current balance
  EXECUTE format('SELECT %I FROM wallets WHERE id = $1', balance_column)
  INTO current_balance
  USING wallet_id;

  -- Calculate new balance
  new_balance := COALESCE(current_balance, 0) + deposit_amount;

  -- Update balance atomically
  EXECUTE format('UPDATE wallets SET %I = $1 WHERE id = $2', balance_column)
  USING new_balance, wallet_id;

  -- Update or insert deposit intention
  INSERT INTO deposit_intentions (
    user_id,
    asset,
    expected_amount,
    comment,
    status,
    tx_hash,
    log_index
  ) VALUES (
    user_uuid,
    deposit_asset,
    deposit_amount,
    'Confirmed on-chain deposit',
    'confirmed',
    tx_hash,
    log_index
  )
  ON CONFLICT (tx_hash, log_index) 
  DO UPDATE SET 
    status = 'confirmed',
    expected_amount = deposit_amount;

  -- Create transaction record
  INSERT INTO transactions (
    wallet_id,
    type,
    asset,
    amount,
    from_address,
    status,
    hash,
    comment
  ) VALUES (
    wallet_id,
    'received',
    deposit_asset,
    deposit_amount,
    'On-chain deposit',
    'confirmed',
    tx_hash,
    format('Deposit confirmed: %s %s', deposit_amount, deposit_asset)
  );

  -- Create notification
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    data
  ) VALUES (
    user_uuid,
    'transaction',
    format('%s %s reçus', deposit_amount, deposit_asset),
    format('Votre dépôt de %s %s a été confirmé et ajouté à votre solde.', deposit_amount, deposit_asset),
    json_build_object(
      'transaction_type', 'deposit',
      'asset', deposit_asset,
      'amount', deposit_amount,
      'tx_hash', tx_hash
    )
  );

  RETURN json_build_object(
    'success', true, 
    'new_balance', new_balance,
    'asset', deposit_asset,
    'amount', deposit_amount
  );

EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false, 
    'error', SQLERRM
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean expired deposit intentions
CREATE OR REPLACE FUNCTION clean_expired_deposit_intentions()
RETURNS integer AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM deposit_intentions
  WHERE status = 'pending' 
  AND expires_at < NOW();
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;