/*
  # Suppression des données d'exemple et mise à jour pour nouveaux utilisateurs

  1. Suppression des données
    - Supprime tous les utilisateurs de test
    - Supprime toutes les transactions d'exemple
    - Supprime les positions de staking d'exemple
    - Supprime les notifications d'exemple
    
  2. Mise à jour des valeurs par défaut
    - Tous les soldes commencent à 0
    - Pas d'historique de transaction initial
    - Pas de données de prix historiques d'exemple
*/

-- Supprimer toutes les données d'exemple
DELETE FROM notifications;
DELETE FROM daily_rewards;
DELETE FROM referrals;
DELETE FROM staking_positions;
DELETE FROM transactions;
DELETE FROM price_history;
DELETE FROM wallets;
DELETE FROM users;

-- Réinitialiser les séquences si nécessaire
-- (Les UUIDs n'ont pas de séquences, donc pas besoin)

-- Insérer seulement les prix actuels des cryptomonnaies (sans historique)
INSERT INTO price_history (asset, price_usd, change_24h, volume_24h, market_cap) VALUES
('FRE', 0.000275, 0.00, 0, 0),
('TON', 3.00, 0.00, 0, 0),
('USDT', 1.00, 0.00, 0, 0),
('BTC', 105000.00, 0.00, 0, 0);