import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Configuration Supabase
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || Constants.expoConfig?.extra?.supabaseUrl;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || Constants.expoConfig?.extra?.supabaseAnonKey;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Variables d\'environnement Supabase manquantes. Veuillez configurer EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

// Créer le client Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Désactiver l'auto-refresh pour une gestion manuelle
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Types pour la base de données
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          password_hash: string;
          display_name: string | null;
          avatar_url: string | null;
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          password_hash: string;
          display_name?: string | null;
          avatar_url?: string | null;
          is_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          password_hash?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          is_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          address: string;
          internal_id: string;
          encrypted_mnemonic: string;
          encrypted_private_key: string;
          balance_fre: number;
          balance_ton: number;
          balance_usdt: number;
          balance_btc: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name?: string;
          address: string;
          internal_id: string;
          encrypted_mnemonic: string;
          encrypted_private_key: string;
          balance_fre?: number;
          balance_ton?: number;
          balance_usdt?: number;
          balance_btc?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          address?: string;
          internal_id?: string;
          encrypted_mnemonic?: string;
          encrypted_private_key?: string;
          balance_fre?: number;
          balance_ton?: number;
          balance_usdt?: number;
          balance_btc?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          wallet_id: string;
          type: string;
          asset: string;
          amount: number;
          fee: number | null;
          from_address: string | null;
          to_address: string | null;
          from_internal_id: string | null;
          to_internal_id: string | null;
          hash: string | null;
          comment: string | null;
          status: string;
          confirmations: number | null;
          block_height: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          wallet_id: string;
          type: string;
          asset: string;
          amount: number;
          fee?: number | null;
          from_address?: string | null;
          to_address?: string | null;
          from_internal_id?: string | null;
          to_internal_id?: string | null;
          hash?: string | null;
          comment?: string | null;
          status?: string;
          confirmations?: number | null;
          block_height?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          wallet_id?: string;
          type?: string;
          asset?: string;
          amount?: number;
          fee?: number | null;
          from_address?: string | null;
          to_address?: string | null;
          from_internal_id?: string | null;
          to_internal_id?: string | null;
          hash?: string | null;
          comment?: string | null;
          status?: string;
          confirmations?: number | null;
          block_height?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}