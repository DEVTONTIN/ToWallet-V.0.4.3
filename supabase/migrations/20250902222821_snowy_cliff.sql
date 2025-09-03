/*
  # Add fee refund tracking to transactions

  1. New Column
    - `fee_refunded` (boolean, default false)
      - Tracks if the fee has already been refunded for this transaction
      - Prevents double refunds

  2. Security
    - No RLS changes needed as this is an internal tracking field

  3. Changes
    - Add column to existing transactions table
    - Set default value to false for existing records
*/

-- Add fee refund tracking column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'fee_refunded'
  ) THEN
    ALTER TABLE transactions ADD COLUMN fee_refunded boolean DEFAULT false;
  END IF;
END $$;

-- Update existing records to have fee_refunded = false
UPDATE transactions 
SET fee_refunded = false 
WHERE fee_refunded IS NULL;

-- Add index for performance on fee refund queries
CREATE INDEX IF NOT EXISTS idx_transactions_fee_refunded 
ON transactions (fee_refunded, created_at) 
WHERE fee_refunded = false;