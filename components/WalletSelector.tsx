import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { X, Plus, Check, Wallet } from 'lucide-react-native';

interface Wallet {
  id: string;
  name: string;
  address: string;
  balance: number;
  createdAt: number;
}

interface WalletSelectorProps {
  visible: boolean;
  wallets: Wallet[];
  activeWalletId: string;
  onSelectWallet: (walletId: string) => void;
  onClose: () => void;
  onCreateNew: () => void;
}

export function WalletSelector({
  visible,
  wallets,
  activeWalletId,
  onSelectWallet,
  onClose,
  onCreateNew,
}: WalletSelectorProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const formatBalance = (balance: number) => {
    return balance.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderWallet = ({ item }: { item: Wallet }) => {
    const isActive = item.id === activeWalletId;
    
    return (
      <TouchableOpacity
        style={[
          styles.walletItem,
          {
            backgroundColor: isActive ? theme.colors.primary + '10' : theme.colors.surface,
            borderColor: isActive ? theme.colors.primary : theme.colors.border,
          }
        ]}
        onPress={() => onSelectWallet(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.walletItemLeft}>
          <View style={[
            styles.walletIcon,
            { backgroundColor: isActive ? theme.colors.primary : theme.colors.textSecondary }
          ]}>
            <Wallet size={20} color="white" />
          </View>
          
          <View style={styles.walletInfo}>
            <View style={styles.walletNameRow}>
              <Text style={[styles.walletItemName, { color: theme.colors.text }]}>
                {item.name}
              </Text>
              {isActive && (
                <View style={[styles.activeBadge, { backgroundColor: theme.colors.primary }]}>
                  <Check size={12} color="white" />
                </View>
              )}
            </View>
            <Text style={[styles.walletAddress, { color: theme.colors.textSecondary }]}>
              {formatAddress(item.address)}
            </Text>
            <Text style={[styles.walletDate, { color: theme.colors.textSecondary }]}>
              Created {formatDate(item.createdAt)}
            </Text>
          </View>
        </View>

        <View style={styles.walletItemRight}>
          <Text style={[styles.walletBalance, { color: theme.colors.text }]}>
            {formatBalance(item.balance)} FRE
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Select Wallet
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
            >
              <X size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Wallets List */}
          <FlatList
            data={wallets}
            renderItem={renderWallet}
            keyExtractor={(item) => item.id}
            style={styles.walletsList}
            showsVerticalScrollIndicator={false}
          />

          {/* Create New Wallet Button */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
              onPress={onCreateNew}
              activeOpacity={0.8}
            >
              <Plus size={20} color="white" />
              <Text style={styles.createButtonText}>
                Create New Wallet
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-SemiBold',
  },
  closeButton: {
    padding: 4,
  },
  walletsList: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  walletItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  walletInfo: {
    flex: 1,
  },
  walletNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  walletItemName: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginRight: 8,
  },
  activeBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletAddress: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    marginBottom: 2,
  },
  walletDate: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
  },
  walletItemRight: {
    alignItems: 'flex-end',
  },
  walletBalance: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});