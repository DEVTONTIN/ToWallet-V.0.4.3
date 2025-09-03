import { TonConnect } from '@tonconnect/sdk';
import { Platform } from 'react-native';
import { authService } from './authService';
import { transactionService } from './transactionService';
import { supabase } from './supabaseClient';

interface TonConnectWallet {
  device: {
    appName: string;
    appVersion: string;
    maxProtocolVersion: number;
    platform: string;
    features: string[];
  };
  provider: string;
  account: {
    address: string;
    chain: string;
    walletStateInit: string;
    publicKey: string;
  };
}

interface RequestDepositParams {
  amount: string;
  asset: 'FRE' | 'TON' | 'USDT' | 'BTC';
  internalId: string;
  depositAddress: string;
}

class TonConnectService {
  private tonConnect: TonConnect | null = null;
  private connectedWallet: TonConnectWallet | null = null;
  private isInitialized = false;

  // Initialiser TON Connect
  async initialize(): Promise<void> {
    try {
      if (this.isInitialized) return;

      // Vérifier si on est sur le web et si les wallets sont disponibles
      if (Platform.OS === 'web') {
        console.log('Checking for injected TON wallets...');
        console.log('Tonkeeper available:', !!window.tonkeeper);
        console.log('MyTonWallet available:', !!window.myTonWallet);
      }
      this.tonConnect = new TonConnect({
        manifestUrl: 'https://towallet.site/tonconnect-manifest.json'
      });

      // Écouter les changements de connexion
      this.tonConnect.onStatusChange((wallet) => {
        if (wallet) {
          this.connectedWallet = wallet;
          console.log('TON Wallet connected:', wallet.account.address);
        } else {
          this.connectedWallet = null;
          console.log('TON Wallet disconnected');
        }
      });

      // Restaurer la connexion si elle existe
      await this.tonConnect.restoreConnection();

      this.isInitialized = true;
      console.log('TON Connect initialized successfully');
    } catch (error) {
      console.error('Error initializing TON Connect:', error);
      // Ne pas faire échouer l'initialisation, juste logger l'erreur
      console.warn('TON Connect initialization failed, continuing without it');
    }
  }

  // Obtenir la liste des wallets disponibles
  async getWallets(): Promise<any[]> {
    try {
      if (!this.tonConnect) {
        await this.initialize();
      }

      if (this.tonConnect) {
        const wallets = await this.tonConnect.getWallets();
        console.log('Available wallets:', wallets.length);
        return wallets;
      }
      
      return [];
    } catch (error) {
      console.error('Error getting wallets:', error);
      return [];
    }
  }

  // Connecter un wallet
  async connectWallet(walletConnectionSource?: any): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.tonConnect) {
        await this.initialize();
        if (!this.tonConnect) {
          return { success: false, error: 'TON Connect non disponible' };
        }
      }

      // Sur web, vérifier si le wallet est disponible avant de tenter la connexion
      if (Platform.OS === 'web' && walletConnectionSource) {
        const walletName = walletConnectionSource.name?.toLowerCase();
        
        // Vérifier la disponibilité des wallets injectés courants
        if (walletName?.includes('tonkeeper') && !window.tonkeeper) {
          return { success: false, error: 'Tonkeeper wallet not found. Please install the Tonkeeper browser extension.' };
        }
        if (walletName?.includes('mytonwallet') && !window.myTonWallet) {
          return { success: false, error: 'MyTonWallet not found. Please install the MyTonWallet browser extension.' };
        }
        if (walletConnectionSource.jsBridgeKey && !window[walletConnectionSource.jsBridgeKey]) {
          return { success: false, error: `${walletConnectionSource.name} wallet not found. Please install the wallet browser extension.` };
        }
      }
      if (walletConnectionSource) {
        await this.tonConnect.connect(walletConnectionSource);
      } else {
        // Utiliser le premier wallet disponible
        const wallets = await this.getWallets();
        
        // Sur web, filtrer les wallets disponibles
        let availableWallets = wallets;
        if (Platform.OS === 'web') {
          availableWallets = wallets.filter(wallet => {
            const walletName = wallet.name?.toLowerCase();
            if (walletName?.includes('tonkeeper')) return !!window.tonkeeper;
            if (walletName?.includes('mytonwallet')) return !!window.myTonWallet;
            if (wallet.jsBridgeKey) return !!window[wallet.jsBridgeKey];
            return true; // Pour les wallets qui ne nécessitent pas d'injection
          });
        }
        
        if (availableWallets.length > 0) {
          await this.tonConnect.connect(availableWallets[0]);
        } else {
          if (Platform.OS === 'web') {
            return { success: false, error: 'No TON wallets found. Please install a TON wallet browser extension like Tonkeeper or MyTonWallet.' };
          } else {
            return { success: false, error: 'No wallets available' };
          }
        }
      }

      // Attendre un peu pour que la connexion se stabilise
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Vérifier si la connexion a réussi
      if (this.isConnected()) {
        this.connectedWallet = this.tonConnect.wallet;
      }
      return { success: true };
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return { success: false, error: error.message || 'Erreur lors de la connexion au wallet' };
    }
  }

  // Déconnecter le wallet
  async disconnectWallet(): Promise<void> {
    try {
      if (this.tonConnect) {
        await this.tonConnect.disconnect();
        this.connectedWallet = null;
      }
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
    }
  }

  // Vérifier si un wallet est connecté
  isConnected(): boolean {
    return this.connectedWallet !== null;
  }

  // Obtenir l'adresse du wallet connecté
  getConnectedAddress(): string | null {
    return this.connectedWallet?.account.address || null;
  }

  // Initier un dépôt via TON Connect
  async requestDeposit(params: RequestDepositParams): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.isConnected()) {
        return { success: false, error: 'Aucun wallet TON connecté' };
      }

      if (!this.tonConnect) {
        return { success: false, error: 'TON Connect non initialisé' };
      }

      // Convertir le montant en nanotons (1 TON = 1,000,000,000 nanotons)
      const amountInNano = Math.floor(parseFloat(params.amount) * 1000000000);

      // Créer le message avec l'ID interne
      const comment = `ToWalletToWallet:${params.internalId}:${params.asset}`;

      // Préparer la transaction
      const transaction = {
        validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
        messages: [
          {
            address: params.depositAddress,
            amount: amountInNano.toString(),
            stateInit: undefined,
            payload: comment,
          }
        ]
      };

      console.log('Sending TON Connect transaction:', transaction);

      // Envoyer la transaction
      const result = await this.tonConnect.sendTransaction(transaction);

      if (result) {
        // Créer une intention de dépôt dans la base de données
        await this.createDepositIntention(params);

        console.log('TON Connect transaction sent successfully:', result);
        return { success: true };
      } else {
        return { success: false, error: 'Transaction annulée par l\'utilisateur' };
      }

    } catch (error) {
      console.error('Error requesting deposit via TON Connect:', error);
      return { success: false, error: 'Erreur lors de l\'envoi de la transaction' };
    }
  }

  // Créer une intention de dépôt pour le matching automatique
  private async createDepositIntention(params: RequestDepositParams): Promise<void> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Utilisateur non connecté');
      }

      // Utiliser la fonction RPC pour créer l'intention de dépôt
      const { error } = await supabase.rpc('create_deposit_intention', {
        user_uuid: currentUser.id,
        deposit_asset: params.asset,
        expected_amount: parseFloat(params.amount),
        deposit_comment: `TON Connect initiated deposit: ${params.internalId}`
      });

      if (error) {
        console.error('Error creating deposit intention:', error);
        throw error;
      }

      console.log('Deposit intention created successfully');
    } catch (error) {
      console.error('Error creating deposit intention:', error);
      // Ne pas faire échouer la transaction pour cette erreur
    }
  }

  // Obtenir les informations du wallet connecté
  getWalletInfo(): TonConnectWallet | null {
    return this.connectedWallet;
  }

  // Formater l'adresse pour l'affichage
  formatAddress(address: string): string {
    if (address.length <= 12) return address;
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  }
}

export const tonConnectService = new TonConnectService();
export type { TonConnectWallet, RequestDepositParams };