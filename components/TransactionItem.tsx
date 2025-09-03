import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { ArrowUpRight, ArrowDownLeft, Hash } from 'lucide-react-native';
import { FormattedTransaction } from '@/services/transactionService';

interface TransactionItemProps {
  transaction: FormattedTransaction;
  compact?: boolean;
  onPress?: () => void;
}

export function TransactionItem({ transaction, compact = false, onPress }: TransactionItemProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  };

  const formatAddress = (address: string) => {
    if (transaction.isInternal && transaction.internalId) {
      return `ID: ${transaction.internalId}`;
    }
    if (address.length <= 12) return address;
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) {
      const minutes = Math.floor(diff / (1000 * 60));
      return `${minutes}m`;
    } else if (hours < 24) {
      return `${hours}h`;
    } else {
      const days = Math.floor(hours / 24);
      return `${days}j`;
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

  const isReceived = transaction.type === 'received';
  const IconComponent = isReceived ? ArrowDownLeft : ArrowUpRight;
  const iconColor = isReceived ? theme.colors.success : theme.colors.error;
  const amountColor = isReceived ? theme.colors.success : theme.colors.error;
  const amountPrefix = isReceived ? '+' : '-';

  const getTransactionTitle = () => {
    if (transaction.isInternal) {
      return isReceived ? 'Reçu (Off-Chain)' : 'Envoyé (Off-Chain)';
    } else {
      return isReceived ? 'Reçu (On-Chain)' : 'Envoyé (On-Chain)';
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: theme.colors.surface },
        compact && styles.compact
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      delayPressIn={200}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
        {transaction.isInternal ? (
          <Hash size={18} color={iconColor} />
        ) : (
          <IconComponent size={18} color={iconColor} />
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.type, { color: iconColor }]}>
            {getTransactionTitle()}
          </Text>
          <Text style={[styles.amount, { color: amountColor }]}>
            {amountPrefix}{formatAmount(transaction.amount)} {transaction.asset}
          </Text>
        </View>

        <View style={styles.details}>
          <Text style={[styles.address, { color: theme.colors.textSecondary }]}>
            {formatAddress(transaction.address)}
          </Text>
          <Text style={[styles.time, { color: theme.colors.textSecondary }]}>
            {formatTime(transaction.timestamp)}
          </Text>
        </View>

        {/* Afficher la valeur USD */}
        <Text style={[styles.usdValue, { color: theme.colors.textSecondary }]}>
          {calculateUsdValue(transaction.amount, transaction.asset)}
        </Text>

        {transaction.status !== 'confirmed' && (
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    transaction.status === 'pending'
                      ? theme.colors.warning
                      : theme.colors.error,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                {
                  color:
                    transaction.status === 'pending'
                      ? theme.colors.warning
                      : theme.colors.error,
                },
              ]}
            >
              {transaction.status === 'pending' ? 'En attente' : 'Échoué'}
            </Text>
          </View>
        )}

        {transaction.fee && transaction.fee > 0 && (
          <Text style={[styles.feeText, { color: theme.colors.textSecondary }]}>
            Frais: {transaction.fee} TON
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  compact: {
    padding: 8,
  },
  iconContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  type: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  amount: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  details: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  address: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  time: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
  },
  usdValue: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    gap: 5,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Inter-Medium',
  },
  feeText: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
});