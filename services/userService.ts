import { supabase } from './supabaseClient';
import { authService } from './authService';
import { transactionService } from './transactionService';

interface InternalUser {
  id: string;
  username: string;
  displayName: string;
  internalId: string;
  tonAddress: string;
  avatar?: string;
  isVerified: boolean;
  lastSeen: string;
  balance: {
    fre: number;
    ton: number;
    usdt: number;
    btc: number;
  };
}

class UserService {
  // Valider un identifiant interne (6 caractères: lettre + 5 alphanumériques)
  isValidInternalId(id: string): boolean {
    const regex = /^[A-Z][A-Z0-9]{5}$/;
    return regex.test(id.toUpperCase());
  }

  // Rechercher des utilisateurs par nom d'utilisateur, nom complet ou ID interne
  async searchUsers(query: string): Promise<InternalUser[]> {
    try {
      const normalizedQuery = query.trim();
      
      if (!normalizedQuery) {
        return [];
      }

      console.log('Recherche utilisateurs avec query:', normalizedQuery);

      // Utiliser la fonction PostgreSQL pour la recherche
      const { data: results, error } = await supabase
        .rpc('search_users_by_query', {
          search_query: normalizedQuery
        });

      if (error) {
        console.error('Erreur recherche utilisateurs:', error);
        return [];
      }

      console.log('Résultats de recherche:', results);

      if (!results || results.length === 0) {
        return [];
      }

      return results.map(result => this.formatUserFromSearchResult(result));
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      return [];
    }
  }

  // Trouver un utilisateur par ID interne
  async findUserByInternalId(internalId: string): Promise<InternalUser | null> {
    try {
      const normalizedId = internalId.toUpperCase().trim();
      
      if (!this.isValidInternalId(normalizedId)) {
        console.log('ID interne invalide:', normalizedId);
        return null;
      }

      console.log('Recherche par ID interne:', normalizedId);

      const { data: results, error } = await supabase
        .rpc('get_user_by_internal_id', {
          target_internal_id: normalizedId
        });

      if (error) {
        console.error('Erreur recherche par ID interne:', error);
        return null;
      }

      console.log('Résultat recherche ID interne:', results);

      if (!results || results.length === 0) {
        return null;
      }

      return this.formatUserFromSearchResult(results[0]);
    } catch (error) {
      console.error('Erreur recherche par ID interne:', error);
      return null;
    }
  }

  // Trouver un utilisateur par nom d'utilisateur (email)
  async findUserByUsername(username: string): Promise<InternalUser | null> {
    try {
      const { data: user, error } = await supabase
        .from('users')
        .select(`
          id,
          email,
          display_name,
          is_verified,
          created_at,
          wallets!inner (
            id,
            name,
            address,
            internal_id,
            balance_fre,
            balance_ton,
            balance_usdt,
            balance_btc
          )
        `)
        .eq('email', username.toLowerCase())
        .eq('wallets.is_active', true)
        .single();

      if (error || !user) {
        console.log('Utilisateur non trouvé par username:', username);
        return null;
      }

      return this.formatUserFromUser(user);
    } catch (error) {
      console.error('Erreur recherche par username:', error);
      return null;
    }
  }

  // Effectuer un transfert interne
  async performInternalTransfer(
    fromUserId: string,
    toUserIdentifier: string, // Peut être username ou internalId
    amount: number,
    asset: string,
    comment?: string
  ): Promise<{ success: boolean; transactionId?: string; fee?: number; error?: string }> {
    try {
      console.log('Début transfert interne:', { fromUserId, toUserIdentifier, amount, asset });

      // Trouver l'utilisateur destinataire
      let toUser: InternalUser | null = null;
      
      if (this.isValidInternalId(toUserIdentifier)) {
        console.log('Recherche par ID interne:', toUserIdentifier);
        toUser = await this.findUserByInternalId(toUserIdentifier);
      } else {
        console.log('Recherche par username:', toUserIdentifier);
        toUser = await this.findUserByUsername(toUserIdentifier);
      }

      if (!toUser) {
        return { success: false, error: 'Utilisateur destinataire introuvable' };
      }

      console.log('Utilisateur destinataire trouvé:', toUser);

      // Vérifier que ce n'est pas un auto-transfert
      if (toUser.id === fromUserId) {
        return { success: false, error: 'Impossible de s\'envoyer des fonds à soi-même' };
      }

      // Récupérer le wallet de l'expéditeur
      const { data: fromWallet, error: fromError } = await supabase
        .from('wallets')
        .select('id, balance_fre, balance_ton, balance_usdt, balance_btc, internal_id')
        .eq('user_id', fromUserId)
        .eq('is_active', true)
        .single();

      if (fromError || !fromWallet) {
        console.error('Erreur wallet expéditeur:', fromError);
        return { success: false, error: 'Portefeuille expéditeur introuvable' };
      }

      console.log('Wallet expéditeur:', fromWallet);

      // Effectuer le transfert via la fonction PostgreSQL
      const { data: result, error: transferError } = await supabase
        .rpc('perform_internal_transfer', {
          from_wallet_id: fromWallet.id,
          to_internal_id: toUser.internalId,
          transfer_amount: amount,
          transfer_asset: asset,
          transfer_comment: comment || null
        });

      if (transferError) {
        console.error('Erreur transfert:', transferError);
        return { success: false, error: 'Erreur lors du transfert: ' + transferError.message };
      }

      console.log('Résultat transfert:', result);

      if (result && result.success) {
        // Forcer une mise à jour des transactions
        await transactionService.refreshTransactions();
        
        return {
          success: true,
          transactionId: result.transaction_id,
          fee: result.fee || 0.015, // Frais de 0.015 TON
        };
      } else {
        return { success: false, error: result?.error || 'Échec du transfert' };
      }

    } catch (error) {
      console.error('Erreur lors du transfert interne:', error);
      return { success: false, error: 'Erreur lors du transfert interne' };
    }
  }

  // Obtenir les informations de l'utilisateur actuel
  async getCurrentUser(): Promise<InternalUser | null> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        return null;
      }

      const walletInfo = await authService.getWalletInfo(currentUser.id);
      if (!walletInfo) {
        return null;
      }

      return {
        id: currentUser.id,
        username: currentUser.email.split('@')[0],
        fee: 0, // Pas de frais pour les transferts internes
        internalId: walletInfo.internal_id,
        tonAddress: walletInfo.address,
        isVerified: currentUser.is_verified,
        lastSeen: 'En ligne',
        balance: walletInfo.balances,
      };
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Méthodes utilitaires privées
  private formatUserFromSearchResult(result: any): InternalUser {
    return {
      id: result.user_id,
      username: result.email.split('@')[0],
      displayName: result.display_name || result.email.split('@')[0],
      internalId: result.internal_id,
      tonAddress: result.wallet_address,
      isVerified: result.is_verified,
      lastSeen: 'En ligne',
      balance: {
        fre: result.balance_fre || 0,
        ton: result.balance_ton || 0,
        usdt: result.balance_usdt || 0,
        btc: result.balance_btc || 0,
      },
    };
  }

  private formatUserFromUser(user: any): InternalUser {
    const wallet = user.wallets[0]; // Premier wallet actif
    return {
      id: user.id,
      username: user.email.split('@')[0],
      displayName: user.display_name || user.email.split('@')[0],
      internalId: wallet.internal_id,
      tonAddress: wallet.address,
      isVerified: user.is_verified,
      lastSeen: this.formatLastSeen(user.created_at),
      balance: {
        fre: wallet.balance_fre || 0,
        ton: wallet.balance_ton || 0,
        usdt: wallet.balance_usdt || 0,
        btc: wallet.balance_btc || 0,
      },
    };
  }

  private formatLastSeen(createdAt: string): string {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMs = now.getTime() - created.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'En ligne';
    } else if (diffDays === 1) {
      return 'Il y a 1 jour';
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} jours`;
    } else {
      return `Membre depuis ${diffDays} jours`;
    }
  }
}

export const userService = new UserService();
export type { InternalUser };