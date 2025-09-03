/*
  # Insertion de données d'exemple

  1. Données d'exemple
    - Utilisateurs de test
    - Portefeuilles associés
    - Transactions d'exemple
    - Positions de staking
    - Historique des prix

  2. Note
    - Ces données sont pour le développement et les tests
    - À supprimer en production
*/

-- Insérer des utilisateurs de test (avec des UUIDs fixes pour la cohérence)
INSERT INTO users (id, email, password_hash, display_name, is_verified) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'alice@example.com', '$2b$10$example_hash_1', 'Alice Martin', true),
('550e8400-e29b-41d4-a716-446655440002', 'bob@example.com', '$2b$10$example_hash_2', 'Bob Johnson', true),
('550e8400-e29b-41d4-a716-446655440003', 'charlie@example.com', '$2b$10$example_hash_3', 'Charlie Brown', false);

-- Insérer des portefeuilles de test
INSERT INTO wallets (id, user_id, name, address, internal_id, encrypted_mnemonic, encrypted_private_key, balance_fre, balance_ton, balance_usdt, balance_btc) VALUES
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Portefeuille Principal', 'EQDxyz123abc456def789ghi012jkl345mno678pqr901stu234vwx567yza890', 'A7K9M2', 'encrypted_mnemonic_1', 'encrypted_private_key_1', 2450.75, 12.34, 500.00, 0.00156),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', 'Mon Wallet', 'EQAbc456def123ghi789jkl012mno345pqr678stu901vwx234yza567bcd890', 'B3X8N5', 'encrypted_mnemonic_2', 'encrypted_private_key_2', 890.25, 5.67, 200.00, 0.00089),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', 'Wallet Charlie', 'EQGhi789jkl012mno345pqr678stu901vwx234yza567bcd890def123ghi456', 'C5Y2P8', 'encrypted_mnemonic_3', 'encrypted_private_key_3', 3200.50, 25.89, 1000.00, 0.00234);

-- Insérer des transactions d'exemple
INSERT INTO transactions (wallet_id, type, asset, amount, fee, from_address, to_address, hash, status, confirmations) VALUES
('660e8400-e29b-41d4-a716-446655440001', 'received', 'FRE', 100.50, 0, 'EQExternal123', 'EQDxyz123abc456def789ghi012jkl345mno678pqr901stu234vwx567yza890', 'hash123abc', 'confirmed', 15),
('660e8400-e29b-41d4-a716-446655440001', 'sent', 'TON', 2.5, 0.036, 'EQDxyz123abc456def789ghi012jkl345mno678pqr901stu234vwx567yza890', 'EQExternal456', 'hash456def', 'confirmed', 8),
('660e8400-e29b-41d4-a716-446655440002', 'internal_received', 'FRE', 50.0, 0, NULL, NULL, NULL, 'confirmed', 0);

-- Insérer des positions de staking d'exemple
INSERT INTO staking_positions (wallet_id, asset, amount, apy, duration_days, start_date, end_date, estimated_reward, status) VALUES
('660e8400-e29b-41d4-a716-446655440001', 'FRE', 1000.0, 5.0, 365, now(), now() + interval '365 days', 50.0, 'active'),
('660e8400-e29b-41d4-a716-446655440002', 'FRE', 500.0, 2.5, 180, now() - interval '30 days', now() + interval '150 days', 12.5, 'active');

-- Insérer des parrainages d'exemple
INSERT INTO referrals (referrer_id, referred_id, referral_code, status) VALUES
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'ALICE123', 'completed'),
('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'BOB456', 'pending');

-- Insérer des récompenses quotidiennes d'exemple
INSERT INTO daily_rewards (user_id, reward_date, reward_amount, streak_count) VALUES
('550e8400-e29b-41d4-a716-446655440001', CURRENT_DATE, 1.0, 5),
('550e8400-e29b-41d4-a716-446655440001', CURRENT_DATE - 1, 1.0, 4),
('550e8400-e29b-41d4-a716-446655440002', CURRENT_DATE, 1.0, 1);

-- Insérer des notifications d'exemple
INSERT INTO notifications (user_id, type, title, message, data) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'transaction', 'Fonds reçus', 'Vous avez reçu 100.50 FRE', '{"amount": 100.50, "asset": "FRE"}'),
('550e8400-e29b-41d4-a716-446655440001', 'staking', 'Staking activé', 'Votre position de staking de 1000 FRE est maintenant active', '{"amount": 1000, "apy": 5.0}'),
('550e8400-e29b-41d4-a716-446655440002', 'referral', 'Parrainage réussi', 'Votre parrainage a été validé ! Vous avez gagné 10 FRE', '{"reward": 10}');