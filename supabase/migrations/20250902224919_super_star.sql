/*
  # Create lottery system tables and functions

  1. New Tables
    - `lottery_draws`
      - `id` (uuid, primary key)
      - `draw_date` (date, unique)
      - `winning_numbers` (integer array)
      - `jackpot_amount` (numeric)
      - `winner_id` (uuid, references users)
      - `total_tickets` (integer)
      - `status` (text)
      - `created_at` (timestamp)
    
    - `lottery_tickets`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references users)
      - `numbers` (integer array)
      - `transaction_id` (uuid, references transactions)
      - `draw_date` (date)
      - `is_winner` (boolean)
      - `created_at` (timestamp)

  2. Functions
    - `get_lottery_jackpot()` - Calculate current jackpot from fees

  3. Security
    - Enable RLS on all tables
    - Add policies for user access control
*/

-- Add fee_refunded column to transactions table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'fee_refunded'
  ) THEN
    ALTER TABLE public.transactions ADD COLUMN fee_refunded boolean DEFAULT false;
  END IF;
END $$;

-- Create lottery_draws table
CREATE TABLE IF NOT EXISTS public.lottery_draws (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draw_date date NOT NULL UNIQUE,
  winning_numbers integer[] DEFAULT '{}' NOT NULL,
  jackpot_amount numeric DEFAULT 0 NOT NULL,
  winner_id uuid REFERENCES public.users(id),
  total_tickets integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS for lottery_draws
ALTER TABLE public.lottery_draws ENABLE ROW LEVEL SECURITY;

-- Create policies for lottery_draws
CREATE POLICY "Anyone can read lottery draws"
  ON public.lottery_draws
  FOR SELECT
  USING (true);

-- Create lottery_tickets table
CREATE TABLE IF NOT EXISTS public.lottery_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) NOT NULL,
  numbers integer[] NOT NULL,
  transaction_id uuid REFERENCES public.transactions(id) NOT NULL UNIQUE,
  draw_date date NOT NULL,
  is_winner boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT valid_numbers CHECK (array_length(numbers, 1) = 5),
  CONSTRAINT numbers_in_range CHECK (
    numbers <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]
  )
);

-- Enable RLS for lottery_tickets
ALTER TABLE public.lottery_tickets ENABLE ROW LEVEL SECURITY;

-- Create policies for lottery_tickets
CREATE POLICY "Users can read own tickets"
  ON public.lottery_tickets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own tickets"
  ON public.lottery_tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_lottery_draws_date ON public.lottery_draws(draw_date);
CREATE INDEX IF NOT EXISTS idx_lottery_draws_status ON public.lottery_draws(status);
CREATE INDEX IF NOT EXISTS idx_lottery_tickets_user_id ON public.lottery_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_lottery_tickets_draw_date ON public.lottery_tickets(draw_date);
CREATE INDEX IF NOT EXISTS idx_transactions_fee_refunded ON public.transactions(fee_refunded) WHERE fee_refunded = false;

-- Create function to get lottery jackpot
CREATE OR REPLACE FUNCTION public.get_lottery_jackpot()
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  jackpot_amount numeric;
BEGIN
  -- Calculate jackpot from 0.010 TON per internal_sent transaction
  SELECT COALESCE(SUM(0.010), 100)
  INTO jackpot_amount
  FROM public.transactions
  WHERE type = 'internal_sent'
    AND asset = 'TON'
    AND fee_refunded = false;

  -- Ensure minimum jackpot of 100 TON
  IF jackpot_amount < 100 THEN
    jackpot_amount := 100;
  END IF;

  RETURN jackpot_amount;
END;
$$;