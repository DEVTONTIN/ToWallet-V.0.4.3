/*
  # Fix staking_positions table and add data column

  1. Changes
    - Add data column to staking_positions table
    - Create function to load staking positions
    - Fix error in earn screen
*/

-- Add data column to staking_positions table if it doesn't exist
ALTER TABLE staking_positions ADD COLUMN IF NOT EXISTS data jsonb DEFAULT '{}'::jsonb;

-- Create function to load staking positions for a user
CREATE OR REPLACE FUNCTION get_user_staking_positions(user_uuid uuid)
RETURNS TABLE(
  id uuid,
  wallet_id uuid,
  asset text,
  amount numeric,
  apy numeric,
  duration_days integer,
  start_date timestamptz,
  end_date timestamptz,
  estimated_reward numeric,
  actual_reward numeric,
  status text,
  is_special_offer boolean,
  created_at timestamptz,
  updated_at timestamptz,
  data jsonb
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.wallet_id,
    sp.asset,
    sp.amount,
    sp.apy,
    sp.duration_days,
    sp.start_date,
    sp.end_date,
    sp.estimated_reward,
    sp.actual_reward,
    sp.status,
    sp.is_special_offer,
    sp.created_at,
    sp.updated_at,
    sp.data
  FROM staking_positions sp
  JOIN wallets w ON sp.wallet_id = w.id
  WHERE w.user_id = user_uuid
  ORDER BY sp.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to create a new staking position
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
  start_timestamp timestamptz := now();
  end_timestamp timestamptz := start_timestamp + (staking_duration_days || ' days')::interval;
  estimated_reward numeric;
BEGIN
  -- Calculate estimated reward
  estimated_reward := staking_amount * (power(1 + staking_apy / 100, staking_duration_days::numeric / 365) - 1);
  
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
      'duration_days', staking_duration_days
    )
  );
  
  RETURN new_position_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;