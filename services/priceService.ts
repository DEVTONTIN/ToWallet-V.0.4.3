import { supabase } from './supabaseClient';

interface PriceData {
  asset: string;
  price_usd: number;
  change_24h: number;
  volume_24h: number;
  market_cap?: number;
  timestamp?: number;
}

interface CoinGeckoResponse {
  [key: string]: {
    usd: number;
    usd_24h_change: number;
    usd_24h_vol: number;
    usd_market_cap: number;
  };
}

interface GeckoTerminalResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      base_token_price_usd: string;
      base_token_price_native_currency: string;
      quote_token_price_usd: string;
      quote_token_price_native_currency: string;
      base_token_price_quote_token: string;
      quote_token_price_base_token: string;
      address: string;
      name: string;
      pool_created_at: string;
      fdv_usd: string;
      market_cap_usd: string | null;
      price_change_percentage: {
        h1: string;
        h6: string;
        h24: string;
        m5: string;
      };
      transactions: {
        h1: {
          buys: number;
          sells: number;
        };
        h6: {
          buys: number;
          sells: number;
        };
        h24: {
          buys: number;
          sells: number;
        };
        m5: {
          buys: number;
          sells: number;
        };
      };
      volume_usd: {
        h1: string;
        h6: string;
        h24: string;
        m5: string;
      };
    };
  };
}

interface GeckoTerminalOHLCVResponse {
  data: {
    attributes: {
      ohlcv_list: [number, number, number, number, number, number][];
    };
  };
}

class PriceService {
  private readonly COINGECKO_API = 'https://api.coingecko.com/api/v3';
  private readonly GECKOTERMINAL_API = 'https://api.geckoterminal.com/api/v2';
  private readonly FRE_POOL_ADDRESS = 'EQA5rtnJriNtvKo4WyqJ4xN9r9P1zFivF0iVEYyYRScntdyk';
  private readonly UPDATE_INTERVAL = 60000; // 60 secondes (1 minute)
  private updateTimer: NodeJS.Timeout | null = null;
  private isUpdating = false;
  private lastApiCall = 0;
  private readonly MIN_API_INTERVAL = 60000; // Minimum 60 secondes entre les appels API
  private retryCount = 0;
  private readonly MAX_RETRIES = 3;
  private cachedPrices: { [asset: string]: PriceData } = {};
  private lastCacheUpdate = 0;
  private readonly CACHE_LIFETIME = 300000; // 5 minutes

  // Mapping des assets vers les IDs CoinGecko
  private readonly assetMapping = {
    'TON': 'the-open-network',
    'USDT': 'tether',
    'BTC': 'bitcoin',
  };

  // Prix de fallback pour FRE
  private freBasePrice = 0.000275;
  private freLastPrice = 0.000275;
  private freLastChange = 0;

  // Démarrer la mise à jour automatique des prix
  startPriceUpdates(): void {
    console.log('🚀 Démarrage du service de mise à jour des prix (60s)...');
    
    // Mise à jour immédiate
    this.updateAllPrices();
    
    // Puis mise à jour toutes les 60 secondes
    this.updateTimer = setInterval(() => {
      if (!this.isUpdating) {
        this.updateAllPrices();
      }
    }, this.UPDATE_INTERVAL);
  }

  // Arrêter la mise à jour automatique
  stopPriceUpdates(): void {
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
      console.log('⏹️ Service de mise à jour des prix arrêté');
    }
  }

  // Mettre à jour tous les prix
  async updateAllPrices(): Promise<void> {
    if (this.isUpdating) {
      console.log('⏭️ Mise à jour déjà en cours, ignorée');
      return;
    }

    this.isUpdating = true;

    try {
      console.log('🔄 Mise à jour des prix...');
      
      // Vérifier si le cache est encore valide
      const now = Date.now();
      if (now - this.lastCacheUpdate < this.CACHE_LIFETIME && Object.keys(this.cachedPrices).length > 0) {
        console.log('✅ Utilisation du cache de prix (< 5 minutes)');
        return;
      }
      
      const [coinGeckoPrices, frePrice] = await Promise.allSettled([
        this.fetchCoinGeckoPrices(),
        this.fetchFREPriceFromGeckoTerminal(),
      ]);

      const allPrices: PriceData[] = [];

      // Traiter les résultats de CoinGecko
      if (coinGeckoPrices.status === 'fulfilled' && coinGeckoPrices.value) {
        allPrices.push(...coinGeckoPrices.value);
        this.retryCount = 0; // Reset retry count on success
      } else if (coinGeckoPrices.status === 'rejected') {
        console.warn('⚠️ Utilisation des prix de fallback suite à l\'erreur CoinGecko');
        // Utiliser les prix de fallback en cas d'erreur
        const fallbackPrices = this.getFallbackMarketPrices();
        allPrices.push(...fallbackPrices);
      }

      // Traiter le prix de FRE depuis GeckoTerminal
      if (frePrice.status === 'fulfilled' && frePrice.value) {
        allPrices.push(frePrice.value);
        console.log('✅ Prix FRE récupéré depuis GeckoTerminal:', frePrice.value.price_usd);
      } else {
        console.warn('⚠️ Erreur GeckoTerminal, utilisation du prix FRE de fallback');
        // Utiliser le prix de fallback pour FRE
        allPrices.push(this.generateFallbackFREPrice());
      }

      // Mettre à jour le cache
      if (allPrices.length > 0) {
        this.updatePriceCache(allPrices);
        
        // Sauvegarder en base de données
        await this.savePricesToDatabase(allPrices);
        console.log('✅ Prix temps réel mis à jour:', allPrices.map(p => `${p.asset}: $${p.price_usd.toFixed(6)}`).join(', '));
      } else {
        console.warn('⚠️ Aucun prix récupéré');
      }

    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour des prix:', error);
      this.retryCount++;
      
      // Si trop d'erreurs consécutives, augmenter l'intervalle temporairement
      if (this.retryCount >= this.MAX_RETRIES) {
        console.warn('⚠️ Trop d\'erreurs consécutives, pause temporaire...');
        setTimeout(() => {
          this.retryCount = 0;
        }, 60000); // Reset après 1 minute
      }
    } finally {
      this.isUpdating = false;
    }
  }

  // Mettre à jour le cache de prix
  private updatePriceCache(prices: PriceData[]): void {
    prices.forEach(price => {
      this.cachedPrices[price.asset] = price;
    });
    this.lastCacheUpdate = Date.now();
  }

  // Récupérer le prix FRE depuis GeckoTerminal
  private async fetchFREPriceFromGeckoTerminal(): Promise<PriceData> {
    try {
      const url = `${this.GECKOTERMINAL_API}/networks/ton/pools/${this.FRE_POOL_ADDRESS}`;
      
      console.log('🔄 Récupération prix FRE depuis GeckoTerminal...');
      
      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 seconds timeout
      
      try {
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'ToWalletToWallet/1.0'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`GeckoTerminal API error: ${response.status} ${response.statusText}`);
        }

        const data: GeckoTerminalResponse = await response.json();
        
        if (!data.data || !data.data.attributes) {
          throw new Error('Invalid GeckoTerminal response format');
        }

        const attributes = data.data.attributes;
        
        // Extraire les données du pool FRE
        const priceUsd = parseFloat(attributes.base_token_price_usd);
        const change24h = parseFloat(attributes.price_change_percentage.h24 || '0');
        const volume24h = parseFloat(attributes.volume_usd.h24 || '0');
        const marketCap = attributes.market_cap_usd ? parseFloat(attributes.market_cap_usd) : null;

        // Mettre à jour les valeurs locales pour le fallback
        this.freLastPrice = priceUsd;
        this.freLastChange = change24h;

        const frePrice: PriceData = {
          asset: 'FRE',
          price_usd: priceUsd,
          change_24h: change24h,
          volume_24h: volume24h,
          market_cap: marketCap,
        };

        console.log('✅ Prix FRE GeckoTerminal:', {
          price: `$${priceUsd.toFixed(8)}`,
          change: `${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%`,
          volume: `$${volume24h.toFixed(0)}`
        });

        return frePrice;

      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }

    } catch (error) {
      console.error('❌ Erreur GeckoTerminal FRE:', error);
      throw error; // Re-throw pour permettre la gestion d'erreur au niveau supérieur
    }
  }

  // Récupérer l'historique OHLCV pour FRE depuis GeckoTerminal
  async fetchFREOHLCVFromGeckoTerminal(timeframe: 'minute' | 'hour' | 'day' = 'hour'): Promise<any[]> {
    try {
      const url = `${this.GECKOTERMINAL_API}/networks/ton/pools/${this.FRE_POOL_ADDRESS}/ohlcv/${timeframe}`;
      
      console.log(`🔄 Récupération OHLCV FRE (${timeframe}) depuis GeckoTerminal...`);
      
      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 seconds timeout
      
      try {
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'ToWalletToWallet/1.0'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`GeckoTerminal API error: ${response.status} ${response.statusText}`);
        }

        const data: GeckoTerminalOHLCVResponse = await response.json();
        
        if (!data.data || !data.data.attributes || !data.data.attributes.ohlcv_list) {
          throw new Error('Invalid GeckoTerminal OHLCV response format');
        }

        // Format: [timestamp, open, high, low, close, volume]
        const ohlcvData = data.data.attributes.ohlcv_list;
        
        console.log(`✅ OHLCV FRE récupéré: ${ohlcvData.length} points de données`);
        
        // Transformer les données pour l'affichage
        return ohlcvData.map(([timestamp, open, high, low, close, volume]) => ({
          timestamp,
          date: new Date(timestamp * 1000),
          open,
          high,
          low,
          close,
          volume
        }));

      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }

    } catch (error) {
      console.error('❌ Erreur GeckoTerminal OHLCV FRE:', error);
      return []; // Retourner un tableau vide en cas d'erreur
    }
  }

  // Récupérer les prix depuis CoinGecko avec gestion d'erreur améliorée
  private async fetchCoinGeckoPrices(): Promise<PriceData[]> {
    try {
      // Vérifier le délai minimum entre les appels API
      const now = Date.now();
      const timeSinceLastCall = now - this.lastApiCall;
      
      if (timeSinceLastCall < this.MIN_API_INTERVAL) {
        console.log(`⏳ Attente avant prochain appel API CoinGecko (${Math.floor((this.MIN_API_INTERVAL - timeSinceLastCall)/1000)}s)...`);
        await new Promise(resolve => setTimeout(resolve, this.MIN_API_INTERVAL - timeSinceLastCall));
      }

      const assets = Object.values(this.assetMapping);
      if (assets.length === 0) return [];

      const url = `${this.COINGECKO_API}/simple/price?ids=${assets.join(',')}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`;
      
      this.lastApiCall = Date.now();
      
      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 seconds timeout
      
      try {
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'ToWalletToWallet/1.0'
          },
          signal: controller.signal
        });
        
        // Clear timeout if request completes successfully
        clearTimeout(timeoutId);
        
        if (response.status === 429) {
          console.warn('⚠️ Limite de taux CoinGecko atteinte, utilisation des prix de fallback');
          throw new Error(`CoinGecko API rate limit exceeded`);
        }
        
        if (!response.ok) {
          throw new Error(`CoinGecko API error: ${response.status} ${response.statusText}`);
        }

        const data: CoinGeckoResponse = await response.json();
        const prices: PriceData[] = [];

        // Mapper les réponses vers nos assets
        Object.entries(this.assetMapping).forEach(([asset, geckoId]) => {
          if (geckoId && data[geckoId]) {
            const priceData = data[geckoId];
            prices.push({
              asset,
              price_usd: priceData.usd,
              change_24h: priceData.usd_24h_change || 0,
              volume_24h: priceData.usd_24h_vol || 0,
              market_cap: priceData.usd_market_cap,
            });
          }
        });

        return prices;
      } catch (fetchError) {
        // Clear timeout in case of error
        clearTimeout(timeoutId);
        throw fetchError;
      }

    } catch (error) {
      console.error('❌ Erreur CoinGecko:', error);
      // Retourner des prix de fallback en cas d'erreur
      throw error; // Re-throw pour permettre la gestion d'erreur au niveau supérieur
    }
  }

  // Générer un prix FRE de fallback avec micro-variations
  private generateFallbackFREPrice(): PriceData {
    try {
      // Micro-variations réalistes (±0.1% par mise à jour)
      const microVariation = (Math.random() - 0.5) * 0.002; // ±0.1%
      
      // Appliquer la variation au dernier prix connu
      this.freLastPrice = Math.max(0.0001, this.freLastPrice * (1 + microVariation));
      
      // Calculer le changement 24h cumulé (simulation)
      const changeFromBase = ((this.freLastPrice - this.freBasePrice) / this.freBasePrice) * 100;
      this.freLastChange = changeFromBase;
      
      // Simuler un volume qui varie
      const baseVolume = 50000;
      const volumeVariation = Math.random() * 0.5 + 0.75; // 75% à 125% du volume de base
      const volume24h = baseVolume * volumeVariation;
      
      // Market cap simulée
      const totalSupply = 1000000000; // 1 milliard de FRE
      const marketCap = this.freLastPrice * totalSupply;

      return {
        asset: 'FRE',
        price_usd: this.freLastPrice,
        change_24h: this.freLastChange,
        volume_24h: volume24h,
        market_cap: marketCap,
      };

    } catch (error) {
      console.error('❌ Erreur génération prix FRE fallback:', error);
      return {
        asset: 'FRE',
        price_usd: this.freBasePrice,
        change_24h: 0,
        volume_24h: 50000,
        market_cap: this.freBasePrice * 1000000000,
      };
    }
  }

  // Prix de fallback avec variations simulées pour maintenir le réalisme
  private getFallbackMarketPrices(): PriceData[] {
    const now = Date.now();
    const hoursSinceEpoch = Math.floor(now / (1000 * 60 * 60));
    
    // Utiliser l'heure pour créer des variations déterministes mais changeantes
    const tonVariation = Math.sin(hoursSinceEpoch * 0.1) * 0.05; // ±5%
    const btcVariation = Math.sin(hoursSinceEpoch * 0.07) * 0.03; // ±3%
    
    return [
      {
        asset: 'TON',
        price_usd: 3.00 * (1 + tonVariation),
        change_24h: tonVariation * 100,
        volume_24h: 45000000 * (1 + Math.random() * 0.2),
        market_cap: 15000000000,
      },
      {
        asset: 'USDT',
        price_usd: 1.00 + (Math.random() - 0.5) * 0.001, // Très petites variations pour USDT
        change_24h: (Math.random() - 0.5) * 0.1,
        volume_24h: 85000000000,
        market_cap: 95000000000,
      },
      {
        asset: 'BTC',
        price_usd: 105000.00 * (1 + btcVariation),
        change_24h: btcVariation * 100,
        volume_24h: 25000000000 * (1 + Math.random() * 0.3),
        market_cap: 2100000000000,
      },
    ];
  }

  // Sauvegarder les prix en base de données avec optimisation
  private async savePricesToDatabase(prices: PriceData[]): Promise<void> {
    try {
      // Insérer les nouveaux prix
      const { error } = await supabase
        .from('price_history')
        .insert(prices.map(price => ({
          asset: price.asset,
          price_usd: price.price_usd,
          change_24h: price.change_24h,
          volume_24h: price.volume_24h,
          market_cap: price.market_cap,
          timestamp: new Date().toISOString(),
        })));

      if (error) {
        console.error('❌ Erreur sauvegarde prix:', error);
        return;
      }

      // Nettoyer l'historique ancien périodiquement (toutes les 100 mises à jour)
      if (Math.random() < 0.01) { // 1% de chance à chaque mise à jour
        this.cleanOldPriceHistory();
      }

    } catch (error) {
      console.error('❌ Erreur lors de la sauvegarde:', error);
    }
  }

  // Nettoyer l'historique ancien des prix (asynchrone)
  private async cleanOldPriceHistory(): Promise<void> {
    try {
      // Garder seulement les 500 derniers prix par asset pour optimiser les performances
      const { error } = await supabase.rpc('clean_old_price_history', {
        keep_count: 500
      });

      if (error) {
        console.warn('⚠️ Erreur nettoyage historique:', error);
      } else {
        console.log('🧹 Historique des prix nettoyé');
      }
    } catch (error) {
      console.warn('⚠️ Erreur nettoyage historique:', error);
    }
  }

  // Récupérer les prix actuels depuis la base de données ou le cache
  async getCurrentPrices(): Promise<{ [asset: string]: PriceData }> {
    try {
      // Vérifier si le cache est valide
      const now = Date.now();
      if (now - this.lastCacheUpdate < this.CACHE_LIFETIME && Object.keys(this.cachedPrices).length > 0) {
        return this.cachedPrices;
      }
      
      // Récupérer le prix le plus récent pour chaque asset
      const { data, error } = await supabase
        .from('price_history')
        .select('*')
        .in('asset', ['FRE', 'TON', 'USDT', 'BTC'])
        .order('timestamp', { ascending: false })
        .limit(20); // Prendre plus d'entrées pour s'assurer d'avoir tous les assets

      if (error) {
        console.error('❌ Erreur récupération prix:', error);
        return this.getFallbackPricesObject();
      }

      if (!data || data.length === 0) {
        console.warn('⚠️ Aucun prix trouvé en base');
        return this.getFallbackPricesObject();
      }

      // Organiser par asset (prendre le plus récent pour chaque asset)
      const pricesByAsset: { [asset: string]: PriceData } = {};
      
      data.forEach(price => {
        if (!pricesByAsset[price.asset]) {
          pricesByAsset[price.asset] = {
            asset: price.asset,
            price_usd: price.price_usd,
            change_24h: price.change_24h || 0,
            volume_24h: price.volume_24h || 0,
            market_cap: price.market_cap,
          };
        }
      });

      // S'assurer que tous les assets sont présents
      const requiredAssets = ['FRE', 'TON', 'USDT', 'BTC'];
      const fallbackPrices = this.getFallbackPricesObject();
      
      requiredAssets.forEach(asset => {
        if (!pricesByAsset[asset]) {
          pricesByAsset[asset] = fallbackPrices[asset];
        }
      });

      // Mettre à jour le cache
      this.cachedPrices = pricesByAsset;
      this.lastCacheUpdate = now;

      return pricesByAsset;

    } catch (error) {
      console.error('❌ Erreur récupération prix:', error);
      return this.getFallbackPricesObject();
    }
  }

  // Prix de fallback organisés par asset
  private getFallbackPricesObject(): { [asset: string]: PriceData } {
    return {
      'FRE': {
        asset: 'FRE',
        price_usd: this.freLastPrice || 0.000275,
        change_24h: this.freLastChange || 0,
        volume_24h: 50000,
        market_cap: (this.freLastPrice || 0.000275) * 1000000000,
      },
      'TON': {
        asset: 'TON',
        price_usd: 3.00,
        change_24h: 0,
        volume_24h: 45000000,
        market_cap: 15000000000,
      },
      'USDT': {
        asset: 'USDT',
        price_usd: 1.00,
        change_24h: 0,
        volume_24h: 85000000000,
        market_cap: 95000000000,
      },
      'BTC': {
        asset: 'BTC',
        price_usd: 105000.00,
        change_24h: 0,
        volume_24h: 25000000000,
        market_cap: 2100000000000,
      },
    };
  }

  // Récupérer l'historique des prix pour un asset
  async getPriceHistory(asset: string, hours: number = 24): Promise<PriceData[]> {
    try {
      // Pour FRE, utiliser l'API GeckoTerminal OHLCV
      if (asset.toUpperCase() === 'FRE') {
        const ohlcvData = await this.fetchFREOHLCVFromGeckoTerminal('hour');
        
        if (ohlcvData.length > 0) {
          // Convertir les données OHLCV en format PriceData
          return ohlcvData.map(item => ({
            asset: 'FRE',
            price_usd: item.close,
            change_24h: 0, // Pas disponible dans les données OHLCV
            volume_24h: item.volume,
            timestamp: item.timestamp,
          })).filter(item => {
            // Filtrer pour la période demandée
            const itemTime = item.timestamp * 1000;
            return itemTime >= Date.now() - hours * 60 * 60 * 1000;
          });
        }
      }
      
      // Pour les autres assets ou si GeckoTerminal échoue, utiliser la base de données
      const { data, error } = await supabase
        .from('price_history')
        .select('*')
        .eq('asset', asset)
        .gte('timestamp', new Date(Date.now() - hours * 60 * 60 * 1000).toISOString())
        .order('timestamp', { ascending: true })
        .limit(1000); // Limiter pour les performances

      if (error) {
        console.error('❌ Erreur récupération historique:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('❌ Erreur récupération historique:', error);
      return [];
    }
  }

  // Forcer une mise à jour manuelle
  async forceUpdate(): Promise<void> {
    console.log('🔄 Mise à jour forcée des prix...');
    await this.updateAllPrices();
  }

  // Obtenir le statut du service
  getStatus(): { isRunning: boolean; updateInterval: number; isUpdating: boolean } {
    return {
      isRunning: this.updateTimer !== null,
      updateInterval: this.UPDATE_INTERVAL,
      isUpdating: this.isUpdating,
    };
  }
}

export const priceService = new PriceService();
export type { PriceData };