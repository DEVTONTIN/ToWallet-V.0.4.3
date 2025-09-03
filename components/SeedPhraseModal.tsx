import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { SeedPhraseGrid } from './SeedPhraseGrid';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';
import { X, Copy, Eye, EyeOff, TriangleAlert as AlertTriangle, Shield } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';

interface SeedPhraseModalProps {
  visible: boolean;
  seedPhrase: string[];
  walletName: string;
  onClose: () => void;
}

export function SeedPhraseModal({ 
  visible, 
  seedPhrase, 
  walletName, 
  onClose 
}: SeedPhraseModalProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [isRevealed, setIsRevealed] = useState(false);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);

  const handleReveal = () => {
    if (!hasAcknowledged) {
      Alert.alert(
        'Avertissement de sécurité',
        'Votre phrase de récupération donne accès complet à votre portefeuille. Ne la partagez jamais et assurez-vous que personne ne regarde votre écran.',
        [
          {
            text: 'J\'ai compris',
            onPress: () => {
              setHasAcknowledged(true);
              setIsRevealed(true);
            },
          },
        ]
      );
    } else {
      setIsRevealed(!isRevealed);
    }
  };

  const handleCopySeedPhrase = async () => {
    if (!isRevealed) {
      Alert.alert('Erreur', 'Veuillez d\'abord révéler la phrase de récupération');
      return;
    }

    Alert.alert(
      'Copier la phrase de récupération',
      'Êtes-vous sûr de vouloir copier votre phrase de récupération dans le presse-papier ? Cela peut présenter un risque de sécurité.',
      [
        {
          text: t('cancel'),
          style: 'cancel',
        },
        {
          text: 'Copier',
          style: 'default',
          onPress: async () => {
            try {
              const phraseString = seedPhrase.join(' ');
              await clipboardService.copyToClipboard(phraseString);
              Alert.alert(t('success'), 'Phrase de récupération copiée dans le presse-papier');
            } catch (error) {
              Alert.alert(t('error'), 'Impossible de copier la phrase de récupération');
            }
          },
        },
      ]
    );
  };

  const handleClose = () => {
    setIsRevealed(false);
    setHasAcknowledged(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Shield size={24} color={theme.colors.primary} />
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                Phrase de récupération
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {walletName}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
            onPress={handleClose}
          >
            <X size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Security Warning */}
          <View style={[styles.warningCard, { backgroundColor: theme.colors.warning + '10' }]}>
            <AlertTriangle size={20} color={theme.colors.warning} />
            <View style={styles.warningText}>
              <Text style={[styles.warningTitle, { color: theme.colors.warning }]}>
                Avertissement de sécurité
              </Text>
              <Text style={[styles.warningDescription, { color: theme.colors.text }]}>
                Cette phrase de récupération donne accès complet à votre portefeuille. Ne la partagez jamais avec personne et stockez-la en lieu sûr.
              </Text>
            </View>
          </View>

          {/* Seed Phrase Display */}
          <View style={styles.seedPhraseSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Votre phrase de récupération (24 mots)
            </Text>

            <View style={[styles.seedPhraseContainer, { backgroundColor: theme.colors.surface }]}>
              {isRevealed ? (
                <SeedPhraseGrid words={seedPhrase} />
              ) : (
                <View style={styles.hiddenState}>
                  <Eye size={48} color={theme.colors.textSecondary} />
                  <Text style={[styles.hiddenText, { color: theme.colors.textSecondary }]}>
                    Appuyez sur "Révéler" pour afficher votre phrase de récupération
                  </Text>
                  
                  {/* Bouton Révéler centré dans la zone cachée */}
                  <TouchableOpacity
                    style={[styles.revealButton, { backgroundColor: theme.colors.primary }]}
                    onPress={handleReveal}
                  >
                    <Eye size={16} color="white" />
                    <Text style={styles.revealButtonText}>
                      Révéler
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {/* Bouton Masquer quand révélé */}
              {isRevealed && (
                <View style={styles.revealedActions}>
                  <TouchableOpacity
                    style={[styles.hideButton, { backgroundColor: theme.colors.textSecondary + '20' }]}
                    onPress={() => setIsRevealed(false)}
                  >
                    <EyeOff size={16} color={theme.colors.textSecondary} />
                    <Text style={[styles.hideButtonText, { color: theme.colors.textSecondary }]}>
                      Masquer
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* Security Tips */}
          <View style={styles.tipsSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Conseils de sécurité
            </Text>
            
            <View style={styles.tipsList}>
              <View style={styles.tipItem}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={[styles.tipText, { color: theme.colors.textSecondary }]}>
                  Notez cette phrase sur papier et stockez-la dans un endroit sûr
                </Text>
              </View>
              
              <View style={styles.tipItem}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={[styles.tipText, { color: theme.colors.textSecondary }]}>
                  Ne la partagez jamais avec personne, même pas avec le support
                </Text>
              </View>
              
              <View style={styles.tipItem}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={[styles.tipText, { color: theme.colors.textSecondary }]}>
                  Évitez de la stocker numériquement (photos, emails, cloud)
                </Text>
              </View>
              
              <View style={styles.tipItem}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={[styles.tipText, { color: theme.colors.textSecondary }]}>
                  Vérifiez que personne ne regarde votre écran
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <SecondaryButton
            title="Copier"
            onPress={handleCopySeedPhrase}
            icon={Copy}
            disabled={!isRevealed}
          />
          
          <PrimaryButton
            title="Fermer"
            onPress={handleClose}
          />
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
  headerText: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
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
  warningCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  warningText: {
    flex: 1,
    marginLeft: 12,
  },
  warningTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  warningDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  seedPhraseSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  seedPhraseContainer: {
    borderRadius: 16,
    padding: 20,
    minHeight: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  hiddenState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  hiddenText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    lineHeight: 24,
  },
  revealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  revealButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  revealedActions: {
    alignItems: 'center',
    marginTop: 16,
  },
  hideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  hideButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  tipsSection: {
    marginBottom: 20,
  },
  tipsList: {
    marginTop: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tipBullet: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#666',
    marginRight: 12,
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
});