import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { TransactionItem } from '@/components/TransactionItem';
import { TransactionDetailModal } from '@/components/TransactionDetailModal';
import { EmptyState } from '@/components/EmptyState';
import { transactionService, type FormattedTransaction } from '@/services/transactionService';
import { Activity, Filter } from 'lucide-react-native';

type FilterType = 'all' | 'sent' | 'received' | 'pending';

export default function TransactionsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  
  const [transactions, setTransactions] = useState<FormattedTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<FormattedTransaction[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    filterTransactions();
  }, [transactions, activeFilter]);

  const loadTransactions = async () => {
    try {
      setIsLoading(true);
      const userTransactions = await transactionService.getUserTransactions();
      console.log('Toutes les transactions chargées:', userTransactions);
      setTransactions(userTransactions);
    } catch (error) {
      console.error('Erreur chargement transactions:', error);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  const filterTransactions = () => {
    let filtered = [...transactions];

    switch (activeFilter) {
      case 'sent':
        filtered = transactions.filter(tx => tx.type === 'sent');
        break;
      case 'received':
        filtered = transactions.filter(tx => tx.type === 'received');
        break;
      case 'pending':
        filtered = transactions.filter(tx => tx.status === 'pending');
        break;
      case 'all':
      default:
        break;
    }

    setFilteredTransactions(filtered);
  };

  const handleTransactionPress = (transaction: FormattedTransaction) => {
    console.log('Transaction pressed in TransactionsScreen:', transaction);
    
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

  const getFilterText = (filter: FilterType) => {
    switch (filter) {
      case 'all':
        return 'Toutes';
      case 'sent':
        return 'Envoyées';
      case 'received':
        return 'Reçues';
      case 'pending':
        return 'En attente';
      default:
        return filter;
    }
  };

  const renderFilterButton = (filter: FilterType) => {
    const isActive = activeFilter === filter;
    return (
      <TouchableOpacity
        key={filter}
        style={[
          styles.filterButton,
          {
            backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
            borderColor: isActive ? theme.colors.primary : theme.colors.border,
          }
        ]}
        onPress={() => setActiveFilter(filter)}
      >
        <Text
          style={[
            styles.filterButtonText,
            { color: isActive ? 'white' : theme.colors.text }
          ]}
        >
          {getFilterText(filter)}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderTransaction = ({ item }: { item: FormattedTransaction }) => (
    <TransactionItem
      transaction={item}
      onPress={() => handleTransactionPress(item)}
    />
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Historique
          </Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Chargement des transactions...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Historique
        </Text>
        <TouchableOpacity style={styles.filterIcon}>
          <Filter size={20} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      {transactions.length > 0 && (
        <View style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}
          >
            {(['all', 'sent', 'received', 'pending'] as FilterType[]).map(renderFilterButton)}
          </ScrollView>
        </View>
      )}

      {transactions.length === 0 ? (
        <EmptyState
          title="Aucune transaction"
          subtitle="Vos transactions apparaîtront ici une fois que vous commencerez à envoyer ou recevoir des cryptomonnaies"
          icon={Activity}
        />
      ) : (
        <FlatList
          data={filteredTransactions}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id}
          style={styles.transactionsList}
          contentContainerStyle={styles.transactionsContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyFilterContainer}>
              <Text style={[styles.emptyFilterText, { color: theme.colors.textSecondary }]}>
                Aucune transaction trouvée pour ce filtre
              </Text>
            </View>
          }
        />
      )}

      <TransactionDetailModal
        visible={transactionModalVisible}
        transaction={selectedTransaction}
        onClose={() => {
          setTransactionModalVisible(false);
          setSelectedTransaction(null);
        }}
      />
    </SafeAreaView>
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
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
  },
  filterIcon: {
    padding: 8,
  },
  filtersContainer: {
    paddingBottom: 15,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  transactionsList: {
    flex: 1,
  },
  transactionsContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  emptyFilterContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});