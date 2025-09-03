import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

interface WalletData {
  address: string;
  mnemonic: string[];
  privateKey: string;
  internalId: string; // Identifiant interne à 6 caractères
}

interface Wallet {
  id: string;
  name: string;
  address: string;
  balance: number; // Balance principale pour compatibilité
  mnemonic: string[];
  privateKey: string;
  internalId: string; // Identifiant interne à 6 caractères
  createdAt: number;
  // Nouveaux soldes multi-assets (tous commencent à 0)
  balances: {
    fre: number;
    ton: number;
    usdt: number;
    btc: number;
  };
}

class WalletService {
  private readonly WALLETS_KEY = 'tonporta_wallets';
  private readonly ACTIVE_WALLET_KEY = 'tonporta_active_wallet';
  private readonly LEGACY_WALLET_KEY = 'tonporta_wallet'; // For migration
  
  // Générer un identifiant interne unique à 6 caractères
  generateInternalId(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    
    // Premier caractère toujours une lettre
    result += chars.charAt(Math.floor(Math.random() * 26));
    
    // 5 caractères suivants peuvent être lettres ou chiffres
    for (let i = 1; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return result;
  }

  // Valider un identifiant interne
  isValidInternalId(id: string): boolean {
    const regex = /^[A-Z][A-Z0-9]{5}$/;
    return regex.test(id);
  }

  // Vérifier l'unicité d'un identifiant interne (synchronous version)
  isInternalIdUnique(internalId: string, existingWallets: Wallet[], excludeWalletId?: string): boolean {
    return !existingWallets.some(wallet => 
      wallet.internalId === internalId && wallet.id !== excludeWalletId
    );
  }

  // Générer un identifiant interne unique (private synchronous helper)
  private _generateUniqueInternalId(existingWallets: Wallet[]): string {
    let internalId: string;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 100;

    do {
      internalId = this.generateInternalId();
      isUnique = this.isInternalIdUnique(internalId, existingWallets);
      attempts++;
    } while (!isUnique && attempts < maxAttempts);

    if (!isUnique) {
      throw new Error('Unable to generate unique internal ID');
    }

    return internalId;
  }

  // Générer un identifiant interne unique (public async version)
  async generateUniqueInternalId(): Promise<string> {
    const existingWallets = await this.loadAllWallets();
    return this._generateUniqueInternalId(existingWallets);
  }
  
  // Generate a 24-word mnemonic phrase
  async generateSeedPhrase(): Promise<string[]> {
    // In a real implementation, use a proper BIP39 library
    const words = [
      'abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract',
      'absurd', 'abuse', 'access', 'accident', 'account', 'accuse', 'achieve', 'acid',
      'acoustic', 'acquire', 'across', 'act', 'action', 'actor', 'actress', 'actual',
      'adapt', 'add', 'addict', 'address', 'adjust', 'admit', 'adult', 'advance',
      'advice', 'aerobic', 'affair', 'afford', 'afraid', 'again', 'age', 'agent',
      'agree', 'ahead', 'aim', 'air', 'airport', 'aisle', 'alarm', 'album',
      'alcohol', 'alert', 'alien', 'all', 'alley', 'allow', 'almost', 'alone',
      'alpha', 'already', 'also', 'alter', 'always', 'amateur', 'amazing', 'among',
      'amount', 'amused', 'analyst', 'anchor', 'ancient', 'anger', 'angle', 'angry',
      'animal', 'ankle', 'announce', 'annual', 'another', 'answer', 'antenna', 'antique'
    ];
    
    // Generate 24 random words
    const seedPhrase = [];
    for (let i = 0; i < 24; i++) {
      const randomIndex = Math.floor(Math.random() * words.length);
      seedPhrase.push(words[randomIndex]);
    }
    
    return seedPhrase;
  }

  // Create wallet from mnemonic with zero balances
  async createWallet(mnemonic: string[]): Promise<WalletData> {
    // In a real implementation, derive keys from mnemonic using proper cryptography
    const mnemonicString = mnemonic.join(' ');
    
    // Generate a mock TON address (real implementation would use ton-crypto)
    const address = this.generateTonAddress();
    
    // Generate a mock private key
    const privateKey = this.generatePrivateKey(mnemonicString);
    
    // Generate unique internal ID
    const existingWallets = await this.loadAllWallets();
    const internalId = this._generateUniqueInternalId(existingWallets);
    
    return {
      address,
      mnemonic,
      privateKey,
      internalId
    };
  }

  // Save all wallets securely to device
  async saveAllWallets(wallets: Wallet[]): Promise<void> {
    const walletsData = JSON.stringify(wallets);
    
    if (Platform.OS === 'web') {
      localStorage.setItem(this.WALLETS_KEY, walletsData);
    } else {
      await SecureStore.setItemAsync(this.WALLETS_KEY, walletsData);
    }
  }

  // Load all wallets from secure storage
  async loadAllWallets(): Promise<Wallet[]> {
    try {
      let walletsData: string | null = null;
      
      if (Platform.OS === 'web') {
        walletsData = localStorage.getItem(this.WALLETS_KEY);
      } else {
        walletsData = await SecureStore.getItemAsync(this.WALLETS_KEY);
      }
      
      if (walletsData) {
        const wallets = JSON.parse(walletsData);
        
        // Migration: Add internal IDs and balances to existing wallets if missing
        let needsUpdate = false;
        for (const wallet of wallets) {
          if (!wallet.internalId) {
            wallet.internalId = this._generateUniqueInternalId(wallets);
            needsUpdate = true;
          }
          
          // Migration: Add multi-asset balances if missing (all start at 0)
          if (!wallet.balances) {
            wallet.balances = {
              fre: 0,
              ton: 0,
              usdt: 0,
              btc: 0
            };
            needsUpdate = true;
          }
        }
        
        if (needsUpdate) {
          await this.saveAllWallets(wallets);
        }
        
        return wallets;
      }
      
      // Check for legacy wallet and migrate
      const legacyWallet = await this.loadLegacyWallet();
      if (legacyWallet) {
        const migratedWallet: Wallet = {
          id: '1',
          name: 'Wallet 1',
          address: legacyWallet.address,
          balance: 0, // Legacy balance starts at 0
          mnemonic: legacyWallet.mnemonic,
          privateKey: legacyWallet.privateKey,
          internalId: legacyWallet.internalId || this._generateUniqueInternalId([]),
          createdAt: Date.now(),
          balances: {
            fre: 0,
            ton: 0,
            usdt: 0,
            btc: 0
          }
        };
        
        await this.saveAllWallets([migratedWallet]);
        await this.setActiveWalletId('1');
        await this.clearLegacyWallet();
        
        return [migratedWallet];
      }
      
    } catch (error) {
      console.error('Error loading wallets:', error);
    }
    
    return [];
  }

  // Set active wallet ID
  async setActiveWalletId(walletId: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(this.ACTIVE_WALLET_KEY, walletId);
    } else {
      await SecureStore.setItemAsync(this.ACTIVE_WALLET_KEY, walletId);
    }
  }

  // Get active wallet ID
  async getActiveWalletId(): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return localStorage.getItem(this.ACTIVE_WALLET_KEY);
      } else {
        return await SecureStore.getItemAsync(this.ACTIVE_WALLET_KEY);
      }
    } catch (error) {
      console.error('Error getting active wallet ID:', error);
      return null;
    }
  }

  // Clear all wallets from storage
  async clearAllWallets(): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(this.WALLETS_KEY);
      localStorage.removeItem(this.ACTIVE_WALLET_KEY);
    } else {
      await SecureStore.deleteItemAsync(this.WALLETS_KEY);
      await SecureStore.deleteItemAsync(this.ACTIVE_WALLET_KEY);
    }
  }

  // Legacy methods for backward compatibility
  async saveWallet(wallet: any): Promise<void> {
    // Convert legacy wallet to new format with zero balances
    const existingWallets = await this.loadAllWallets();
    const newWallet: Wallet = {
      id: '1',
      name: 'Wallet 1',
      address: wallet.address,
      balance: 0, // Always start with 0 balance
      mnemonic: wallet.mnemonic,
      privateKey: wallet.privateKey,
      internalId: wallet.internalId || this._generateUniqueInternalId(existingWallets),
      createdAt: Date.now(),
      balances: {
        fre: 0,
        ton: 0,
        usdt: 0,
        btc: 0
      }
    };
    
    await this.saveAllWallets([newWallet]);
    await this.setActiveWalletId('1');
  }

  async loadWallet(): Promise<any> {
    const wallets = await this.loadAllWallets();
    const activeWalletId = await this.getActiveWalletId();
    
    if (wallets.length > 0) {
      const activeWallet = wallets.find(w => w.id === activeWalletId) || wallets[0];
      return {
        address: activeWallet.address,
        mnemonic: activeWallet.mnemonic,
        privateKey: activeWallet.privateKey,
        internalId: activeWallet.internalId,
        balance: 0, // Always return 0 for new wallets
        balances: activeWallet.balances || {
          fre: 0,
          ton: 0,
          usdt: 0,
          btc: 0
        }
      };
    }
    
    return null;
  }

  async clearWallet(): Promise<void> {
    await this.clearAllWallets();
  }

  // Private methods for legacy migration
  private async loadLegacyWallet(): Promise<WalletData | null> {
    try {
      let walletData: string | null = null;
      
      if (Platform.OS === 'web') {
        walletData = localStorage.getItem(this.LEGACY_WALLET_KEY);
      } else {
        walletData = await SecureStore.getItemAsync(this.LEGACY_WALLET_KEY);
      }
      
      if (walletData) {
        const wallet = JSON.parse(walletData);
        // Add internal ID if missing
        if (!wallet.internalId) {
          wallet.internalId = this._generateUniqueInternalId([]);
        }
        return wallet;
      }
    } catch (error) {
      console.error('Error loading legacy wallet:', error);
    }
    
    return null;
  }

  private async clearLegacyWallet(): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(this.LEGACY_WALLET_KEY);
    } else {
      await SecureStore.deleteItemAsync(this.LEGACY_WALLET_KEY);
    }
  }

  // Validate mnemonic phrase
  validateMnemonic(mnemonic: string[]): boolean {
    return mnemonic.length === 24 && mnemonic.every(word => word.length > 0);
  }

  // Generate mock TON address
  private generateTonAddress(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = 'EQ';
    for (let i = 0; i < 46; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Generate mock private key
  private generatePrivateKey(seed: string): string {
    const chars = 'abcdef0123456789';
    let result = '';
    for (let i = 0; i < 64; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

// Export the class as default and create a singleton instance
export default WalletService;
export const walletService = new WalletService();