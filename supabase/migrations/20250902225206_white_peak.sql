/*
  # Fix lottery jackpot calculation

  1. Functions
    - Update `get_lottery_jackpot()` to calculate from accumulated fees
    - Remove hardcoded 100 TON minimum
    - Calculate real jackpot from transaction fees

  2. Logic
    - Sum all fees from internal_sent transactions where fee_refunded = false
    - Multiply by 0.01 (portion going to lottery pool)
    - Return actual accumulated amount, starting from 0
*/

-- Drop existing function
DROP FUNCTION IF EXISTS get_lottery_jackpot();

-- Create updated function to calculate jackpot from accumulated fees
CREATE OR REPLACE FUNCTION get_lottery_jackpot()
RETURNS NUMERIC AS $$
DECLARE
  total_fees NUMERIC := 0;
  jackpot_amount NUMERIC := 0;
BEGIN
  -- Calculate total fees collected from internal transfers
  SELECT COALESCE(SUM(fee), 0) INTO total_fees
  FROM transactions 
  WHERE type = 'internal_sent' 
    AND fee_refunded = false 
    AND fee > 0;
  
  -- Calculate jackpot (0.01 TON per transaction = 66.7% of 0.015 TON fee)
  -- Each internal transfer has 0.015 TON fee, 0.01 goes to jackpot
  jackpot_amount := total_fees * (0.01 / 0.015);
  
  -- Return the actual accumulated amount (can be 0)
  RETURN COALESCE(jackpot_amount, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the lottery draw processing function to reset jackpot
CREATE OR REPLACE FUNCTION process_lottery_draw(draw_date_param DATE)
RETURNS JSON AS $$
DECLARE
  current_jackpot NUMERIC;
  winning_numbers INTEGER[];
  winner_ticket RECORD;
  result JSON;
BEGIN
  -- Get current jackpot
  SELECT get_lottery_jackpot() INTO current_jackpot;
  
  -- Generate 5 random winning numbers between 1 and 25
  winning_numbers := ARRAY(
    SELECT DISTINCT floor(random() * 25 + 1)::INTEGER 
    FROM generate_series(1, 5)
  );
  
  -- Ensure we have exactly 5 numbers (in case of duplicates)
  WHILE array_length(winning_numbers, 1) < 5 LOOP
    winning_numbers := winning_numbers || floor(random() * 25 + 1)::INTEGER;
    winning_numbers := ARRAY(SELECT DISTINCT unnest(winning_numbers));
  END LOOP;
  
  -- Sort the winning numbers
  winning_numbers := ARRAY(SELECT unnest(winning_numbers) ORDER BY 1);
  
  -- Find winning ticket (exact match of all 5 numbers)
  SELECT * INTO winner_ticket
  FROM lottery_tickets 
  WHERE draw_date = draw_date_param 
    AND numbers = winning_numbers
  LIMIT 1;
  
  -- Update or create the draw
  INSERT INTO lottery_draws (
    draw_date,
    winning_numbers,
    jackpot_amount,
    winner_id,
    total_tickets,
    status
  ) VALUES (
    draw_date_param,
    winning_numbers,
    current_jackpot,
    winner_ticket.user_id,
    (SELECT COUNT(*) FROM lottery_tickets WHERE draw_date = draw_date_param),
    'completed'
  )
  ON CONFLICT (draw_date) 
  DO UPDATE SET
    winning_numbers = EXCLUDED.winning_numbers,
    jackpot_amount = EXCLUDED.jackpot_amount,
    winner_id = EXCLUDED.winner_id,
    total_tickets = EXCLUDED.total_tickets,
    status = 'completed';
  
  -- If there's a winner, credit the jackpot and reset the pool
  IF winner_ticket.user_id IS NOT NULL AND current_jackpot > 0 THEN
    -- Credit jackpot to winner's wallet
    UPDATE wallets 
    SET balance_ton = balance_ton + current_jackpot
    WHERE user_id = winner_ticket.user_id 
      AND is_active = true;
    
    -- Mark winning ticket
    UPDATE lottery_tickets 
    SET is_winner = true 
    WHERE id = winner_ticket.id;
    
    -- Reset the fee pool by marking all fees as refunded
    UPDATE transactions 
    SET fee_refunded = true 
    WHERE type = 'internal_sent' 
      AND fee_refunded = false;
    
    -- Create notification for winner
    INSERT INTO notifications (
      user_id,
      type,
      title,
      message,
      data
    ) VALUES (
      winner_ticket.user_id,
      'system',
      'Félicitations ! Vous avez gagné le jackpot !',
      'Vous avez gagné ' || current_jackpot || ' TON au loto ToWallet ! Les fonds ont été crédités à votre portefeuille.',
      jsonb_build_object(
        'jackpot_amount', current_jackpot,
        'winning_numbers', winning_numbers,
        'draw_date', draw_date_param
      )
    );
  END IF;
  
  -- Return result
  result := json_build_object(
    'success', true,
    'draw_date', draw_date_param,
    'winning_numbers', winning_numbers,
    'jackpot_amount', current_jackpot,
    'winner_id', winner_ticket.user_id,
    'total_tickets', (SELECT COUNT(*) FROM lottery_tickets WHERE draw_date = draw_date_param)
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;