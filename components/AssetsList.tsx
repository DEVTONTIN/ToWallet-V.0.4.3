import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { useWallet } from '@/contexts/WalletContext';
import { usePrice } from '@/contexts/PriceContext';
import { TrendingUp, TrendingDown } from 'lucide-react-native';
import { AssetDetailModal } from './AssetDetailModal';
import { TransactionDetailModal } from './TransactionDetailModal';
import { authService } from '@/services/authService';

interface Asset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  balance: number;
  value: number;
  icon?: string;
  iconUrl?: string;
  apy?: number;
}

interface AssetsListProps {
  onAssetPress?: (asset: Asset) => void;
}

export function AssetsList({ onAssetPress }: AssetsListProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { balanceUpdateTrigger } = useWallet();
  const { prices, formatPrice, formatChange } = usePrice();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);

  useEffect(() => {
    loadAssets();
  }, [prices]);

  useEffect(() => {
    if (balanceUpdateTrigger > 0) {
      console.log('🔄 Rechargement des assets suite à un changement de solde');
      loadAssets();
    }
  }, [balanceUpdateTrigger]);

  const loadAssets = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      
      let balances = { fre: 0, ton: 0, usdt: 0, btc: 0 };
      
      if (currentUser) {
        const userBalances = await authService.getWalletBalances(currentUser.id);
        if (userBalances) {
          balances = userBalances;
        }
      }

      const realTimeAssets: Asset[] = [
        {
          id: 'fre',
          symbol: 'FRE',
          name: 'Franc Numérique',
          price: prices['FRE']?.price_usd || 0.000275,
          change24h: prices['FRE']?.change_24h || 0,
          balance: balances.fre,
          value: balances.fre * (prices['FRE']?.price_usd || 0.000275),
          iconUrl: 'https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816'
        },
        {
          id: 'ton',
          symbol: 'TON',
          name: 'Toncoin',
          price: prices['TON']?.price_usd || 3.00,
          change24h: prices['TON']?.change_24h || 0,
          balance: balances.ton,
          value: balances.ton * (prices['TON']?.price_usd || 3.00),
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png'
        },
        {
          id: 'usdt',
          symbol: 'USDT',
          name: 'Tether USD',
          price: prices['USDT']?.price_usd || 1.00,
          change24h: prices['USDT']?.change_24h || 0,
          balance: balances.usdt,
          value: balances.usdt * (prices['USDT']?.price_usd || 1.00),
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png'
        },
        {
          id: 'btc',
          symbol: 'BTC',
          name: 'Bitcoin',
          price: prices['BTC']?.price_usd || 105000.00,
          change24h: prices['BTC']?.change_24h || 0,
          balance: balances.btc,
          value: balances.btc * (prices['BTC']?.price_usd || 105000.00),
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png'
        }
      ];

      setAssets(realTimeAssets);
    } catch (error) {
      console.error('Erreur lors du chargement des assets:', error);
      
      const fallbackAssets: Asset[] = [
        {
          id: 'fre',
          symbol: 'FRE',
          name: 'Franc Numérique',
          price: 0.000275,
          change24h: 0,
          balance: 0,
          value: 0,
          iconUrl: 'https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816'
        },
        {
          id: 'ton',
          symbol: 'TON',
          name: 'Toncoin',
          price: 3.00,
          change24h: 0,
          balance: 0,
          value: 0,
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png'
        },
        {
          id: 'usdt',
          symbol: 'USDT',
          name: 'Tether USD',
          price: 1.00,
          change24h: 0,
          balance: 0,
          value: 0,
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png'
        },
        {
          id: 'btc',
          symbol: 'BTC',
          name: 'Bitcoin',
          price: 105000.00,
          change24h: 0,
          balance: 0,
          value: 0,
          iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png'
        }
      ];

      setAssets(fallbackAssets);
    }
  };

  const handleAssetPress = (asset: Asset) => {
    setSelectedAsset(asset);
    setModalVisible(true);
    onAssetPress?.(asset);
  };

  const handleOpenTransactionDetail = (transaction: any) => {
    console.log('Opening transaction detail from AssetsList:', transaction);
    setSelectedTransaction(transaction);
    setTransactionModalVisible(true);
  };

  const formatBalance = (balance: number, symbol: string) => {
    if (balance === 0) {
      return '0';
    } else if (balance >= 1000000) {
      return `${(balance / 1000000).toFixed(1)} M`;
    } else if (balance >= 1000) {
      return `${(balance / 1000).toFixed(1)} K`;
    } else if (balance < 0.01) {
      return balance.toFixed(6);
    } else {
      return balance.toLocaleString('en-US', { 
        minimumFractionDigits: 0, 
        maximumFractionDigits: 2 
      });
    }
  };

  const formatValue = (value: number) => {
    if (value === 0) {
      return '$0';
    } else if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  };

  const renderAsset = ({ item }: { item: Asset }) => {
    const isPositive = item.change24h >= 0;
    const ChangeIcon = isPositive ? TrendingUp : TrendingDown;
    const changeColor = isPositive ? theme.colors.success : theme.colors.error;

    return (
      <TouchableOpacity
        style={[styles.assetCard, { backgroundColor: theme.colors.surface }]}
        onPress={() => handleAssetPress(item)}
        activeOpacity={0.85}
        delayPressIn={200}
      >
        {/* Header avec icône, nom et balance */}
        <View style={styles.assetHeader}>
          <View style={styles.leftSection}>
            <View style={styles.assetIconContainer}>
              {item.iconUrl ? (
                <Image
                  source={{ uri: item.iconUrl }}
                  style={styles.assetIcon}
                  resizeMode="contain"
                />
              ) : (
                <View style={[styles.assetIconPlaceholder, { backgroundColor: theme.colors.primary }]}>
                  <Text style={styles.assetIconText}>{item.symbol[0]}</Text>
                </View>
              )}
            </View>
            
            <View style={styles.assetInfo}>
              <Text style={[styles.assetName, { color: theme.colors.text }]}>
                {item.name}
              </Text>
              <View style={styles.priceRow}>
                <Text style={[styles.assetPrice, { color: theme.colors.text }]}>
                  {formatPrice(item.price)}
                </Text>
                <Text style={[styles.priceSeparator, { color: theme.colors.textSecondary }]}>
                  •
                </Text>
                <View style={[styles.changeContainer, { backgroundColor: changeColor + '15' }]}>
                  <ChangeIcon size={10} color={changeColor} />
                  <Text style={[styles.change, { color: changeColor }]}>
                    {formatChange(item.change24h)}
                  </Text>
                </View>
                {item.apy && (
                  <>
                    <Text style={[styles.priceSeparator, { color: theme.colors.textSecondary }]}>
                      •
                    </Text>
                    <View style={[styles.apyContainer, { backgroundColor: theme.colors.success + '15' }]}>
                      <Text style={[styles.apyText, { color: theme.colors.success }]}>
                        APY {item.apy}%
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </View>
          </View>

          {/* Balance à droite */}
          <View style={styles.balanceSection}>
            <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
              {formatBalance(item.balance, item.symbol)} {item.symbol}
            </Text>
            <Text style={[styles.balanceValue, { color: theme.colors.textSecondary }]}>
              ≈ {formatValue(item.value)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Mes Assets
        </Text>
      </View>

      <FlatList
        data={assets}
        renderItem={renderAsset}
        keyExtractor={(item) => item.id}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      />

      {/* Asset Detail Modal */}
      <AssetDetailModal
        visible={modalVisible}
        asset={selectedAsset}
        onClose={() => {
          setModalVisible(false);
          setSelectedAsset(null);
        }}
        onOpenTransactionDetail={handleOpenTransactionDetail}
      />

      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        visible={transactionModalVisible}
        transaction={selectedTransaction}
        onClose={() => {
          setTransactionModalVisible(false);
          setSelectedTransaction(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter-Bold',
  },
  list: {
    gap: 8,
  },
  assetCard: {
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  assetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  assetIconContainer: {
    marginRight: 10,
  },
  assetIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  assetIconPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetIconText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  assetInfo: {
    flex: 1,
  },
  assetName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 3,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  assetPrice: {
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
  },
  priceSeparator: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 2,
  },
  change: {
    fontSize: 11,
    fontFamily: 'Inter-SemiBold',
  },
  apyContainer: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  apyText: {
    fontSize: 11,
    fontFamily: 'Inter-SemiBold',
  },
  balanceSection: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  balanceValue: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
});