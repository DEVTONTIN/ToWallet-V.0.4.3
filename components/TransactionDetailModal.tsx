import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { X, ArrowUpRight, ArrowDownLeft, Copy, ExternalLink, Calendar, Hash, DollarSign, Clock, CircleCheck as CheckCircle, CircleAlert as AlertTriangle, Loader, User } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';

interface Transaction {
  id: string;
  type: 'sent' | 'received';
  amount: number;
  address: string;
  timestamp: number;
  status: 'confirmed' | 'pending' | 'failed';
  hash?: string;
  fee?: number;
  comment?: string;
  confirmations?: number;
  blockHeight?: number;
  asset?: string;
  isInternal?: boolean;
  internalId?: string;
}

interface TransactionDetailModalProps {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDetailModal({ 
  visible, 
  transaction, 
  onClose 
}: TransactionDetailModalProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  if (!transaction) return null;

  const isReceived = transaction.type === 'received';
  const IconComponent = isReceived ? ArrowDownLeft : ArrowUpRight;
  const iconColor = isReceived ? theme.colors.success : theme.colors.error;
  const amountColor = isReceived ? theme.colors.success : theme.colors.error;
  const amountPrefix = isReceived ? '+' : '-';

  const getStatusIcon = () => {
    switch (transaction.status) {
      case 'confirmed':
        return <CheckCircle size={20} color={theme.colors.success} />;
      case 'pending':
        return <Loader size={20} color={theme.colors.warning} />;
      case 'failed':
        return <AlertTriangle size={20} color={theme.colors.error} />;
      default:
        return <Clock size={20} color={theme.colors.textSecondary} />;
    }
  };

  const getStatusText = () => {
    switch (transaction.status) {
      case 'confirmed':
        return 'Confirmée';
      case 'pending':
        return 'En attente';
      case 'failed':
        return 'Échouée';
      default:
        return transaction.status;
    }
  };

  const getStatusColor = () => {
    switch (transaction.status) {
      case 'confirmed':
        return theme.colors.success;
      case 'pending':
        return theme.colors.warning;
      case 'failed':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    });
  };

  const formatAddress = (address: string) => {
    if (transaction.isInternal) {
      return address; // Pour les transferts off-chain, afficher l'ID complet
    }
    return `${address.slice(0, 12)}...${address.slice(-12)}`;
  };

  const handleCopyTransactionId = async () => {
    try {
      await clipboardService.copyToClipboard(transaction.id);
      // Vous pourriez ajouter un toast ou une notification ici
    } catch (error) {
      console.error('Failed to copy transaction ID:', error);
    }
  };

  const handleCopyAddress = async () => {
    if (!transaction.address) return;

    try {
      await clipboardService.copyToClipboard(transaction.address);
      // Vous pourriez ajouter un toast ou une notification ici
    } catch (error) {
      console.error('Failed to copy address:', error);
    }
  };

  const handleCopyHash = async () => {
    if (transaction.hash) {
      try {
        await clipboardService.copyToClipboard(transaction.hash);
        // Vous pourriez ajouter un toast ou une notification ici
      } catch (error) {
        console.error('Failed to copy hash:', error);
      }
    }
  };

  const handleShare = async () => {
    try {
      const message = `Transaction ${transaction.type === 'received' ? 'reçue' : 'envoyée'}\n` +
                     `Montant: ${amountPrefix}${formatAmount(transaction.amount)} ${transaction.asset || 'FRE'}\n` +
                     `Date: ${formatDate(transaction.timestamp)}\n` +
                     `Statut: ${getStatusText()}` +
                     (transaction.hash ? `\nHash: ${transaction.hash}` : '') +
                     `\nID Transaction: ${transaction.id}`;
      
      await Share.share({
        message,
        title: 'Détails de la transaction',
      });
    } catch (error) {
      console.error('Error sharing transaction:', error);
    }
  };

  const openInExplorer = () => {
    // Ici vous pourriez ouvrir l'explorateur de blockchain TON
    console.log('Open in explorer:', transaction.hash);
  };

  const getTransactionTypeTitle = () => {
    if (transaction.isInternal) {
      return isReceived ? 'Transaction reçue (Off-Chain)' : 'Transaction envoyée (Off-Chain)';
    } else {
      return isReceived ? 'Transaction reçue (On-Chain)' : 'Transaction envoyée (On-Chain)';
    }
  };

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
            <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
              <IconComponent size={24} color={iconColor} />
            </View>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {getTransactionTypeTitle()}
              </Text>
              <View style={styles.statusContainer}>
                {getStatusIcon()}
                <Text style={[styles.statusText, { color: getStatusColor() }]}>
                  {getStatusText()}
                </Text>
              </View>
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
            onPress={onClose}
          >
            <X size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Amount Section */}
          <View style={[styles.amountCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.amountLabel, { color: theme.colors.textSecondary }]}>
              Montant
            </Text>
            <Text style={[styles.amount, { color: amountColor }]}>
              {amountPrefix}{formatAmount(transaction.amount)} {transaction.asset || 'FRE'}
            </Text>
          </View>

          {/* Transaction Details */}
          <View style={styles.detailsSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Détails de la transaction
            </Text>

            {/* Transaction ID */}
            <View style={styles.detailRow}>
              <View style={styles.detailLabel}>
                <Hash size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                  ID Transaction
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.addressContainer}
                onPress={handleCopyTransactionId}
              >
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {transaction.id.slice(0, 8)}...{transaction.id.slice(-8)}
                </Text>
                <Copy size={14} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Date */}
            <View style={styles.detailRow}>
              <View style={styles.detailLabel}>
                <Calendar size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                  Date
                </Text>
              </View>
              <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                {formatDate(transaction.timestamp)}
              </Text>
            </View>

            {/* Address or Internal ID */}
            <View style={styles.detailRow}>
              <View style={styles.detailLabel}>
                {transaction.isInternal ? (
                  <User size={16} color={theme.colors.textSecondary} />
                ) : (
                  <DollarSign size={16} color={theme.colors.textSecondary} />
                )}
                <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                  {transaction.isInternal 
                    ? (isReceived ? 'De (ID Interne)' : 'Vers (ID Interne)')
                    : (isReceived ? 'De' : 'Vers')
                  }
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.addressContainer}
                onPress={handleCopyAddress}
              >
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {formatAddress(transaction.address)}
                </Text>
                <Copy size={14} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Transaction Hash (only for external transactions) */}
            {transaction.hash && !transaction.isInternal && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Hash size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Hash Blockchain
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.addressContainer}
                  onPress={handleCopyHash}
                >
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {formatAddress(transaction.hash)}
                  </Text>
                  <Copy size={14} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Fee */}
            {transaction.fee && transaction.fee > 0 && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <DollarSign size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Frais
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {transaction.fee.toFixed(6)} TON
                </Text>
              </View>
            )}

            {/* Confirmations (only for external transactions) */}
            {transaction.confirmations && !transaction.isInternal && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <CheckCircle size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Confirmations
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {transaction.confirmations}
                </Text>
              </View>
            )}

            {/* Block Height (only for external transactions) */}
            {transaction.blockHeight && !transaction.isInternal && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Hash size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Bloc
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  #{transaction.blockHeight}
                </Text>
              </View>
            )}

            {/* Comment */}
            {transaction.comment && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Commentaire
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {transaction.comment}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
            onPress={handleShare}
          >
            <ExternalLink size={18} color={theme.colors.primary} />
            <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
              Partager
            </Text>
          </TouchableOpacity>

          {transaction.hash && !transaction.isInternal && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
              onPress={openInExplorer}
            >
              <ExternalLink size={18} color="white" />
              <Text style={[styles.actionButtonText, { color: 'white' }]}>
                Explorateur
              </Text>
            </TouchableOpacity>
          )}
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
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
  amountCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  amountLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  amount: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  detailsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  detailLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  detailLabelText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  detailValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'right',
    flex: 1,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    justifyContent: 'flex-end',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});