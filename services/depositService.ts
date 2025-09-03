import { supabase } from './supabaseClient';
import { authService } from './authService';
import { jettonService } from './jettonService';

interface DepositVerificationResult {
  success: boolean;
  asset?: string;
  amount?: number;
  sender?: string;
  receiver?: string;
  internalId?: string;
  error?: string;
}

interface OnChainTransaction {
  hash: string;
  logIndex: number;
  from: string;
  to: string;
  amount: string;
  asset: string;
  comment?: string;
  timestamp: number;
}

class DepositService {
  // Adresse commune de réception
  private readonly COMMON_DEPOSIT_ADDRESS = 'UQCP0lUbs-Z5Q5saNmRH0WLqL8c0StIw0sGYlKcPdxuFMosC';

  // Vérifier et traiter un dépôt on-chain
  async verifyAndProcessDeposit(
    txHash: string,
    logIndex: number = 0
  ): Promise<{ success: boolean; error?: string }> {
    try {
      console.log(`🔍 Vérification dépôt: ${txHash}:${logIndex}`);

      // Vérifier si déjà traité (idempotence)
      const { data: existingDeposit } = await supabase
        .from('deposit_intentions')
        .select('id, status')
        .eq('tx_hash', txHash)
        .eq('log_index', logIndex)
        .maybeSingle();

      if (existingDeposit?.status === 'confirmed') {
        console.log('✅ Transaction déjà traitée');
        return { success: true };
      }

      // Récupérer et vérifier la transaction on-chain
      const verification = await this.verifyTransactionOnChain(txHash, logIndex);
      
      if (!verification.success) {
        console.error('❌ Vérification échouée:', verification.error);
        return { success: false, error: verification.error };
      }

      // Trouver l'utilisateur par ID interne
      const user = await this.findUserByInternalId(verification.internalId!);
      if (!user) {
        console.error('❌ Utilisateur non trouvé pour ID:', verification.internalId);
        return { success: false, error: 'Utilisateur non trouvé' };
      }

      // Traiter le dépôt atomiquement
      const { data: result, error: processError } = await supabase
        .rpc('process_confirmed_deposit', {
          user_uuid: user.id,
          deposit_asset: verification.asset!,
          deposit_amount: verification.amount!,
          tx_hash: txHash,
          log_index: logIndex
        });

      if (processError) {
        console.error('❌ Erreur traitement:', processError);
        return { success: false, error: processError.message };
      }

      console.log('✅ Dépôt traité avec succès:', result);
      return { success: true };

    } catch (error) {
      console.error('❌ Erreur vérification dépôt:', error);
      return { success: false, error: 'Erreur lors de la vérification' };
    }
  }

  // Vérifier une transaction on-chain (simulation - à remplacer par vraie API TON)
  private async verifyTransactionOnChain(
    txHash: string,
    logIndex: number
  ): Promise<DepositVerificationResult> {
    try {
      // TODO: Implémenter avec TonAPI ou TonCenter
      // Pour l'instant, simulation basée sur les patterns attendus
      
      // Simuler la récupération de transaction
      const mockTransaction: OnChainTransaction = {
        hash: txHash,
        logIndex,
        from: 'EQMockSenderAddress...',
        to: this.COMMON_DEPOSIT_ADDRESS,
        amount: '5000000000000', // 5000 FRE en unités
        asset: 'FRE',
        comment: 'FRE:A7K9M2', // Format: ASSET:INTERNAL_ID
        timestamp: Date.now()
      };

      // Vérifier que la transaction va vers notre adresse commune
      if (mockTransaction.to !== this.COMMON_DEPOSIT_ADDRESS) {
        return { 
          success: false, 
          error: 'Transaction ne va pas vers l\'adresse de dépôt commune' 
        };
      }

      // Extraire l'ID interne du commentaire ou payload
      const internalId = this.extractInternalId(mockTransaction.comment || '');
      if (!internalId) {
        return { 
          success: false, 
          error: 'ID interne non trouvé dans la transaction' 
        };
      }

      // Déterminer l'asset et le montant
      let asset = 'TON';
      let amount = 0;

      if (mockTransaction.asset && mockTransaction.asset !== 'TON') {
        // Transaction de jetton
        asset = mockTransaction.asset;
        const master = jettonService.getJettonMaster(asset);
        if (master) {
          amount = parseInt(mockTransaction.amount) / Math.pow(10, master.decimals);
        }
      } else {
        // Transaction native TON
        asset = 'TON';
        amount = parseInt(mockTransaction.amount) / 1000000000; // nanoTON vers TON
      }

      return {
        success: true,
        asset,
        amount,
        sender: mockTransaction.from,
        receiver: mockTransaction.to,
        internalId
      };

    } catch (error) {
      console.error('Erreur vérification on-chain:', error);
      return { 
        success: false, 
        error: 'Erreur lors de la vérification on-chain' 
      };
    }
  }

  // Extraire l'ID interne du commentaire
  private extractInternalId(comment: string): string | null {
    try {
      // Format attendu: "ASSET:INTERNAL_ID" ou juste "INTERNAL_ID"
      const patterns = [
        /^[A-Z]+:([A-Z][A-Z0-9]{5})$/,  // Format: FRE:A7K9M2
        /^([A-Z][A-Z0-9]{5})$/,         // Format: A7K9M2
        /TON:([A-Z][A-Z0-9]{5})/,       // Format: TON:A7K9M2
        /FRE:([A-Z][A-Z0-9]{5})/,       // Format: FRE:A7K9M2
        /USDT:([A-Z][A-Z0-9]{5})/,      // Format: USDT:A7K9M2
        /BTC:([A-Z][A-Z0-9]{5})/        // Format: BTC:A7K9M2
      ];

      for (const pattern of patterns) {
        const match = comment.match(pattern);
        if (match && match[1]) {
          return match[1];
        }
      }

      return null;
    } catch (error) {
      console.error('Erreur extraction ID interne:', error);
      return null;
    }
  }

  // Trouver un utilisateur par ID interne
  private async findUserByInternalId(internalId: string): Promise<{ id: string } | null> {
    try {
      const { data: wallet, error } = await supabase
        .from('wallets')
        .select('user_id')
        .eq('internal_id', internalId)
        .eq('is_active', true)
        .maybeSingle();

      if (error || !wallet) {
        return null;
      }

      return { id: wallet.user_id };
    } catch (error) {
      console.error('Erreur recherche utilisateur:', error);
      return null;
    }
  }

  // Nettoyer les intentions de dépôt expirées
  async cleanExpiredIntentions(): Promise<number> {
    try {
      const { data: result, error } = await supabase
        .rpc('clean_expired_deposit_intentions');

      if (error) {
        console.error('Erreur nettoyage intentions:', error);
        return 0;
      }

      return result || 0;
    } catch (error) {
      console.error('Erreur nettoyage intentions:', error);
      return 0;
    }
  }

  // Obtenir les dépôts en attente pour un utilisateur
  async getPendingDeposits(userId: string): Promise<any[]> {
    try {
      const { data: deposits, error } = await supabase
        .from('deposit_intentions')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erreur récupération dépôts en attente:', error);
        return [];
      }

      return deposits || [];
    } catch (error) {
      console.error('Erreur récupération dépôts en attente:', error);
      return [];
    }
  }
}

export const depositService = new DepositService();