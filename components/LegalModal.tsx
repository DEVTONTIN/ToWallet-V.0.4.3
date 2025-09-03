import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { X, FileText, Shield, Cookie, Check } from 'lucide-react-native';

const { height: screenHeight } = Dimensions.get('window');

interface LegalModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function LegalModal({ visible, onAccept, onDecline }: LegalModalProps) {
  const { theme } = useTheme();
  const router = useRouter();
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedCookies, setAcceptedCookies] = useState(false);

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 20;
    
    if (isCloseToBottom && !hasScrolledToBottom) {
      setHasScrolledToBottom(true);
    }
  };

  const handleViewTerms = () => {
    router.push('/terms');
  };

  const handleViewPrivacy = () => {
    router.push('/privacy');
  };

  const handleViewCookies = () => {
    router.push('/cookies');
  };

  const canAccept = acceptedTerms && acceptedPrivacy && acceptedCookies && hasScrolledToBottom;

  const handleAccept = () => {
    if (canAccept) {
      // Save acceptance to localStorage
      const acceptance = {
        terms: true,
        privacy: true,
        cookies: true,
        timestamp: Date.now(),
      };
      
      try {
        localStorage.setItem('legalAcceptance', JSON.stringify(acceptance));
      } catch (error) {
        console.error('Error saving legal acceptance:', error);
      }
      
      onAccept();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onDecline}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Conditions d'utilisation
          </Text>
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
            onPress={onDecline}
          >
            <X size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView
          style={styles.content}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={true}
        >
          {/* Welcome Message */}
          <View style={[styles.welcomeCard, { backgroundColor: theme.colors.primary + '10' }]}>
            <Text style={[styles.welcomeTitle, { color: theme.colors.primary }]}>
              Bienvenue sur ToWallet
            </Text>
            <Text style={[styles.welcomeText, { color: theme.colors.text }]}>
              Avant de commencer, veuillez prendre connaissance et accepter nos conditions d'utilisation, 
              notre politique de confidentialité et nos paramètres de cookies.
            </Text>
          </View>

          {/* Terms of Service */}
          <View style={[styles.legalSection, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.sectionHeader}>
              <FileText size={20} color={theme.colors.primary} />
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Conditions d'utilisation
              </Text>
            </View>
            
            <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
              En utilisant ToWallet, vous acceptez nos conditions d'utilisation qui définissent 
              vos droits et responsabilités lors de l'utilisation de notre service de portefeuille 
              de cryptomonnaies.
            </Text>

            <View style={styles.sectionActions}>
              <TouchableOpacity
                style={[styles.viewButton, { backgroundColor: theme.colors.primary + '20' }]}
                onPress={handleViewTerms}
              >
                <Text style={[styles.viewButtonText, { color: theme.colors.primary }]}>
                  Lire les conditions
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAcceptedTerms(!acceptedTerms)}
              >
                <View style={[
                  styles.checkbox,
                  {
                    backgroundColor: acceptedTerms ? theme.colors.primary : 'transparent',
                    borderColor: acceptedTerms ? theme.colors.primary : theme.colors.border,
                  }
                ]}>
                  {acceptedTerms && <Check size={14} color="white" />}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  J'accepte les conditions d'utilisation
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Privacy Policy */}
          <View style={[styles.legalSection, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Shield size={20} color={theme.colors.success} />
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Politique de confidentialité
              </Text>
            </View>
            
            <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
              Notre politique de confidentialité explique comment nous collectons, utilisons et 
              protégeons vos données personnelles. Nous respectons votre vie privée et appliquons 
              les meilleures pratiques de sécurité.
            </Text>

            <View style={styles.sectionActions}>
              <TouchableOpacity
                style={[styles.viewButton, { backgroundColor: theme.colors.success + '20' }]}
                onPress={handleViewPrivacy}
              >
                <Text style={[styles.viewButtonText, { color: theme.colors.success }]}>
                  Lire la politique
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAcceptedPrivacy(!acceptedPrivacy)}
              >
                <View style={[
                  styles.checkbox,
                  {
                    backgroundColor: acceptedPrivacy ? theme.colors.success : 'transparent',
                    borderColor: acceptedPrivacy ? theme.colors.success : theme.colors.border,
                  }
                ]}>
                  {acceptedPrivacy && <Check size={14} color="white" />}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  J'accepte la politique de confidentialité
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Cookie Policy */}
          <View style={[styles.legalSection, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Cookie size={20} color={theme.colors.warning} />
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Politique des cookies
              </Text>
            </View>
            
            <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
              Nous utilisons des cookies et des technologies similaires pour améliorer votre expérience, 
              analyser l'utilisation de notre application et personnaliser le contenu. Vous pouvez 
              gérer vos préférences à tout moment.
            </Text>

            <View style={styles.sectionActions}>
              <TouchableOpacity
                style={[styles.viewButton, { backgroundColor: theme.colors.warning + '20' }]}
                onPress={handleViewCookies}
              >
                <Text style={[styles.viewButtonText, { color: theme.colors.warning }]}>
                  Gérer les cookies
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAcceptedCookies(!acceptedCookies)}
              >
                <View style={[
                  styles.checkbox,
                  {
                    backgroundColor: acceptedCookies ? theme.colors.warning : 'transparent',
                    borderColor: acceptedCookies ? theme.colors.warning : theme.colors.border,
                  }
                ]}>
                  {acceptedCookies && <Check size={14} color="white" />}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  J'accepte l'utilisation des cookies
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Scroll Indicator */}
          {!hasScrolledToBottom && (
            <View style={[styles.scrollIndicator, { backgroundColor: theme.colors.primary + '10' }]}>
              <Text style={[styles.scrollText, { color: theme.colors.primary }]}>
                ↓ Faites défiler pour continuer ↓
              </Text>
            </View>
          )}

          {/* Summary */}
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.primary + '10' }]}>
            <Text style={[styles.summaryTitle, { color: theme.colors.primary }]}>
              Résumé de vos choix
            </Text>
            
            <View style={styles.summaryList}>
              <View style={styles.summaryItem}>
                <View style={[
                  styles.summaryCheckbox,
                  { backgroundColor: acceptedTerms ? theme.colors.primary : theme.colors.border }
                ]}>
                  {acceptedTerms && <Check size={12} color="white" />}
                </View>
                <Text style={[styles.summaryText, { color: theme.colors.text }]}>
                  Conditions d'utilisation acceptées
                </Text>
              </View>

              <View style={styles.summaryItem}>
                <View style={[
                  styles.summaryCheckbox,
                  { backgroundColor: acceptedPrivacy ? theme.colors.success : theme.colors.border }
                ]}>
                  {acceptedPrivacy && <Check size={12} color="white" />}
                </View>
                <Text style={[styles.summaryText, { color: theme.colors.text }]}>
                  Politique de confidentialité acceptée
                </Text>
              </View>

              <View style={styles.summaryItem}>
                <View style={[
                  styles.summaryCheckbox,
                  { backgroundColor: acceptedCookies ? theme.colors.warning : theme.colors.border }
                ]}>
                  {acceptedCookies && <Check size={12} color="white" />}
                </View>
                <Text style={[styles.summaryText, { color: theme.colors.text }]}>
                  Utilisation des cookies acceptée
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.declineButton, { backgroundColor: theme.colors.error }]}
            onPress={onDecline}
          >
            <Text style={styles.declineButtonText}>
              Refuser et quitter
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.acceptAllButton,
              {
                backgroundColor: canAccept ? theme.colors.success : theme.colors.border,
                opacity: canAccept ? 1 : 0.6,
              }
            ]}
            onPress={handleAccept}
            disabled={!canAccept}
          >
            <Text style={styles.acceptAllButtonText}>
              Accepter et continuer
            </Text>
          </TouchableOpacity>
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
  title: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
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
  welcomeCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  welcomeTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    lineHeight: 24,
  },
  legalSection: {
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  sectionText: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
    marginBottom: 16,
  },
  sectionActions: {
    gap: 12,
  },
  viewButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxText: {
    fontSize: 15,
    fontFamily: 'Inter-Medium',
    flex: 1,
  },
  scrollIndicator: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 16,
  },
  scrollText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
  },
  summaryList: {
    gap: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryCheckbox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    gap: 12,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  declineButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  acceptAllButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  acceptAllButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});