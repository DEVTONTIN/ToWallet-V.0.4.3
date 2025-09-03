import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  FlatList,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePrice } from '@/contexts/PriceContext';
import { TransactionDetailModal } from './TransactionDetailModal';
import { GeckoTerminalChart } from './GeckoTerminalChart';
import { transactionService, type FormattedTransaction } from '@/services/transactionService';
import { X, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft, Calendar, DollarSign, Activity, ChartBar as BarChart3, Hash } from 'lucide-react-native';

const { width: screenWidth } = Dimensions.get('window');

interface Asset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  balance: number;
  value: number;
  iconUrl?: string;
}

interface AssetDetailModalProps {
  visible: boolean;
  asset: Asset | null;
  onClose: () => void;
  onOpenTransactionDetail?: (transaction: any) => void;
}

export function AssetDetailModal({ visible, asset, onClose, onOpenTransactionDetail }: AssetDetailModalProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { formatPrice, formatChange } = usePrice();
  const [transactions, setTransactions] = useState<FormattedTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showChart, setShowChart] = useState(true);

  useEffect(() => {
    if (visible && asset) {
      loadAssetData();
    }
  }, [visible, asset]);

  const loadAssetData = async () => {
    if (!asset) return;
    
    setIsLoading(true);
    
    try {
      // Charger les vraies transactions de l'utilisateur
      const userTransactions = await transactionService.getUserTransactions();
      
      // Filtrer les transactions pour cet asset
      const assetTransactions = userTransactions.filter(tx => 
        tx.asset.toUpperCase() === asset.symbol.toUpperCase()
      );
      
      console.log('Transactions pour', asset.symbol, ':', assetTransactions);
      setTransactions(assetTransactions);
    } catch (error) {
      console.error('Erreur chargement données asset:', error);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Calculer la valeur USD en fonction de l'asset
  const calculateUsdValue = (amount: number, asset: string): string => {
    const assetPrices = {
      'FRE': 0.000275,
      'TON': 3.00,
      'USDT': 1.00,
      'BTC': 105000.00
    };
    
    const assetSymbol = asset || 'FRE';
    const price = assetPrices[assetSymbol as keyof typeof assetPrices] || 0;
    const usdValue = amount * price;
    
    // Formater la valeur USD en fonction de l'asset
    if (assetSymbol === 'BTC') {
      return `$${usdValue.toFixed(2)}`;
    } else if (assetSymbol === 'TON') {
      return `$${usdValue.toFixed(2)}`;
    } else if (assetSymbol === 'USDT') {
      return `$${usdValue.toFixed(2)}`;
    } else if (assetSymbol === 'FRE') {
      return `$${usdValue.toFixed(4)}`;
    }
    
    return `$${usdValue.toFixed(2)}`;
  };

  const getStatusIcon = () => {
    if (asset?.change24h === undefined) return null;
    
    return asset.change24h >= 0 ? (
      <TrendingUp size={16} color={theme.colors.success} />
    ) : (
      <TrendingDown size={16} color={theme.colors.error} />
    );
  };

  const getStatusColor = () => {
    if (asset?.change24h === undefined) return theme.colors.textSecondary;
    
    return asset.change24h >= 0 ? theme.colors.success : theme.colors.error;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getTransactionIcon = (transaction: FormattedTransaction) => {
    if (transaction.isInternal) {
      return transaction.type === 'received' ? ArrowDownLeft : ArrowUpRight;
    }
    return transaction.type === 'received' ? ArrowDownLeft : ArrowUpRight;
  };

  const getTransactionColor = (transaction: FormattedTransaction) => {
    return transaction.type === 'received' ? theme.colors.success : theme.colors.error;
  };

  const getTransactionTitle = (transaction: FormattedTransaction) => {
    if (transaction.isInternal) {
      return transaction.type === 'received' ? 'Reçu (Off-Chain)' : 'Envoyé (Off-Chain)';
    }
    return transaction.type === 'received' ? 'Reçu (On-Chain)' : 'Envoyé (On-Chain)';
  };

  const handleTransactionPress = (transaction: FormattedTransaction) => {
    console.log('Transaction pressed:', transaction);
    
    // Convertir au format attendu par TransactionDetailModal
    const convertedTransaction = {
      id: transaction.id,
      type: transaction.type,
      amount: transaction.amount,
      address: transaction.address,
      timestamp: transaction.timestamp,
      status: transaction.status,
      hash: transaction.hash,
      fee: transaction.fee,
      confirmations: transaction.confirmations,
      blockHeight: transaction.blockHeight,
      comment: transaction.comment,
      asset: transaction.asset,
      isInternal: transaction.isInternal,
      internalId: transaction.internalId,
    };
    
    console.log('Opening transaction modal with:', convertedTransaction);
    
    // Fermer d'abord cette modal, puis ouvrir la modal de transaction
    onClose();
    
    // Délai pour permettre à la modal de se fermer avant d'ouvrir la nouvelle
    setTimeout(() => {
      if (onOpenTransactionDetail) {
        onOpenTransactionDetail(convertedTransaction);
      }
    }, 300);
  };

  const toggleChart = () => {
    setShowChart(!showChart);
  };

  // Déterminer si on doit afficher le graphique (seulement pour FRE)
  const shouldShowChart = () => {
    return asset?.symbol === 'FRE';
  };

  // Déterminer les paramètres du graphique (seulement pour FRE)
  const getChartParams = () => {
    if (asset?.symbol === 'FRE') {
      return {
        poolAddress: 'EQA5rtnJriNtvKo4WyqJ4xN9r9P1zFivF0iVEYyYRScntdyk',
        coinId: undefined,
        coinMarketCapId: undefined
      };
    }
    return null;
  };

  const renderTransaction = ({ item }: { item: FormattedTransaction }) => {
    const Icon = getTransactionIcon(item);
    const color = getTransactionColor(item);
    const isPositive = item.type === 'received';
    
    return (
      <TouchableOpacity 
        style={[styles.transactionItem, { backgroundColor: theme.colors.surface }]}
        onPress={() => handleTransactionPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.transactionIcon, { backgroundColor: color + '20' }]}>
          {item.isInternal ? (
            <Hash size={16} color={color} />
          ) : (
            <Icon size={16} color={color} />
          )}
        </View>
        
        <View style={styles.transactionInfo}>
          <Text style={[styles.transactionType, { color: theme.colors.text }]}>
            {getTransactionTitle(item)}
          </Text>
          <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>
            {formatDate(item.timestamp)}
          </Text>
          {item.isInternal && item.internalId && (
            <Text style={[styles.transactionInternalId, { color: theme.colors.primary }]}>
              ID: {item.internalId}
            </Text>
          )}
        </View>
        
        <View style={styles.transactionAmount}>
          <Text style={[styles.transactionValue, { color: theme.colors.text }]}>
            {isPositive ? '+' : '-'}{item.amount.toFixed(4)} {item.asset}
          </Text>
          <Text style={[styles.transactionPrice, { color: theme.colors.textSecondary }]}>
            {calculateUsdValue(item.amount, item.asset)}
          </Text>
        </View>
        
        {item.status === 'pending' && (
          <View style={[styles.statusBadge, { backgroundColor: theme.colors.warning + '20' }]}>
            <Text style={[styles.statusText, { color: theme.colors.warning }]}>
              En attente
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (!asset) return null;

  const chartParams = getChartParams();
  const canShowChart = shouldShowChart();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.assetSymbol, { color: theme.colors.text }]}>
              {asset.symbol}
            </Text>
            <Text style={[styles.assetName, { color: theme.colors.textSecondary }]}>
              {asset.name}
            </Text>
          </View>
          
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
            onPress={onClose}
          >
            <X size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Portfolio Summary */}
          <View style={[styles.portfolioCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.portfolioHeader}>
              <DollarSign size={20} color={theme.colors.primary} />
              <Text style={[styles.portfolioTitle, { color: theme.colors.text }]}>
                Vos avoirs
              </Text>
            </View>
            
            <View style={styles.portfolioStats}>
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: theme.colors.text }]}>
                  {asset.balance.toLocaleString('en-US', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 4 
                  })} {asset.symbol}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Solde
                </Text>
              </View>
              
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: theme.colors.text }]}>
                  {calculateUsdValue(asset.balance, asset.symbol)}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Valeur
                </Text>
              </View>
            </View>
          </View>

          {/* Price Info */}
          <View style={[styles.priceCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.priceHeader}>
              <Text style={[styles.priceValue, { color: theme.colors.text }]}>
                {formatPrice(asset.price)}
              </Text>
              <View style={styles.priceChange}>
                {getStatusIcon()}
                <Text style={[
                  styles.priceChangeText,
                  { color: getStatusColor() }
                ]}>
                  {formatChange(asset.change24h)}
                </Text>
              </View>
            </View>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
              Prix actuel (24h)
            </Text>
            
            {/* Bouton pour afficher/masquer le graphique (seulement pour FRE) */}
            {canShowChart && (
              <TouchableOpacity 
                style={[styles.chartButton, { backgroundColor: theme.colors.primary + '20' }]}
                onPress={toggleChart}
              >
                <BarChart3 size={16} color={theme.colors.primary} />
                <Text style={[styles.chartButtonText, { color: theme.colors.primary }]}>
                  {showChart ? 'Masquer le graphique' : 'Afficher le graphique'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Graphique (conditionnel, seulement pour FRE) */}
          {canShowChart && showChart && chartParams && (
            <View style={styles.chartContainer}>
              <GeckoTerminalChart 
                poolAddress={chartParams.poolAddress}
                coinId={chartParams.coinId}
                coinMarketCapId={chartParams.coinMarketCapId}
                height={400}
                onClose={() => setShowChart(false)}
              />
            </View>
          )}

          {/* Transaction History */}
          <View style={styles.transactionsSection}>
            <View style={styles.transactionsHeader}>
              <Activity size={20} color={theme.colors.text} />
              <Text style={[styles.transactionsTitle, { color: theme.colors.text }]}>
                Transactions récentes
              </Text>
            </View>
            
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Chargement des transactions...
                </Text>
              </View>
            ) : transactions.length > 0 ? (
              <FlatList
                data={transactions}
                renderItem={renderTransaction}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                style={styles.transactionsList}
              />
            ) : (
              <View style={styles.emptyTransactions}>
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  Aucune transaction trouvée pour {asset.symbol}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  headerLeft: {
    flex: 1,
  },
  assetSymbol: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  assetName: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  portfolioCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  portfolioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  portfolioTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  portfolioStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  priceCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceValue: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
  },
  priceChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceChangeText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  priceLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  chartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 6,
  },
  chartButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  chartContainer: {
    marginBottom: 20,
  },
  transactionsSection: {
    marginBottom: 20,
  },
  transactionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  transactionsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  transactionsList: {
    gap: 8,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginBottom: 2,
  },
  transactionInternalId: {
    fontSize: 11,
    fontFamily: 'Inter-Bold',
  },
  transactionAmount: {
    alignItems: 'flex-end',
    marginRight: 8,
  },
  transactionValue: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  transactionPrice: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
  },
  emptyTransactions: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});