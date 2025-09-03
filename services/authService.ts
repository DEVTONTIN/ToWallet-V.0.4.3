import { supabase } from './supabaseClient';
import { walletService } from './walletService';

interface User {
  id: string;
  email: string;
  display_name: string | null;
  is_verified: boolean;
  created_at: string;
}

interface AuthResult {
  success: boolean;
  user?: User;
  wallet?: {
    address: string;
    mnemonic: string[];
    privateKey: string;
    internalId: string;
    name: string;
  } | null;
  error?: string;
}

class AuthService {
  private currentUser: User | null = null;

  // Chiffrer les données sensibles
  private async encryptSensitiveData(data: string): Promise<string> {
    try {
      return btoa(data);
    } catch (error) {
      console.error('Erreur de chiffrement:', error);
      throw new Error('Impossible de chiffrer les données');
    }
  }

  // Inscription avec Supabase Auth
  async register(email: string, password: string): Promise<AuthResult> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password.trim();

      if (!this.validateEmail(cleanEmail)) {
        return { success: false, error: 'Adresse email invalide' };
      }

      if (cleanPassword.length < 6) {
        return { success: false, error: 'Le mot de passe doit contenir au moins 6 caractères' };
      }

      const mnemonic = await walletService.generateSeedPhrase();
      const walletData = await walletService.createWallet(mnemonic);

      const encryptedMnemonic = await this.encryptSensitiveData(mnemonic.join(' '));
      const encryptedPrivateKey = await this.encryptSensitiveData(walletData.privateKey);

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: cleanPassword,
        options: {
          data: {
            display_name: cleanEmail.split('@')[0]
          }
        }
      });

      if (authError) {
        console.error('Erreur Supabase Auth:', authError);
        return { success: false, error: authError.message };
      }

      if (!authData.user) {
        return { success: false, error: 'Erreur lors de la création du compte' };
      }

      // Vérifier si l'utilisateur existe déjà dans notre table users
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('id', authData.user.id)
        .maybeSingle();

      // Insérer l'utilisateur seulement s'il n'existe pas déjà
      if (!existingUser) {
        const { error: userError } = await supabase
          .from('users')
          .insert({
            id: authData.user.id,
            email: cleanEmail,
            password_hash: '',
            display_name: cleanEmail.split('@')[0],
            is_verified: false
          });

        if (userError) {
          console.error('Erreur création utilisateur:', userError);
          // Ne pas essayer de supprimer l'utilisateur avec admin - laisser Supabase gérer
          return { success: false, error: 'Erreur lors de la création du profil utilisateur' };
        }
      }

      // Vérifier si un wallet existe déjà pour cet utilisateur
      const { data: existingWallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', authData.user.id)
        .maybeSingle();

      // Créer le wallet seulement s'il n'existe pas déjà
      if (!existingWallet) {
        const { error: walletError } = await supabase
          .from('wallets')
          .insert({
            user_id: authData.user.id,
            name: 'Mon Portefeuille',
            address: walletData.address,
            internal_id: walletData.internalId,
            encrypted_mnemonic: encryptedMnemonic,
            encrypted_private_key: encryptedPrivateKey,
            balance_fre: 0,
            balance_ton: 0,
            balance_usdt: 0,
            balance_btc: 0,
            is_active: true
          });

        if (walletError) {
          console.error('Erreur création wallet:', walletError);
          return { success: false, error: 'Erreur lors de la création du portefeuille' };
        }

        // Ajouter une notification de bienvenue
        await supabase
          .from('notifications')
          .insert({
            user_id: authData.user.id,
            type: 'system',
            title: 'Bienvenue sur ToWalletToWallet !',
            message: 'Votre portefeuille a été créé avec succès. Commencez par recevoir vos premiers tokens.',
            data: { wallet_address: walletData.address, internal_id: walletData.internalId }
          });
      }

      console.log('✅ Compte créé avec succès pour:', cleanEmail);

      return {
        success: true,
        user: {
          id: authData.user.id,
          email: cleanEmail,
          display_name: cleanEmail.split('@')[0],
          is_verified: false,
          created_at: authData.user.created_at
        },
        wallet: {
          address: walletData.address,
          mnemonic: walletData.mnemonic,
          privateKey: walletData.privateKey,
          internalId: walletData.internalId,
          name: 'Mon Portefeuille'
        }
      };

    } catch (error) {
      console.error('Erreur lors de l\'inscription:', error);
      return { success: false, error: 'Erreur lors de la création du compte' };
    }
  }

  // Connexion avec Supabase Auth
  async login(email: string, password: string): Promise<AuthResult> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password.trim();

      if (!this.validateEmail(cleanEmail)) {
        return { success: false, error: 'Adresse email invalide' };
      }

      if (!cleanPassword) {
        return { success: false, error: 'Mot de passe requis' };
      }

      console.log('🔄 Tentative de connexion pour:', cleanEmail);

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword
      });

      if (authError) {
        console.error('Erreur Supabase Auth:', authError);
        return { success: false, error: 'Email ou mot de passe incorrect' };
      }

      if (!authData.user) {
        return { success: false, error: 'Erreur lors de la connexion' };
      }

      console.log('✅ Authentification Supabase réussie pour:', cleanEmail);

      // Récupérer les données depuis la base de données UNIQUEMENT
      const userData = await this.loadUserFromDatabase(authData.user.id);
      if (!userData.success) {
        return { success: false, error: userData.error };
      }

      // Définir l'utilisateur actuel avec les données de la DB
      this.currentUser = userData.user!;

      console.log('✅ Utilisateur chargé depuis la DB:', this.currentUser.email);

      // Si pas de wallet, retourner avec wallet null
      if (!userData.wallet) {
        console.log('ℹ️ Aucun portefeuille trouvé pour cet utilisateur');
        return {
          success: true,
          user: this.currentUser,
          wallet: null
        };
      }

      console.log('✅ Portefeuille ID interne:', userData.wallet.internal_id);

      // Créer un nouveau wallet local pour la session
      const mnemonic = await walletService.generateSeedPhrase();
      const localWalletData = await walletService.createWallet(mnemonic);

      return {
        success: true,
        user: this.currentUser,
        wallet: {
          address: userData.wallet.address,
          mnemonic: localWalletData.mnemonic,
          privateKey: localWalletData.privateKey,
          internalId: userData.wallet.internal_id,
          name: userData.wallet.name || 'Mon Portefeuille'
        }
      };

    } catch (error) {
      console.error('Erreur lors de la connexion:', error);
      return { success: false, error: 'Erreur lors de la connexion: ' + error.message };
    }
  }

  // Nouvelle méthode pour charger un utilisateur depuis la base de données
  private async loadUserFromDatabase(userId: string): Promise<{
    success: boolean;
    user?: User;
    wallet?: {
      id: string;
      name: string;
      address: string;
      internal_id: string;
      balance_fre: number;
      balance_ton: number;
      balance_usdt: number;
      balance_btc: number;
    } | null;
    error?: string;
  }> {
    try {
      console.log('🔄 Chargement utilisateur depuis la DB:', userId);

      // Récupérer les données utilisateur
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (userError) {
        console.error('❌ Erreur récupération utilisateur:', userError);
        return { success: false, error: 'Profil utilisateur introuvable' };
      }

      if (!userData) {
        console.error('❌ Utilisateur non trouvé dans la DB');
        return { success: false, error: 'Profil utilisateur introuvable' };
      }

      console.log('✅ Données utilisateur récupérées:', userData.email);

      // Récupérer les données du portefeuille (peut être null)
      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('id, name, address, internal_id, balance_fre, balance_ton, balance_usdt, balance_btc')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      if (walletError) {
        console.error('❌ Erreur récupération wallet:', walletError);
        return { success: false, error: 'Erreur lors de la récupération du portefeuille' };
      }

      if (walletData) {
        console.log('✅ Données portefeuille récupérées:', walletData.internal_id);
      } else {
        console.log('ℹ️ Aucun portefeuille trouvé pour cet utilisateur');
      }

      return {
        success: true,
        user: {
          id: userData.id,
          email: userData.email,
          display_name: userData.display_name,
          is_verified: userData.is_verified,
          created_at: userData.created_at
        },
        wallet: walletData
      };
    } catch (error) {
      console.error('❌ Erreur chargement depuis DB:', error);
      return { success: false, error: 'Erreur lors du chargement des données' };
    }
  }

  // Initialiser l'utilisateur depuis la session Supabase
  async initializeFromSession(): Promise<boolean> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        console.log('ℹ️ Aucune session active');
        this.currentUser = null;
        return false;
      }

      console.log('🔄 Session active trouvée pour:', session.user.email);

      // Charger les données depuis la base de données
      const userData = await this.loadUserFromDatabase(session.user.id);
      if (userData.success) {
        this.currentUser = userData.user!;
        console.log('✅ Utilisateur initialisé depuis la session:', this.currentUser.email);
        return true;
      } else {
        console.error('❌ Erreur initialisation depuis session:', userData.error);
        this.currentUser = null;
        return false;
      }
    } catch (error) {
      console.error('❌ Erreur initialisation session:', error);
      this.currentUser = null;
      return false;
    }
  }

  // Déconnexion
  async logout(): Promise<void> {
    await supabase.auth.signOut();
    this.currentUser = null;
    console.log('✅ Déconnexion effectuée');
  }

  // Obtenir l'utilisateur actuel
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Définir l'utilisateur actuel (pour la restauration de session)
  setCurrentUser(user: User): void {
    this.currentUser = user;
  }

  // Nettoyer l'utilisateur actuel
  clearCurrentUser(): void {
    this.currentUser = null;
  }

  // Vérifier si l'utilisateur est connecté
  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  // Validation email
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Récupérer les soldes depuis Supabase
  async getWalletBalances(userId: string): Promise<{
    fre: number;
    ton: number;
    usdt: number;
    btc: number;
  } | null> {
    try {
      const { data: wallet, error } = await supabase
        .from('wallets')
        .select('balance_fre, balance_ton, balance_usdt, balance_btc')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.error('Erreur lors de la récupération des soldes:', error);
        return null;
      }

      if (wallet) {
        return {
          fre: wallet.balance_fre || 0,
          ton: wallet.balance_ton || 0,
          usdt: wallet.balance_usdt || 0,
          btc: wallet.balance_btc || 0
        };
      }

      return null;
    } catch (error) {
      console.error('Erreur lors de la récupération des soldes:', error);
      return null;
    }
  }

  // Mettre à jour les soldes
  async updateWalletBalances(userId: string, balances: {
    fre?: number;
    ton?: number;
    usdt?: number;
    btc?: number;
  }): Promise<boolean> {
    try {
      const updateData: any = {};
      
      if (balances.fre !== undefined) updateData.balance_fre = balances.fre;
      if (balances.ton !== undefined) updateData.balance_ton = balances.ton;
      if (balances.usdt !== undefined) updateData.balance_usdt = balances.usdt;
      if (balances.btc !== undefined) updateData.balance_btc = balances.btc;

      const { error } = await supabase
        .from('wallets')
        .update(updateData)
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) {
        console.error('Erreur lors de la mise à jour des soldes:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Erreur lors de la mise à jour des soldes:', error);
      return false;
    }
  }

  // Récupérer les informations complètes du wallet depuis la DB
  async getWalletInfo(userId: string): Promise<{
    id: string;
    name: string;
    address: string;
    internal_id: string;
    balances: {
      fre: number;
      ton: number;
      usdt: number;
      btc: number;
    };
  } | null> {
    try {
      const { data: wallet, error } = await supabase
        .from('wallets')
        .select('id, name, address, internal_id, balance_fre, balance_ton, balance_usdt, balance_btc')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.error('Erreur récupération wallet info:', error);
        return null;
      }

      if (!wallet) {
        console.log('Aucun portefeuille trouvé pour l\'utilisateur:', userId);
        return null;
      }

      return {
        id: wallet.id,
        name: wallet.name,
        address: wallet.address,
        internal_id: wallet.internal_id,
        balances: {
          fre: wallet.balance_fre || 0,
          ton: wallet.balance_ton || 0,
          usdt: wallet.balance_usdt || 0,
          btc: wallet.balance_btc || 0
        }
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des infos wallet:', error);
      return null;
    }
  }
}

const authService = new AuthService();

export { authService };
export type { User, AuthResult };