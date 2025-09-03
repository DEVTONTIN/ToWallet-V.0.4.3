/*
  # Création du système de récompenses quotidiennes

  1. Nouvelle table
    - `daily_rewards`
      - `id` (uuid, clé primaire)
      - `user_id` (uuid, référence vers users)
      - `reward_date` (date)
      - `reward_amount` (numeric)
      - `reward_asset` (text, défaut 'FRE')
      - `streak_count` (integer, nombre de jours consécutifs)
      - `bonus_multiplier` (numeric, défaut 1.0)
      - `claimed_at` (timestamp)
      - `created_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `daily_rewards`
    - Politique pour que les utilisateurs puissent voir leurs récompenses
*/

CREATE TABLE IF NOT EXISTS daily_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  reward_date date NOT NULL DEFAULT CURRENT_DATE,
  reward_amount numeric NOT NULL DEFAULT 1.0,
  reward_asset text DEFAULT 'FRE',
  streak_count integer DEFAULT 1,
  bonus_multiplier numeric DEFAULT 1.0,
  claimed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, reward_date)
);

-- Index pour améliorer les performances
CREATE INDEX idx_daily_rewards_user_id ON daily_rewards(user_id);
CREATE INDEX idx_daily_rewards_date ON daily_rewards(reward_date);
CREATE INDEX idx_daily_rewards_streak ON daily_rewards(streak_count);

-- Activer RLS
ALTER TABLE daily_rewards ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent voir leurs récompenses
CREATE POLICY "Users can view own daily rewards"
  ON daily_rewards
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Politique pour créer des récompenses
CREATE POLICY "Users can claim daily rewards"
  ON daily_rewards
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());