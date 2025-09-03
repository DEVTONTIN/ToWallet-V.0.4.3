import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabaseClient';
import { X, Bell, Wallet, Clock, Shield, MessageCircle, Calendar, Hash, DollarSign, Copy, Check, Trash2, ExternalLink, CircleCheck, Circle, Loader, TriangleAlert as AlertTriangle } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface NotificationData {
  id: string;
  type: 'transaction' | 'staking' | 'referral' | 'system' | 'security';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  data: any;
}

interface NotificationDetailModalProps {
  visible: boolean;
  notification: NotificationData | null;
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export function NotificationDetailModal({
  visible,
  notification,
  onClose,
  onMarkAsRead,
  onDelete,
}: NotificationDetailModalProps) {
  const { theme } = useTheme();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!notification) return null;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'transaction':
        return Wallet;
      case 'staking':
        return Clock;
      case 'referral':
        return MessageCircle;
      case 'security':
        return Shield;
      case 'system':
      default:
        return Bell;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'transaction':
        return theme.colors.success;
      case 'staking':
        return theme.colors.primary;
      case 'referral':
        return theme.colors.warning;
      case 'security':
        return theme.colors.error;
      case 'system':
      default:
        return theme.colors.accent || theme.colors.primary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const handleCopyToClipboard = async (text: string, fieldName: string) => {
    try {
      await clipboardService.copyToClipboard(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 3000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const handleViewTransaction = async (transactionId: string) => {
    if (!transactionId) return;
    
    setIsLoading(true);
    try {
      // Fetch transaction details
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('id', transactionId)
        .single();
        
      if (error) {
        console.error('Error fetching transaction:', error);
        Alert.alert('Erreur', 'Impossible de récupérer les détails de la transaction');
        return;
      }
      
      if (data) {
        // Close this modal
        onClose();
        
        // Navigate to transactions tab and open transaction detail
        router.push('/(tabs)/transactions');
      }
    } catch (error) {
      console.error('Error viewing transaction:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const IconComponent = getNotificationIcon(notification.type);
  const iconColor = getNotificationColor(notification.type);

  // Extract relevant data from notification.data
  const notificationData = notification.data || {};
  const transactionId = notificationData.transaction_id;
  const amount = notificationData.amount;
  const asset = notificationData.asset;
  
  // Get transaction status
  const status = notificationData.status || "Inconnu";
  
  // Get internal ID if available
  const internalId = notificationData.to_internal_id || notificationData.from_internal_id || notificationData.internal_id || "";
  
  // Determine if this is a transaction notification and what type
  const isTransactionNotification = notification.type === 'transaction';
  const isReceived = notification.title.includes('reçus');
  
  // Format the transaction ID to show only part of it
  const formatTransactionId = (id: string) => {
    if (!id) return "N/A";
    if (id.length <= 16) return id;
    return `${id.slice(0, 8)}...${id.slice(-8)}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          {/* Header with gradient background */}
          <LinearGradient
            colors={[iconColor, iconColor + '80']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.iconContainer}>
                <IconComponent size={28} color="white" />
              </View>
              <View style={styles.headerTextContainer}>
                <Text style={styles.title}>
                  {notification.title}
                </Text>
                <View style={styles.dateContainer}>
                  <Calendar size={14} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.dateText}>
                    {formatDate(notification.created_at).split(' à ')[0]} à {formatDate(notification.created_at).split(' à ')[1]}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
              >
                <X size={20} color="white" />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Details Section */}
          <View style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.detailsTitle, { color: theme.colors.text }]}>
              Détails
            </Text>
            
            {/* Status */}
            <View style={styles.detailRow}>
              <View style={styles.detailLabel}>
                <AlertTriangle size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                  Statut
                </Text>
              </View>
              <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                {status}
              </Text>
            </View>
            
            {/* Transaction ID */}
            {transactionId && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <Hash size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    ID Transaction
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.copyContainer}
                  onPress={() => handleCopyToClipboard(transactionId, 'transactionId')}
                >
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {formatTransactionId(transactionId)}
                  </Text>
                  {copiedField === 'transactionId' ? (
                    <Check size={14} color={theme.colors.success} />
                  ) : (
                    <Copy size={14} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Amount */}
            {amount && (
              <View style={styles.detailRow}>
                <View style={styles.detailLabel}>
                  <DollarSign size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailLabelText, { color: theme.colors.textSecondary }]}>
                    Montant
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: isReceived ? theme.colors.success : theme.colors.error }]}>
                  {isReceived ? '+' : '-'}{amount} {asset || 'FRE'}
                </Text>
              </View>
            )}
            
            {/* Message */}
            <View style={styles.messageContainer}>
              <Text style={[styles.message, { color: theme.colors.text }]}>
                {notification.message}
              </Text>
            </View>
          </View>

          {/* Related Actions */}
          {transactionId && (
            <View style={[styles.actionsContainer, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.actionsTitle, { color: theme.colors.text }]}>
                Actions associées
              </Text>
              
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => handleViewTransaction(transactionId)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <ExternalLink size={16} color="white" />
                    <Text style={styles.actionButtonText}>
                      Voir la transaction
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Delete Button */}
          <View style={styles.deleteContainer}>
            <TouchableOpacity
              style={[styles.deleteButton, { backgroundColor: theme.colors.error }]}
              onPress={() => {
                Alert.alert(
                  'Supprimer la notification',
                  'Êtes-vous sûr de vouloir supprimer cette notification ?',
                  [
                    { text: 'Annuler', style: 'cancel' },
                    { 
                      text: 'Supprimer', 
                      style: 'destructive',
                      onPress: () => {
                        onDelete(notification.id);
                        onClose();
                      }
                    }
                  ]
                );
              }}
            >
              <Trash2 size={18} color="white" />
              <Text style={styles.deleteButtonText}>Supprimer</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  headerGradient: {
    padding: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 4,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  detailsCard: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailsTitle: {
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
  },
  detailLabelText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  detailValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  copyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  messageContainer: {
    marginTop: 16,
  },
  message: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
  },
  actionsContainer: {
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  deleteContainer: {
    padding: 16,
    paddingTop: 0,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});