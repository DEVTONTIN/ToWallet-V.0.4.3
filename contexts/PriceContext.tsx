import React, { createContext, useContext, useState, useEffect } from 'react';
import { priceService, type PriceData } from '@/services/priceService';

interface PriceContextType {
  prices: { [asset: string]: PriceData };
  isLoading: boolean;
  lastUpdate: Date | null;
  refreshPrices: () => Promise<void>;
  getPriceForAsset: (asset: string) => PriceData | null;
  formatPrice: (price: number) => string;
  formatChange: (change: number) => string;
  isRealTime: boolean;
}

const PriceContext = createContext<PriceContextType | undefined>(undefined);

export function PriceProvider({ children }: { children: React.ReactNode }) {
  const [prices, setPrices] = useState<{ [asset: string]: PriceData }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isRealTime, setIsRealTime] = useState(false);

  useEffect(() => {
    initializePrices();
    
    // Démarrer le service de mise à jour automatique en temps réel
    priceService.startPriceUpdates();
    
    // Écouter les mises à jour en temps réel toutes les 5 secondes
    const interval = setInterval(async () => {
      await loadCurrentPrices();
    }, 5000); // Synchronisé avec le service (5 secondes)

    return () => {
      clearInterval(interval);
      priceService.stopPriceUpdates();
      setIsRealTime(false);
    };
  }, []);

  const initializePrices = async () => {
    try {
      setIsLoading(true);
      console.log('🚀 Initialisation des prix en temps réel...');
      
      // Charger les prix actuels
      await loadCurrentPrices();
      
      // Forcer une mise à jour immédiate si nécessaire
      if (Object.keys(prices).length === 0) {
        await priceService.forceUpdate();
        await loadCurrentPrices();
      }
    } catch (error) {
      console.error('❌ Erreur initialisation prix:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadCurrentPrices = async () => {
    try {
      const currentPrices = await priceService.getCurrentPrices();
      setPrices(currentPrices);
      setLastUpdate(new Date());
      setIsRealTime(true);
      
      // Log détaillé des prix pour le debug
      const priceLog = Object.entries(currentPrices)
        .map(([asset, data]) => `${asset}: $${data.price_usd.toFixed(6)} (${data.change_24h >= 0 ? '+' : ''}${data.change_24h.toFixed(2)}%)`)
        .join(', ');
      
      console.log('📊 Prix temps réel:', priceLog);
    } catch (error) {
      console.error('❌ Erreur chargement prix:', error);
      setIsRealTime(false);
    }
  };

  const refreshPrices = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Rafraîchissement manuel des prix...');
      
      await priceService.forceUpdate();
      await loadCurrentPrices();
      
      console.log('✅ Prix rafraîchis manuellement');
    } catch (error) {
      console.error('❌ Erreur rafraîchissement prix:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getPriceForAsset = (asset: string): PriceData | null => {
    return prices[asset.toUpperCase()] || null;
  };

  const formatPrice = (price: number): string => {
    if (price < 0.000001) {
      return `$${price.toFixed(8)}`;
    } else if (price < 0.01) {
      return `$${price.toFixed(6)}`;
    } else if (price < 1) {
      return `$${price.toFixed(4)}`;
    } else if (price < 100) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toLocaleString('en-US', { 
        minimumFractionDigits: 0, 
        maximumFractionDigits: 0 
      })}`;
    }
  };

  const formatChange = (change: number): string => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
  };

  return (
    <PriceContext.Provider
      value={{
        prices,
        isLoading,
        lastUpdate,
        refreshPrices,
        getPriceForAsset,
        formatPrice,
        formatChange,
        isRealTime,
      }}
    >
      {children}
    </PriceContext.Provider>
  );
}

export function usePrice() {
  const context = useContext(PriceContext);
  if (context === undefined) {
    throw new Error('usePrice must be used within a PriceProvider');
  }
  return context;
}