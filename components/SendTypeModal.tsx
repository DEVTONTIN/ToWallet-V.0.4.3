import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { X, Send, Users, ArrowUpRight, Building } from 'lucide-react-native';

const { width: screenWidth } = Dimensions.get('window');

interface SendTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectExternal: () => void;
  onSelectInternal: () => void;
}

export function SendTypeModal({ 
  visible, 
  onClose, 
  onSelectExternal, 
  onSelectInternal 
}: SendTypeModalProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const handleExternalSend = () => {
    onSelectExternal();
    onClose();
  };

  const handleInternalSend = () => {
    onSelectInternal();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Choisir le type d'envoi
            </Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
              onPress={onClose}
            >
              <X size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Options */}
          <View style={styles.optionsContainer}>
            {/* Envoi On-Chain */}
            <TouchableOpacity
              style={[styles.optionCard, { backgroundColor: theme.colors.surface }]}
              onPress={handleExternalSend}
              activeOpacity={0.7}
            >
              <View style={[styles.optionIcon, { backgroundColor: theme.colors.primary + '20' }]}>
                <ArrowUpRight size={28} color={theme.colors.primary} />
              </View>
              
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Envoi On-Chain
                </Text>
                <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
                  Envoyer vers une adresse externe (autre portefeuille, exchange, etc.)
                </Text>
                
                <View style={styles.optionFeatures}>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.primary }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Frais de réseau TON
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.primary }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Temps de confirmation variable
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.primary }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Vérification d'adresse requise
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            {/* Envoi Off-Chain */}
            <TouchableOpacity
              style={[styles.optionCard, { backgroundColor: theme.colors.surface }]}
              onPress={handleInternalSend}
              activeOpacity={0.7}
            >
              <View style={[styles.optionIcon, { backgroundColor: theme.colors.success + '20' }]}>
                <Users size={28} color={theme.colors.success} />
              </View>
              
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Envoi OFF-CHAIN
                </Text>
                <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
                  Envoyer vers un autre utilisateur ToWalletToWallet
                </Text>
                
                <View style={styles.optionFeatures}>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.success }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Frais: 0.015 TON
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.success }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Transfert instantané
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Text style={[styles.featureBullet, { color: theme.colors.success }]}>•</Text>
                    <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                      Recherche par nom d'utilisateur
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* Info Footer */}
          <View style={[styles.infoFooter, { backgroundColor: theme.colors.primary + '10' }]}>
            <Building size={16} color={theme.colors.primary} />
            <Text style={[styles.infoText, { color: theme.colors.primary }]}>
              Les envois off-chain utilisent notre réseau sécurisé pour des transferts plus rapides et moins chers
            </Text>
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
    paddingHorizontal: 20,
  },
  modalContent: {
    width: Math.min(screenWidth - 40, 400),
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 20,
  },
  optionCard: {
    flexDirection: 'row',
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
  optionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    marginBottom: 12,
  },
  optionFeatures: {
    gap: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureBullet: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  featureText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  infoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    flex: 1,
    lineHeight: 16,
  },
});