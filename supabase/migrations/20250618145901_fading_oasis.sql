/*
  # Suppression complète du système d'ID interne

  1. Modifications des tables
    - Supprimer la colonne internal_id de la table wallets
    - Supprimer les index et contraintes liés aux internal_id
    - Supprimer les colonnes from_internal_id et to_internal_id des transactions

  2. Nettoyage des fonctions
    - Supprimer les fonctions liées aux transferts internes
    - Supprimer les fonctions de génération d'ID interne
*/

-- Supprimer les colonnes internal_id des transactions
ALTER TABLE transactions 
  DROP COLUMN IF EXISTS from_internal_id,
  DROP COLUMN IF EXISTS to_internal_id;

-- Supprimer les index liés aux internal_id
DROP INDEX IF EXISTS idx_wallets_internal_id;

-- Supprimer la contrainte unique sur internal_id
ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_internal_id_key;

-- Supprimer la colonne internal_id de la table wallets
ALTER TABLE wallets DROP COLUMN IF EXISTS internal_id;

-- Supprimer les fonctions liées aux transferts internes
DROP FUNCTION IF EXISTS perform_internal_transfer(uuid, text, numeric, text, text);
DROP FUNCTION IF EXISTS generate_internal_id();

-- Mettre à jour les types de transactions autorisés (supprimer les types internes)
ALTER TABLE transactions 
  DROP CONSTRAINT IF EXISTS transactions_type_check;

ALTER TABLE transactions 
  ADD CONSTRAINT transactions_type_check 
  CHECK (type IN ('sent', 'received'));

-- Supprimer les données de test avec des transferts internes
DELETE FROM transactions WHERE type IN ('internal_sent', 'internal_received');

-- Supprimer la table referrals qui dépendait du système d'ID interne
DROP TABLE IF EXISTS referrals CASCADE;