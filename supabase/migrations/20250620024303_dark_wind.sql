/*
  # Database Cleanup Migration

  1. Actions
    - Remove test data from all tables
    - Reset sequences if needed
    - Preserve schema and functionality
    - Keep only essential price data

  2. Tables Affected
    - users (except authenticated users)
    - wallets (except active wallets)
    - transactions
    - staking_positions
    - daily_rewards
    - notifications
    - price_history (keep only latest entries)
*/

-- Clean transactions table (preserving user transactions)
DELETE FROM transactions
WHERE wallet_id NOT IN (
  SELECT w.id FROM wallets w
  JOIN auth.users au ON w.user_id = au.id
  WHERE au.email IS NOT NULL
);

-- Clean staking_positions table
DELETE FROM staking_positions
WHERE wallet_id NOT IN (
  SELECT w.id FROM wallets w
  JOIN auth.users au ON w.user_id = au.id
  WHERE au.email IS NOT NULL
);

-- Clean daily_rewards table
DELETE FROM daily_rewards
WHERE user_id NOT IN (
  SELECT id FROM auth.users
  WHERE email IS NOT NULL
);

-- Clean notifications table
DELETE FROM notifications
WHERE user_id NOT IN (
  SELECT id FROM auth.users
  WHERE email IS NOT NULL
);

-- Clean price_history table (keep only latest 10 entries per asset)
WITH ranked_prices AS (
  SELECT 
    id,
    asset,
    ROW_NUMBER() OVER (PARTITION BY asset ORDER BY timestamp DESC) as rn
  FROM price_history
)
DELETE FROM price_history
WHERE id IN (
  SELECT id FROM ranked_prices
  WHERE rn > 10
);

-- Keep only essential price data (latest entry for each asset)
INSERT INTO price_history (asset, price_usd, change_24h, volume_24h, market_cap)
SELECT 
  asset, 
  price_usd, 
  0 as change_24h, 
  0 as volume_24h, 
  0 as market_cap
FROM (
  SELECT DISTINCT ON (asset) 
    asset, 
    price_usd
  FROM price_history
  ORDER BY asset, timestamp DESC
) as latest_prices
ON CONFLICT DO NOTHING;

-- Clean wallets table (preserving active user wallets)
DELETE FROM wallets
WHERE user_id NOT IN (
  SELECT id FROM auth.users
  WHERE email IS NOT NULL
);

-- Clean users table (preserving authenticated users)
DELETE FROM users
WHERE id NOT IN (
  SELECT id FROM auth.users
  WHERE email IS NOT NULL
);

-- Clean stripe_orders table
DELETE FROM stripe_orders
WHERE customer_id NOT IN (
  SELECT customer_id FROM stripe_customers
  WHERE user_id IN (
    SELECT id FROM auth.users
    WHERE email IS NOT NULL
  )
);

-- Clean stripe_subscriptions table
DELETE FROM stripe_subscriptions
WHERE customer_id NOT IN (
  SELECT customer_id FROM stripe_customers
  WHERE user_id IN (
    SELECT id FROM auth.users
    WHERE email IS NOT NULL
  )
);

-- Clean stripe_customers table
DELETE FROM stripe_customers
WHERE user_id NOT IN (
  SELECT id FROM auth.users
  WHERE email IS NOT NULL
);

-- Vacuum the database to reclaim space (only works if you have privileges)
-- VACUUM FULL;