import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { TransactionItem } from './TransactionItem';
import { TransactionDetailModal } from './TransactionDetailModal';
import { ChevronRight } from 'lucide-react-native';
import { transactionService, type FormattedTransaction } from '@/services/transactionService';

export function RecentTransactions() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [transactions, setTransactions] = useState<FormattedTransaction[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRecentTransactions();
    
    // Ajouter un écouteur pour les mises à jour de transactions
    transactionService.addTransactionListener(handleTransactionsUpdate);
    
    return () => {
      // Nettoyer l'écouteur lors du démontage
      transactionService.removeTransactionListener(handleTransactionsUpdate);
    };
  }, []);

  const handleTransactionsUpdate = (updatedTransactions: FormattedTransaction[]) => {
    // Prendre seulement les 5 transactions les plus récentes
    const recentTxs = updatedTransactions.slice(0, 5);
    setTransactions(recentTxs);
    setIsLoading(false);
  };

  const loadRecentTransactions = async () => {
    try {
      setIsLoading(true);
      // Charger les 5 transactions les plus récentes
      const recentTxs = await transactionService.getUserTransactions(5);
      console.log('Transactions récentes chargées:', recentTxs);
      setTransactions(recentTxs);
    } catch (error) {
      console.error('Erreur chargement transactions récentes:', error);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewAll = () => {
    router.push('/(tabs)/transactions');
  };

  const handleTransactionPress = (transaction: FormattedTransaction) => {
    console.log('Transaction pressed in RecentTransactions:', transaction);
    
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
    
    setSelectedTransaction(convertedTransaction);
    setTransactionModalVisible(true);
  };

  const handleRefresh = async () => {
    await loadRecentTransactions();
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {t('recentTransactions')}
          </Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Chargement des transactions...
          </Text>
        </View>
      </View>
    );
  }

  if (transactions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {t('recentTransactions')}
          </Text>
        </View>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Aucune transaction récente
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Vos transactions apparaîtront ici
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {t('recentTransactions')}
        </Text>
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={handleViewAll}
        >
          <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
            Voir tout
          </Text>
          <ChevronRight size={14} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={transactions}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            compact
            delayPressIn={200}
            onPress={() => handleTransactionPress(item)}
          />
        )}
        keyExtractor={(item) => item.id}
        style={styles.list}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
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
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  list: {
    gap: 6,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});