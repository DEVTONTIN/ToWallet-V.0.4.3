import React, { createContext, useContext, useState, useEffect } from 'react';
import WalletService from '@/services/walletService';
import { authService } from '@/services/authService';
import { supabase } from '@/services/supabaseClient';
import { transactionService } from '@/services/transactionService';

// Create a singleton instance
const walletService = new WalletService();

interface Wallet {
  id: string;
  name: string;
  address: string;
  balance: number; // Legacy balance for compatibility
  mnemonic: string[];
  privateKey: string;
  internalId: string; // Identifiant interne à 6 caractères
  createdAt: number;
  // Multi-asset balances (all start at 0 for new users)
  balances: {
    fre: number;
    ton: number;
    usdt: number;
    btc: number;
  };
}

interface WalletContextType {
  activeWallet: Wallet | null;
  isLoading: boolean;
  createWallet: (mnemonic: string[], name?: string) => Promise<void>;
  updateWalletName: (walletId: string, newName: string) => Promise<void>;
  deleteWallet: (walletId: string) => Promise<void>;
  clearAllWallets: () => Promise<void>;
  refreshBalance: (walletId?: string) => Promise<void>;
  refreshAllBalances: () => Promise<void>;
  updateBalanceAfterTransaction: (asset: string, amount: number, isReceived: boolean) => Promise<void>;
  // Nouveau: événement pour notifier les changements de solde
  balanceUpdateTrigger: number;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [activeWallet, setActiveWallet] = useState<Wallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [balanceUpdateTrigger, setBalanceUpdateTrigger] = useState(0);

  useEffect(() => {
    initializeApp();
    
    // Écouter les changements de transactions pour mettre à jour les soldes
    transactionService.addTransactionListener(() => {
      console.log('🔄 Transaction détectée, mise à jour des soldes...');
      refreshBalance();
    });
    
    return () => {
      // Nettoyer l'écouteur lors du démontage
      transactionService.removeTransactionListener(() => {});
    };
  }, []);

  const initializeApp = async () => {
    try {
      console.log('🚀 Initialisation de l\'application...');
      
      // Initialiser l'utilisateur depuis la session Supabase
      const hasSession = await authService.initializeFromSession();
      
      if (hasSession) {
        console.log('✅ Session trouvée, chargement des données utilisateur...');
        await loadWalletFromDatabase();
      } else {
        console.log('ℹ️ Aucune session, chargement des wallets locaux...');
        await loadWalletFromLocal();
      }
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation:', error);
      await loadWalletFromLocal();
    } finally {
      setIsLoading(false);
    }
  };

  const loadWalletFromDatabase = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        console.log('❌ Aucun utilisateur connecté');
        return;
      }

      console.log('🔄 Chargement des données depuis la base de données pour:', currentUser.email);

      const walletInfo = await authService.getWalletInfo(currentUser.id);
      if (walletInfo) {
        console.log('✅ Portefeuille récupéré:', walletInfo.internal_id);
        
        const dbWallet: Wallet = {
          id: walletInfo.id,
          name: walletInfo.name,
          address: walletInfo.address,
          balance: 0,
          mnemonic: [],
          privateKey: '',
          internalId: walletInfo.internal_id,
          createdAt: Date.now(),
          balances: walletInfo.balances
        };
        
        setActiveWallet(dbWallet);
        setBalanceUpdateTrigger(prev => prev + 1);
        
        console.log('✅ Données chargées depuis la DB:', {
          email: currentUser.email,
          internalId: walletInfo.internal_id,
          balances: walletInfo.balances
        });
      } else {
        console.log('ℹ️ Aucun portefeuille trouvé pour cet utilisateur');
        // Pas de portefeuille trouvé - laisser l'état vide
        setActiveWallet(null);
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement depuis la DB:', error);
      // En cas d'erreur, laisser l'état vide plutôt que de charger les wallets locaux
      setActiveWallet(null);
    }
  };

  const loadWalletFromLocal = async () => {
    try {
      console.log('🔄 Chargement des wallets locaux...');
      const savedWallets = await walletService.loadAllWallets();
      
      if (savedWallets.length > 0) {
        const firstWallet = {
          ...wallet,
          balance: 0,
          balances: wallet.balances || {
            fre: 0,
            ton: 0,
            usdt: 0,
            btc: 0
          }
        };
        
        setActiveWallet(savedWallets[0]);
        
        console.log('✅ Wallet local chargé');
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des wallets locaux:', error);
    }
  };

  // Écouter les changements d'état d'authentification Supabase
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 Changement d\'état auth:', event, session?.user?.email);
      
      if (event === 'SIGNED_IN' && session?.user) {
        console.log('✅ Utilisateur connecté, rechargement des données...');
        // Attendre un peu pour que authService soit initialisé
        setTimeout(async () => {
          await loadWalletFromDatabase();
        }, 500);
      } else if (event === 'SIGNED_OUT') {
        console.log('ℹ️ Utilisateur déconnecté, nettoyage de l\'état...');
        setActiveWallet(null);
        authService.clearCurrentUser();
        setBalanceUpdateTrigger(prev => prev + 1);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const createWallet = async (mnemonic: string[], name?: string) => {
    try {
      const walletData = await walletService.createWallet(mnemonic);
      
      const newWallet: Wallet = {
        id: Date.now().toString(),
        name: name || `Wallet ${wallets.length + 1}`,
        name: name || 'Mon Portefeuille',
        address: walletData.address,
        balance: 0,
        mnemonic: walletData.mnemonic,
        privateKey: walletData.privateKey,
        internalId: walletData.internalId,
        createdAt: Date.now(),
        balances: {
          fre: 0,
          ton: 0,
          usdt: 0,
          btc: 0
        }
      };

      setActiveWallet(newWallet);
      
      await walletService.saveAllWallets([newWallet]);
    } catch (error) {
      console.error('Error creating wallet:', error);
      throw error;
    }
  };

  const updateWalletName = async (walletId: string, newName: string) => {
    try {
      if (activeWallet?.id === walletId) {
        const updatedWallet = { ...activeWallet, name: newName };
        setActiveWallet(updatedWallet);
        await walletService.saveAllWallets([updatedWallet]);
      }
    } catch (error) {
      console.error('Error updating wallet name:', error);
      throw error;
    }
  };

  const deleteWallet = async (walletId: string) => {
    try {
      if (activeWallet?.id === walletId) {
        setActiveWallet(null);
        await walletService.clearAllWallets();
      }
    } catch (error) {
      console.error('Error deleting wallet:', error);
      throw error;
    }
  };

  const clearAllWallets = async () => {
    try {
      await walletService.clearAllWallets();
      await supabase.auth.signOut();
      setActiveWallet(null);
      authService.clearCurrentUser();
    } catch (error) {
      console.error('Error clearing wallets:', error);
    }
  };

  const refreshBalance = async (walletId?: string) => {
    try {
      if (!activeWallet) return;

      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        console.log('🔄 Rafraîchissement des soldes depuis la DB...');
        const balances = await authService.getWalletBalances(currentUser.id);
        if (balances) {
          setActiveWallet({ 
            ...activeWallet, 
            balance: 0,
            balances: balances
          });

          setBalanceUpdateTrigger(prev => prev + 1);
          console.log('✅ Soldes mis à jour:', balances);
          return;
        }
      }

      // Fallback pour les utilisateurs non connectés
      setActiveWallet({ 
        ...activeWallet, 
        balance: 0,
        balances: activeWallet.balances || {
          fre: 0,
          ton: 0,
          usdt: 0,
          btc: 0
        }
      });

      setBalanceUpdateTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error refreshing balance:', error);
    }
  };

  const refreshAllBalances = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        const balances = await authService.getWalletBalances(currentUser.id);
        if (balances) {
          setActiveWallet({
            ...wallet,
            ...activeWallet,
            balance: 0,
            balances: balances
          });

          setBalanceUpdateTrigger(prev => prev + 1);
          return;
        }
      }

      setActiveWallet({
        ...activeWallet,
        balance: 0,
        balances: activeWallet?.balances || {
          fre: 0,
          ton: 0,
          usdt: 0,
          btc: 0
        }
      });

      setBalanceUpdateTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error refreshing all balances:', error);
    }
  };

  const updateBalanceAfterTransaction = async (asset: string, amount: number, isReceived: boolean) => {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser || !activeWallet) return;

      console.log('Mise à jour solde après transaction:', { asset, amount, isReceived });

      const balanceChange = isReceived ? amount : -amount;
      const currentBalances = { ...activeWallet.balances };
      
      switch (asset.toUpperCase()) {
        case 'FRE':
          currentBalances.fre = Math.max(0, (currentBalances.fre || 0) + balanceChange);
          break;
        case 'TON':
          currentBalances.ton = Math.max(0, (currentBalances.ton || 0) + balanceChange);
          break;
        case 'USDT':
          currentBalances.usdt = Math.max(0, (currentBalances.usdt || 0) + balanceChange);
          break;
        case 'BTC':
          currentBalances.btc = Math.max(0, (currentBalances.btc || 0) + balanceChange);
          break;
      }

      setActiveWallet({ 
        ...activeWallet, 
        balances: currentBalances
      });

      setBalanceUpdateTrigger(prev => prev + 1);

      // Mettre à jour les soldes dans la base de données
      await authService.updateWalletBalances(currentUser.id, {
        [asset.toLowerCase()]: currentBalances[asset.toLowerCase() as keyof typeof currentBalances]
      });

      // Rafraîchir les soldes depuis la DB pour être sûr
      setTimeout(async () => {
        await refreshBalance();
      }, 500);
      
      console.log('Soldes mis à jour avec succès');
    } catch (error) {
      console.error('Erreur mise à jour solde après transaction:', error);
      await refreshBalance();
    }
  };

  return (
    <WalletContext.Provider
      value={{
        activeWallet,
        isLoading,
        createWallet,
        updateWalletName,
        deleteWallet,
        clearAllWallets,
        refreshBalance,
        refreshAllBalances,
        updateBalanceAfterTransaction,
        balanceUpdateTrigger,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return {
    ...context,
    wallets: context.activeWallet ? [context.activeWallet] : [], // Compatibilité
  };
}

export function useWalletLegacy() {
  const { activeWallet, refreshBalance, clearAllWallets } = useWallet();
  
  return {
    wallet: activeWallet,
    refreshBalance: () => refreshBalance(),
    clearWallet: clearAllWallets,
  };
}

export { WalletProvider as default };