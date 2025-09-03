import { supabase } from './supabaseClient';
import { authService } from './authService';
import { buildJettonTransferPayload } from '@/utils/ton-jetton';
import { Address, beginCell } from '@ton/core';
import { JettonMaster, TonClient } from '@ton/ton';

interface JettonMaster {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
}

interface DepositIntent {
  id: string;
  user_id: string;
  asset: string;
  expected_amount: number;
  comment: string;
  status: 'pending' | 'confirmed' | 'expired';
  created_at: string;
  expires_at: string;
}

interface DepositResult {
  success: boolean;
  intentId?: string;
  transaction?: any;
  error?: string;
}

class JettonService {
  private tonClient: TonClient;

  constructor() {
    // Initialiser le client TON avec un endpoint public
    this.tonClient = new TonClient({
      endpoint: 'https://toncenter.com/api/v2/jsonRPC'
    });
  }

  // Adresses des contrats maîtres officiels
  private readonly JETTON_MASTERS: { [key: string]: JettonMaster } = {
    'FRE': {
      address: 'EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U',
      symbol: 'FRE',
      name: 'Franc Numérique',
      decimals: 9
    },
    'USDT': {
      address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 6
    },
    'BTC': {
      address: 'EQArrj18IbCgdxbWi5lH5VwhANrxCA-iVJ_qzL4s9GWPLCsQ',
      symbol: 'BTC',
      name: 'Bitcoin on TON',
      decimals: 8
    }
  };

  // Adresse commune de réception
  private readonly COMMON_DEPOSIT_ADDRESS = 'UQCP0lUbs-Z5Q5saNmRH0WLqL8c0StIw0sGYlKcPdxuFMosC';

  // Créer un intent de dépôt et préparer la transaction TON Connect
  async createDepositIntent(
    asset: string,
    amount: number,
    userAddress: string,
    internalId: string
  ): Promise<DepositResult> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'Utilisateur non connecté' };
      }

      // Valider l'asset
      const assetUpper = asset.toUpperCase();
      if (!['TON', 'FRE', 'USDT', 'BTC'].includes(assetUpper)) {
        return { success: false, error: 'Asset non supporté' };
      }

      // Valider le montant
      if (amount <= 0) {
        return { success: false, error: 'Montant invalide' };
      }

      // Créer l'intent de dépôt dans Supabase
      const { data: intent, error: intentError } = await supabase
        .from('deposit_intentions')
        .insert({
          user_id: currentUser.id,
          asset: assetUpper,
          expected_amount: amount,
          comment: `TON Connect deposit: ${internalId}`,
          status: 'pending'
        })
        .select('id')
        .single();

      if (intentError) {
        console.error('Erreur création intent:', intentError);
        return { success: false, error: 'Impossible de créer l\'intent de dépôt' };
      }

      // Préparer la transaction selon le type d'asset
      let transaction: any;

      if (assetUpper === 'TON') {
        // Transfert natif TON
        transaction = this.buildNativeTonTransaction(amount, internalId);
      } else {
        // Transfert de jetton
        transaction = await this.buildJettonTransaction(
          assetUpper,
          amount,
          userAddress,
          internalId
        );
      }

      if (!transaction) {
        return { success: false, error: 'Impossible de construire la transaction' };
      }

      return {
        success: true,
        intentId: intent.id,
        transaction
      };

    } catch (error) {
      console.error('Erreur createDepositIntent:', error);
      return { success: false, error: 'Erreur lors de la création du dépôt' };
    }
  }

  // Construire une transaction native TON
  private buildNativeTonTransaction(amount: number, internalId: string): any {
    // Convertir en nanoTON
    const amountInNano = Math.floor(amount * 1000000000);

    return {
      validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
      messages: [
        {
          address: this.COMMON_DEPOSIT_ADDRESS,
          amount: amountInNano.toString(),
          payload: this.buildCommentPayload(`TON:${internalId}`)
        }
      ]
    };
  }

  // Construire une transaction de jetton
  private async buildJettonTransaction(
    asset: string,
    amount: number,
    userAddress: string,
    internalId: string
  ): Promise<any | null> {
    try {
      const master = this.JETTON_MASTERS[asset];
      if (!master) {
        console.error('Master jetton non trouvé pour:', asset);
        return null;
      }

      // Convertir le montant en unités de jetton
      const jettonAmount = BigInt(Math.floor(amount * Math.pow(10, master.decimals)));

      // Résoudre l'adresse du wallet jetton de l'utilisateur pour ce master
      const userJettonWalletAddress = await this.resolveJettonWalletAddress(master.address, userAddress);

      // Construire le payload de transfert de jetton
      const payload = buildJettonTransferPayload({
        jettonAmount,
        to: this.COMMON_DEPOSIT_ADDRESS,
        responseTo: userAddress,
        forwardTonAmount: '0.05',
        forwardText: `${asset}:${internalId}`
      });

      return {
        validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
        messages: [
          {
            address: userJettonWalletAddress,
            amount: '100000000', // 0.1 TON en nanoTON pour les frais
            payload
          }
        ]
      };

    } catch (error) {
      console.error('Erreur construction transaction jetton:', error);
      return null;
    }
  }

  // Résoudre l'adresse du wallet jetton de l'utilisateur
  private async resolveJettonWalletAddress(masterAddress: string, userAddress: string): Promise<string> {
    try {
      // Convertir les adresses en format Address
      const masterAddr = Address.parse(masterAddress);
      const userAddr = Address.parse(userAddress);
      
      // Créer une instance du JettonMaster
      const jettonMaster = this.tonClient.open(JettonMaster.create(masterAddr));
      
      // Calculer l'adresse du wallet jetton de l'utilisateur
      const jettonWalletAddress = await jettonMaster.getWalletAddress(userAddr);
      
      // Retourner l'adresse en format user-friendly
      return jettonWalletAddress.toString({ urlSafe: true, bounceable: true });
    } catch (error) {
      console.error('Erreur résolution adresse wallet jetton:', error);
      // Fallback: retourner l'adresse du maître (comportement précédent)
      return masterAddress;
    }
  }

  // Construire un payload de commentaire simple
  private buildCommentPayload(comment: string): string {
    try {
      const cell = beginCell()
        .storeUint(0, 32) // Text comment opcode
        .storeBuffer(Buffer.from(comment, 'utf8'))
        .endCell();
      
      return cell.toBoc().toString('base64');
    } catch (error) {
      console.error('Erreur construction payload commentaire:', error);
      return '';
    }
  }

  // Vérifier une transaction on-chain et mettre à jour le solde
  async verifyAndProcessDeposit(
    txHash: string,
    logIndex: number = 0
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Créer une clé unique pour l'idempotence
      const uniqueKey = `${txHash}:${logIndex}`;

      // Vérifier si cette transaction a déjà été traitée
      const { data: existingDeposit } = await supabase
        .from('deposit_intentions')
        .select('id')
        .eq('tx_hash', txHash)
        .eq('log_index', logIndex)
        .maybeSingle();

      if (existingDeposit) {
        console.log('Transaction déjà traitée:', uniqueKey);
        return { success: true };
      }

      // Ici, vous devriez implémenter la vérification on-chain réelle
      // Pour l'instant, on simule une vérification réussie
      const verificationResult = await this.verifyTransactionOnChain(txHash, logIndex);

      if (!verificationResult.success) {
        return { success: false, error: verificationResult.error };
      }

      // Mettre à jour atomiquement la base de données
      const updateResult = await this.updateDepositAndBalance(
        verificationResult.userId!,
        verificationResult.asset!,
        verificationResult.amount!,
        txHash,
        logIndex
      );

      return updateResult;

    } catch (error) {
      console.error('Erreur vérification dépôt:', error);
      return { success: false, error: 'Erreur lors de la vérification' };
    }
  }

  // Vérifier la transaction on-chain (à implémenter avec un vrai client TON)
  private async verifyTransactionOnChain(txHash: string, logIndex: number): Promise<{
    success: boolean;
    userId?: string;
    asset?: string;
    amount?: number;
    error?: string;
  }> {
    // TODO: Implémenter la vérification réelle avec TonAPI ou TonCenter
    // Pour l'instant, simulation
    return {
      success: true,
      userId: 'mock-user-id',
      asset: 'FRE',
      amount: 5000
    };
  }

  // Mettre à jour atomiquement le dépôt et le solde
  private async updateDepositAndBalance(
    userId: string,
    asset: string,
    amount: number,
    txHash: string,
    logIndex: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Transaction atomique Supabase
      const { error } = await supabase.rpc('process_confirmed_deposit', {
        user_uuid: userId,
        deposit_asset: asset,
        deposit_amount: amount,
        tx_hash: txHash,
        log_index: logIndex
      });

      if (error) {
        console.error('Erreur traitement dépôt:', error);
        return { success: false, error: error.message };
      }

      console.log(`✅ Dépôt traité: ${amount} ${asset} pour utilisateur ${userId}`);
      return { success: true };

    } catch (error) {
      console.error('Erreur mise à jour atomique:', error);
      return { success: false, error: 'Erreur lors de la mise à jour' };
    }
  }

  // Obtenir les informations d'un jetton maître
  getJettonMaster(asset: string): JettonMaster | null {
    return this.JETTON_MASTERS[asset.toUpperCase()] || null;
  }

  // Obtenir tous les jettons supportés
  getSupportedJettons(): JettonMaster[] {
    return Object.values(this.JETTON_MASTERS);
  }
}

export const jettonService = new JettonService();