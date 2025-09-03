/*
  # Ajouter les colonnes PIN à la table users

  1. Modifications de table
    - Ajouter `pin_hash` (text, nullable) - Hash sécurisé du code PIN
    - Ajouter `pin_salt` (text, nullable) - Sel pour le hachage du PIN
    - Ajouter `pin_created_at` (timestamp, nullable) - Date de création du PIN

  2. Sécurité
    - Les colonnes sont nullables pour permettre aux utilisateurs existants de continuer à utiliser l'app
    - Les nouveaux utilisateurs devront définir un PIN lors de leur première connexion
*/

-- Ajouter les colonnes PIN à la table users
DO $$
BEGIN
  -- Ajouter pin_hash si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'pin_hash'
  ) THEN
    ALTER TABLE users ADD COLUMN pin_hash text;
  END IF;

  -- Ajouter pin_salt si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'pin_salt'
  ) THEN
    ALTER TABLE users ADD COLUMN pin_salt text;
  END IF;

  -- Ajouter pin_created_at si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'pin_created_at'
  ) THEN
    ALTER TABLE users ADD COLUMN pin_created_at timestamptz;
  END IF;
END $$;