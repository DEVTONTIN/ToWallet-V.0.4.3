-- First drop all existing policies to avoid conflicts
DO $$ 
DECLARE
  policy_exists boolean;
BEGIN
  -- Drop policies on users table if they exist
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Enable insert for anon users during registration') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable insert for anon users during registration" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Enable insert for authenticated users') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable insert for authenticated users" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Enable insert for service role') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable insert for service role" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Users can read own profile') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can read own profile" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Users can update own profile') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can update own profile" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Users can read own data') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can read own data" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Users can update own data') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can update own data" ON users';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'Allow user registration') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Allow user registration" ON users';
  END IF;
  
  -- Drop policies on wallets table if they exist
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Enable wallet insert for anon during registration') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable wallet insert for anon during registration" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Enable wallet insert for authenticated users') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable wallet insert for authenticated users" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Enable wallet insert for service role') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Enable wallet insert for service role" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Users can read own wallets') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can read own wallets" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Users can update own wallets') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can update own wallets" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Users can delete own wallets') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can delete own wallets" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Users can manage own wallets') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Users can manage own wallets" ON wallets';
  END IF;
  
  SELECT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'Allow wallet creation during registration') INTO policy_exists;
  IF policy_exists THEN
    EXECUTE 'DROP POLICY "Allow wallet creation during registration" ON wallets';
  END IF;
END $$;

-- Create clear policies for users table
-- Allow anonymous users to register
CREATE POLICY "Enable insert for anon users during registration"
  ON users
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Allow authenticated users to insert (for admin functions)
CREATE POLICY "Enable insert for authenticated users"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow service role to insert
CREATE POLICY "Enable insert for service role"
  ON users
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow users to read their own data
CREATE POLICY "Users can read own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Allow users to update their own data
CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Create clear policies for wallets table
-- Allow anonymous users to create wallets during registration
CREATE POLICY "Enable wallet insert for anon during registration"
  ON wallets
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Allow authenticated users to insert wallets
CREATE POLICY "Enable wallet insert for authenticated users"
  ON wallets
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Allow service role to insert wallets
CREATE POLICY "Enable wallet insert for service role"
  ON wallets
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow users to read their own wallets
CREATE POLICY "Users can read own wallets"
  ON wallets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Allow users to update their own wallets
CREATE POLICY "Users can update own wallets"
  ON wallets
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Allow users to delete their own wallets
CREATE POLICY "Users can delete own wallets"
  ON wallets
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Update the register_user_with_wallet function to ensure it works properly
CREATE OR REPLACE FUNCTION register_user_with_wallet(
  user_email text,
  user_password_hash text,
  user_display_name text,
  wallet_name text,
  wallet_address text,
  wallet_internal_id text,
  encrypted_mnemonic_data text,
  encrypted_private_key_data text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- Allows function to bypass RLS
AS $$
DECLARE
  new_user_id uuid;
  new_wallet_id uuid;
  result jsonb;
BEGIN
  -- Vérifier si l'email existe déjà
  IF EXISTS (SELECT 1 FROM users WHERE email = user_email) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Un compte avec cet email existe déjà'
    );
  END IF;
  
  -- Vérifier si l'internal_id existe déjà
  IF EXISTS (SELECT 1 FROM wallets WHERE internal_id = wallet_internal_id) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'ID interne déjà utilisé'
    );
  END IF;
  
  -- Vérifier si l'adresse existe déjà
  IF EXISTS (SELECT 1 FROM wallets WHERE address = wallet_address) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Adresse de portefeuille déjà utilisée'
    );
  END IF;
  
  -- Créer l'utilisateur directement (contourne RLS avec SECURITY DEFINER)
  INSERT INTO users (
    id,
    email,
    password_hash,
    display_name,
    is_verified
  ) VALUES (
    auth.uid(),
    user_email,
    user_password_hash,
    COALESCE(user_display_name, split_part(user_email, '@', 1)),
    false
  ) RETURNING id INTO new_user_id;
  
  -- Créer le portefeuille directement (contourne RLS avec SECURITY DEFINER)
  INSERT INTO wallets (
    user_id,
    name,
    address,
    internal_id,
    encrypted_mnemonic,
    encrypted_private_key,
    balance_fre,
    balance_ton,
    balance_usdt,
    balance_btc,
    is_active
  ) VALUES (
    new_user_id,
    wallet_name,
    wallet_address,
    wallet_internal_id,
    encrypted_mnemonic_data,
    encrypted_private_key_data,
    0, -- FRE balance starts at 0
    0, -- TON balance starts at 0
    0, -- USDT balance starts at 0
    0, -- BTC balance starts at 0
    true
  ) RETURNING id INTO new_wallet_id;
  
  -- Créer une notification de bienvenue
  INSERT INTO notifications (user_id, type, title, message, data) VALUES (
    new_user_id,
    'system',
    'Bienvenue sur ToWalletToWallet !',
    'Votre portefeuille a été créé avec succès. Commencez par recevoir vos premiers tokens.',
    jsonb_build_object('wallet_id', new_wallet_id)
  );
  
  -- Retourner le succès avec les IDs
  RETURN jsonb_build_object(
    'success', true,
    'user_id', new_user_id,
    'wallet_id', new_wallet_id,
    'message', 'Compte créé avec succès'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    -- En cas d'erreur, retourner l'erreur
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Erreur lors de la création du compte: ' || SQLERRM
    );
END;
$$;

-- Create a function to ensure a user exists in the users table after Supabase Auth registration
DO $$ 
DECLARE
  function_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'handle_new_user' 
    AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  ) INTO function_exists;
  
  IF NOT function_exists THEN
    EXECUTE $FUNC$
    CREATE FUNCTION public.handle_new_user()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $BODY$
    BEGIN
      -- Check if user already exists in users table
      IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
        -- Insert new user
        INSERT INTO public.users (
          id,
          email,
          password_hash,
          display_name,
          is_verified,
          created_at,
          updated_at
        ) VALUES (
          NEW.id,
          NEW.email,
          '',
          COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
          false,
          NEW.created_at,
          NEW.created_at
        );
      END IF;
      RETURN NEW;
    END;
    $BODY$;
    $FUNC$;
  ELSE
    -- Update the function if it already exists
    EXECUTE $FUNC$
    CREATE OR REPLACE FUNCTION public.handle_new_user()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $BODY$
    BEGIN
      -- Check if user already exists in users table
      IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
        -- Insert new user
        INSERT INTO public.users (
          id,
          email,
          password_hash,
          display_name,
          is_verified,
          created_at,
          updated_at
        ) VALUES (
          NEW.id,
          NEW.email,
          '',
          COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
          false,
          NEW.created_at,
          NEW.created_at
        );
      END IF;
      RETURN NEW;
    END;
    $BODY$;
    $FUNC$;
  END IF;
END $$;

-- Create trigger to automatically create user in users table after auth.users insert
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();