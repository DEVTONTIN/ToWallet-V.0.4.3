import { supabase } from './supabaseClient';
import { authService } from './authService';

interface Transaction {
  id: string;
  type: 'sent' | 'received' | 'internal_sent' | 'internal_received';
  asset: string;
  amount: number;
  fee?: number;
  from_address?: string;
  to_address?: string;
  from_internal_id?: string;
  to_internal_id?: string;
  hash?: string;
  comment?: string;
  status: 'pending' | 'confirmed' | 'failed';
  confirmations?: number;
  block_height?: number;
  created_at: string;
  updated_at: string;
}

interface FormattedTransaction {
  id: string;
  type: 'sent' | 'received';
  amount: number;
  address: string;
  timestamp: number;
  status: 'confirmed' | 'pending' | 'failed';
  hash?: string;
  fee?: number;
  comment?: string;
  confirmations?: number;
  blockHeight?: number;
  asset: string;
  isInternal: boolean;
  internalId?: string;
}

class TransactionService {
  private transactionListeners: ((transactions: FormattedTransaction[]) => void)[] = [];
  private isListening = false;

  // Récupérer les transactions de l'utilisateur actuel
  async getUserTransactions(limit?: number): Promise<FormattedTransaction[]> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        console.log('Aucun utilisateur connecté');
        return [];
      }

      // Récupérer les wallets de l'utilisateur
      const { data: wallets, error: walletsError } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', currentUser.id)
        .eq('is_active', true);

      // Vérifier s'il y a une erreur réelle dans la requête
      if (walletsError) {
        console.error('Erreur récupération wallets:', walletsError);
        return [];
      }

      // Si aucun wallet n'est trouvé, c'est normal pour un nouvel utilisateur
      if (!wallets || wallets.length === 0) {
        console.log('Aucun wallet actif trouvé pour cet utilisateur');
        return [];
      }

      const walletIds = wallets.map(w => w.id);

      // Récupérer les transactions
      let query = supabase
        .from('transactions')
        .select('*')
        .in('wallet_id', walletIds)
        .order('created_at', { ascending: false });

      if (limit) {
        query = query.limit(limit);
      }

      const { data: transactions, error: transactionsError } = await query;

      if (transactionsError) {
        console.error('Erreur récupération transactions:', transactionsError);
        return [];
      }

      // Si aucune transaction n'est trouvée, c'est normal pour un nouvel utilisateur
      if (!transactions || transactions.length === 0) {
        console.log('Aucune transaction trouvée pour cet utilisateur');
        return [];
      }

      console.log('Transactions récupérées:', transactions.length);

      // Formater les transactions
      return transactions.map(tx => this.formatTransaction(tx));
    } catch (error) {
      console.error('Erreur lors de la récupération des transactions:', error);
      return [];
    }
  }

  // Récupérer une transaction spécifique
  async getTransaction(transactionId: string): Promise<FormattedTransaction | null> {
    try {
      const { data: transaction, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('id', transactionId)
        .single();

      if (error || !transaction) {
        console.error('Transaction non trouvée:', error);
        return null;
      }

      return this.formatTransaction(transaction);
    } catch (error) {
      console.error('Erreur récupération transaction:', error);
      return null;
    }
  }

  // Formater une transaction pour l'affichage
  private formatTransaction(tx: Transaction): FormattedTransaction {
    const isInternal = tx.type.includes('internal');
    const isSent = tx.type === 'sent' || tx.type === 'internal_sent';
    
    // Déterminer l'adresse ou l'ID interne à afficher
    let displayAddress = '';
    let internalId = '';
    
    if (isInternal) {
      if (isSent && tx.to_internal_id) {
        displayAddress = `ID: ${tx.to_internal_id}`;
        internalId = tx.to_internal_id;
      } else if (!isSent && tx.from_internal_id) {
        displayAddress = `ID: ${tx.from_internal_id}`;
        internalId = tx.from_internal_id;
      }
    } else {
      if (isSent && tx.to_address) {
        displayAddress = tx.to_address;
      } else if (!isSent && tx.from_address) {
        displayAddress = tx.from_address;
      }
    }

    return {
      id: tx.id,
      type: isSent ? 'sent' : 'received',
      amount: tx.amount,
      address: displayAddress,
      timestamp: new Date(tx.created_at).getTime(),
      status: tx.status as 'confirmed' | 'pending' | 'failed',
      hash: tx.hash,
      fee: tx.fee,
      comment: tx.comment,
      confirmations: tx.confirmations,
      blockHeight: tx.block_height,
      asset: tx.asset,
      isInternal,
      internalId: internalId || undefined,
    };
  }

  // Créer une nouvelle transaction (pour les envois)
  async createTransaction(
    walletId: string,
    type: 'sent' | 'received' | 'internal_sent' | 'internal_received',
    asset: string,
    amount: number,
    options: {
      fee?: number;
      fromAddress?: string;
      toAddress?: string;
      fromInternalId?: string;
      toInternalId?: string;
      hash?: string;
      comment?: string;
      status?: 'pending' | 'confirmed' | 'failed';
    } = {}
  ): Promise<string | null> {
    try {
      const { data: transaction, error } = await supabase
        .from('transactions')
        .insert({
          wallet_id: walletId,
          type,
          asset,
          amount,
          fee: options.fee || 0,
          from_address: options.fromAddress,
          to_address: options.toAddress,
          from_internal_id: options.fromInternalId,
          to_internal_id: options.toInternalId,
          hash: options.hash,
          comment: options.comment,
          status: options.status || 'pending',
        })
        .select('id')
        .single();

      if (error) {
        console.error('Erreur création transaction:', error);
        return null;
      }

      // Notifier les écouteurs qu'une nouvelle transaction a été créée
      this.notifyTransactionListeners();

      return transaction.id;
    } catch (error) {
      console.error('Erreur lors de la création de transaction:', error);
      return null;
    }
  }

  // Mettre à jour le statut d'une transaction
  async updateTransactionStatus(
    transactionId: string,
    status: 'pending' | 'confirmed' | 'failed',
    options: {
      hash?: string;
      confirmations?: number;
      blockHeight?: number;
    } = {}
  ): Promise<boolean> {
    try {
      const updateData: any = { status };
      
      if (options.hash) updateData.hash = options.hash;
      if (options.confirmations !== undefined) updateData.confirmations = options.confirmations;
      if (options.blockHeight !== undefined) updateData.block_height = options.blockHeight;

      const { error } = await supabase
        .from('transactions')
        .update(updateData)
        .eq('id', transactionId);

      if (error) {
        console.error('Erreur mise à jour transaction:', error);
        return false;
      }

      // Notifier les écouteurs qu'une transaction a été mise à jour
      this.notifyTransactionListeners();

      return true;
    } catch (error) {
      console.error('Erreur lors de la mise à jour de transaction:', error);
      return false;
    }
  }

  // Obtenir les statistiques de transactions
  async getTransactionStats(userId: string): Promise<{
    totalSent: number;
    totalReceived: number;
    totalTransactions: number;
    pendingTransactions: number;
  }> {
    try {
      // Récupérer les wallets de l'utilisateur
      const { data: wallets, error: walletsError } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (walletsError || !wallets) {
        return { totalSent: 0, totalReceived: 0, totalTransactions: 0, pendingTransactions: 0 };
      }

      const walletIds = wallets.map(w => w.id);

      // Récupérer les statistiques
      const { data: stats, error: statsError } = await supabase
        .from('transactions')
        .select('type, status, amount')
        .in('wallet_id', walletIds);

      if (statsError || !stats) {
        return { totalSent: 0, totalReceived: 0, totalTransactions: 0, pendingTransactions: 0 };
      }

      const totalSent = stats
        .filter(tx => tx.type === 'sent' || tx.type === 'internal_sent')
        .reduce((sum, tx) => sum + tx.amount, 0);

      const totalReceived = stats
        .filter(tx => tx.type === 'received' || tx.type === 'internal_received')
        .reduce((sum, tx) => sum + tx.amount, 0);

      const totalTransactions = stats.length;
      const pendingTransactions = stats.filter(tx => tx.status === 'pending').length;

      return {
        totalSent,
        totalReceived,
        totalTransactions,
        pendingTransactions,
      };
    } catch (error) {
      console.error('Erreur récupération statistiques:', error);
      return { totalSent: 0, totalReceived: 0, totalTransactions: 0, pendingTransactions: 0 };
    }
  }

  // Ajouter un écouteur pour les mises à jour de transactions
  addTransactionListener(listener: (transactions: FormattedTransaction[]) => void): void {
    this.transactionListeners.push(listener);
    
    // Démarrer l'écoute des changements si ce n'est pas déjà fait
    if (!this.isListening) {
      this.startListeningForChanges();
    }
  }

  // Supprimer un écouteur
  removeTransactionListener(listener: (transactions: FormattedTransaction[]) => void): void {
    this.transactionListeners = this.transactionListeners.filter(l => l !== listener);
    
    // Arrêter l'écoute si plus aucun écouteur
    if (this.transactionListeners.length === 0 && this.isListening) {
      this.stopListeningForChanges();
    }
  }

  // Démarrer l'écoute des changements de transactions
  private startListeningForChanges(): void {
    this.isListening = true;
    
    // Utiliser Supabase Realtime pour écouter les changements
    const subscription = supabase
      .channel('transaction-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'transactions'
      }, () => {
        // Quand un changement est détecté, notifier tous les écouteurs
        this.notifyTransactionListeners();
      })
      .subscribe();
    
    console.log('Écoute des changements de transactions démarrée');
  }

  // Arrêter l'écoute des changements
  private stopListeningForChanges(): void {
    this.isListening = false;
    supabase.removeChannel('transaction-changes');
    console.log('Écoute des changements de transactions arrêtée');
  }

  // Notifier tous les écouteurs avec les transactions mises à jour
  private async notifyTransactionListeners(): Promise<void> {
    try {
      const transactions = await this.getUserTransactions();
      this.transactionListeners.forEach(listener => {
        listener(transactions);
      });
    } catch (error) {
      console.error('Erreur lors de la notification des écouteurs:', error);
    }
  }

  // Forcer une mise à jour des transactions
  async refreshTransactions(): Promise<FormattedTransaction[]> {
    const transactions = await this.getUserTransactions();
    this.notifyTransactionListeners();
    return transactions;
  }
}

export const transactionService = new TransactionService();
export type { FormattedTransaction, Transaction };