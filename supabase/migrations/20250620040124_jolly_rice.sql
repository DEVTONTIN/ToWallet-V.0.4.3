-- Create a function to create a transaction record for staking
CREATE OR REPLACE FUNCTION create_staking_transaction(
  wallet_uuid uuid,
  staking_amount numeric,
  staking_asset text,
  staking_type text,
  staking_apy numeric,
  pool_id text DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  transaction_id uuid;
  to_address text;
  comment_text text;
BEGIN
  -- Create the to_address and comment based on staking type
  IF pool_id IS NOT NULL THEN
    to_address := 'Staking:' || pool_id;
    comment_text := 'Staking dans ' || staking_type || ' (' || staking_apy || '% APY)';
  ELSE
    to_address := 'Staking:Custom';
    comment_text := 'Staking personnalisé (' || staking_apy || '% APY)';
  END IF;

  -- Insert the transaction
  INSERT INTO transactions (
    wallet_id,
    type,
    asset,
    amount,
    to_address,
    comment,
    status
  ) VALUES (
    wallet_uuid,
    'sent',
    staking_asset,
    staking_amount,
    to_address,
    comment_text,
    'confirmed'
  ) RETURNING id INTO transaction_id;

  RETURN transaction_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the create_staking_position function to create a transaction record
CREATE OR REPLACE FUNCTION create_staking_position(
  wallet_uuid uuid,
  staking_asset text,
  staking_amount numeric,
  staking_apy numeric,
  staking_duration_days integer,
  is_special boolean DEFAULT false,
  staking_data jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid AS $$
DECLARE
  new_position_id uuid;
  transaction_id uuid;
  start_timestamp timestamptz := now();
  end_timestamp timestamptz := start_timestamp + (staking_duration_days || ' days')::interval;
  estimated_reward numeric;
  pool_id text := NULL;
  staking_type text := 'Custom';
BEGIN
  -- Calculate estimated reward
  estimated_reward := staking_amount * (power(1 + staking_apy / 100, staking_duration_days::numeric / 365) - 1);
  
  -- Extract pool_id and staking_type from data if available
  IF staking_data ? 'pool_id' THEN
    pool_id := staking_data->>'pool_id';
  END IF;
  
  IF staking_data ? 'type' THEN
    staking_type := staking_data->>'type';
  END IF;
  
  -- Insert new staking position
  INSERT INTO staking_positions (
    wallet_id,
    asset,
    amount,
    apy,
    duration_days,
    start_date,
    end_date,
    estimated_reward,
    status,
    is_special_offer,
    data
  ) VALUES (
    wallet_uuid,
    staking_asset,
    staking_amount,
    staking_apy,
    staking_duration_days,
    start_timestamp,
    end_timestamp,
    estimated_reward,
    'active',
    is_special,
    staking_data
  ) RETURNING id INTO new_position_id;
  
  -- Create transaction record
  transaction_id := create_staking_transaction(
    wallet_uuid,
    staking_amount,
    staking_asset,
    CASE 
      WHEN is_special THEN 
        COALESCE(staking_data->>'offer_id', 'Special Offer')
      ELSE 'Staking Personnalisé'
    END,
    staking_apy,
    pool_id
  );
  
  -- Update wallet balance
  PERFORM update_wallet_balance(wallet_uuid, staking_asset, -staking_amount);
  
  -- Create notification
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    data
  ) VALUES (
    (SELECT user_id FROM wallets WHERE id = wallet_uuid),
    'staking',
    'Staking activé',
    format('Votre position de staking de %s %s est maintenant active pour %s jours', 
           staking_amount, staking_asset, staking_duration_days),
    jsonb_build_object(
      'staking_id', new_position_id,
      'amount', staking_amount,
      'asset', staking_asset,
      'apy', staking_apy,
      'duration_days', staking_duration_days,
      'transaction_id', transaction_id
    )
  );
  
  RETURN new_position_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update pool usage calculation
CREATE OR REPLACE FUNCTION get_pool_usage(pool_id text)
RETURNS numeric AS $$
DECLARE
  total_staked numeric;
BEGIN
  SELECT COALESCE(SUM(amount), 0)
  INTO total_staked
  FROM staking_positions
  WHERE 
    status = 'active' 
    AND is_special_offer = true
    AND data->>'pool_id' = pool_id;
    
  RETURN total_staked;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update pool remaining amounts
CREATE OR REPLACE FUNCTION update_pool_remaining(
  pool_id text,
  max_amount numeric
)
RETURNS numeric AS $$
DECLARE
  used_amount numeric;
  remaining numeric;
BEGIN
  -- Get total staked in pool
  used_amount := get_pool_usage(pool_id);
  
  -- Calculate remaining
  remaining := max_amount - used_amount;
  
  -- Ensure remaining is not negative
  IF remaining < 0 THEN
    remaining := 0;
  END IF;
  
  RETURN remaining;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;