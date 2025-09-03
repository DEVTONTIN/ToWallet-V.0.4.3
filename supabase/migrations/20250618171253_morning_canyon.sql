/*
  # Correction du système d'ID interne

  1. Vérification et génération d'ID internes manquants
    - S'assurer que tous les wallets ont un internal_id
    - Générer des ID uniques pour les wallets existants
    
  2. Amélioration de la fonction de recherche
    - Optimiser la recherche par ID interne
    - Améliorer les performances des requêtes
*/

-- Fonction améliorée pour générer un internal_id unique
CREATE OR REPLACE FUNCTION generate_internal_id()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i integer;
  is_unique boolean := false;
  attempts integer := 0;
  max_attempts integer := 100;
BEGIN
  WHILE NOT is_unique AND attempts < max_attempts LOOP
    result := '';
    
    -- Premier caractère toujours une lettre (A-Z)
    result := result || substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ', floor(random() * 26)::integer + 1, 1);
    
    -- 5 caractères suivants peuvent être lettres ou chiffres
    FOR i IN 1..5 LOOP
      result := result || substr(chars, floor(random() * length(chars))::integer + 1, 1);
    END LOOP;
    
    -- Vérifier l'unicité
    SELECT NOT EXISTS(SELECT 1 FROM wallets WHERE internal_id = result) INTO is_unique;
    attempts := attempts + 1;
  END LOOP;
  
  IF NOT is_unique THEN
    RAISE EXCEPTION 'Impossible de générer un ID interne unique après % tentatives', max_attempts;
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Générer des internal_id pour TOUS les wallets qui n'en ont pas
DO $$
DECLARE
  wallet_record RECORD;
  new_internal_id text;
BEGIN
  -- Parcourir tous les wallets sans internal_id
  FOR wallet_record IN 
    SELECT id FROM wallets WHERE internal_id IS NULL OR internal_id = ''
  LOOP
    -- Générer un nouvel ID interne unique
    new_internal_id := generate_internal_id();
    
    -- Mettre à jour le wallet
    UPDATE wallets 
    SET internal_id = new_internal_id 
    WHERE id = wallet_record.id;
    
    RAISE NOTICE 'Wallet % mis à jour avec internal_id: %', wallet_record.id, new_internal_id;
  END LOOP;
END $$;

-- S'assurer que la contrainte unique existe
ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_internal_id_key;
ALTER TABLE wallets ADD CONSTRAINT wallets_internal_id_key UNIQUE (internal_id);

-- Fonction pour rechercher des utilisateurs par ID interne ou email
CREATE OR REPLACE FUNCTION search_users_by_query(search_query text)
RETURNS TABLE(
  user_id uuid,
  email text,
  display_name text,
  internal_id text,
  wallet_address text,
  is_verified boolean,
  balance_fre numeric,
  balance_ton numeric,
  balance_usdt numeric,
  balance_btc numeric
) AS $$
BEGIN
  -- Normaliser la requête
  search_query := UPPER(TRIM(search_query));
  
  -- Si c'est un ID interne (6 caractères alphanumériques commençant par une lettre)
  IF search_query ~ '^[A-Z][A-Z0-9]{5}$' THEN
    RETURN QUERY
    SELECT 
      u.id as user_id,
      u.email,
      u.display_name,
      w.internal_id,
      w.address as wallet_address,
      u.is_verified,
      w.balance_fre,
      w.balance_ton,
      w.balance_usdt,
      w.balance_btc
    FROM users u
    INNER JOIN wallets w ON u.id = w.user_id
    WHERE w.internal_id = search_query
      AND w.is_active = true;
  ELSE
    -- Recherche par email ou nom d'affichage
    RETURN QUERY
    SELECT 
      u.id as user_id,
      u.email,
      u.display_name,
      w.internal_id,
      w.address as wallet_address,
      u.is_verified,
      w.balance_fre,
      w.balance_ton,
      w.balance_usdt,
      w.balance_btc
    FROM users u
    INNER JOIN wallets w ON u.id = w.user_id
    WHERE (
      UPPER(u.email) LIKE '%' || search_query || '%' OR
      UPPER(u.display_name) LIKE '%' || search_query || '%'
    )
    AND w.is_active = true
    LIMIT 10;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour obtenir un utilisateur par ID interne
CREATE OR REPLACE FUNCTION get_user_by_internal_id(target_internal_id text)
RETURNS TABLE(
  user_id uuid,
  email text,
  display_name text,
  internal_id text,
  wallet_address text,
  is_verified boolean,
  balance_fre numeric,
  balance_ton numeric,
  balance_usdt numeric,
  balance_btc numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id as user_id,
    u.email,
    u.display_name,
    w.internal_id,
    w.address as wallet_address,
    u.is_verified,
    w.balance_fre,
    w.balance_ton,
    w.balance_usdt,
    w.balance_btc
  FROM users u
  INNER JOIN wallets w ON u.id = w.user_id
  WHERE w.internal_id = UPPER(TRIM(target_internal_id))
    AND w.is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vérifier que tous les wallets ont maintenant un internal_id
DO $$
DECLARE
  missing_count integer;
BEGIN
  SELECT COUNT(*) INTO missing_count 
  FROM wallets 
  WHERE internal_id IS NULL OR internal_id = '';
  
  IF missing_count > 0 THEN
    RAISE EXCEPTION 'Il reste % wallets sans internal_id', missing_count;
  ELSE
    RAISE NOTICE 'Tous les wallets ont maintenant un internal_id';
  END IF;
END $$;

-- Fonction pour nettoyer l'historique des prix
CREATE OR REPLACE FUNCTION clean_old_price_history(keep_count integer DEFAULT 1000)
RETURNS void AS $$
DECLARE
  asset_name text;
BEGIN
  -- Pour chaque asset
  FOR asset_name IN SELECT DISTINCT asset FROM price_history LOOP
    -- Supprimer les entrées les plus anciennes au-delà de keep_count
    DELETE FROM price_history
    WHERE id IN (
      SELECT id FROM price_history
      WHERE asset = asset_name
      ORDER BY timestamp DESC
      OFFSET keep_count
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql;