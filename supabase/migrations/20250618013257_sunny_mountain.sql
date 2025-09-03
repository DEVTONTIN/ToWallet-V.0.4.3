/*
  # Création du système de notifications

  1. Nouvelle table
    - `notifications`
      - `id` (uuid, clé primaire)
      - `user_id` (uuid, référence vers users)
      - `type` (text, type de notification)
      - `title` (text)
      - `message` (text)
      - `data` (jsonb, données additionnelles)
      - `is_read` (boolean, défaut false)
      - `created_at` (timestamp)

  2. Sécurité
    - Activer RLS sur la table `notifications`
    - Politique pour que les utilisateurs puissent gérer leurs notifications
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('transaction', 'staking', 'referral', 'system', 'security')),
  title text NOT NULL,
  message text NOT NULL,
  data jsonb DEFAULT '{}',
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Activer RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent gérer leurs notifications
CREATE POLICY "Users can manage own notifications"
  ON notifications
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid());