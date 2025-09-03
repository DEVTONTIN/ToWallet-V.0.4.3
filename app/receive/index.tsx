import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ArrowLeft, Zap, Clock, Smartphone, FileText, ArrowRight, Info } from 'lucide-react-native';
import { authService } from '@/services/authService';

const { width } = Dimensions.get('window');

export default function ReceiveScreen() {
  const { theme } = useTheme();
  const { activeWallet } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [walletInfo, setWalletInfo] = useState<any>(null);

  useEffect(() => {
    loadCurrentUser();
    loadWalletInfo();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = authService.getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadWalletInfo = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      
      if (currentUser) {
        const info = await authService.getWalletInfo(currentUser.id);
        if (info) {
          setWalletInfo(info);
        }
      }
    } catch (error) {
      console.error('Error loading wallet info:', error);
    }
  };

  const handleTonConnectDeposit = () => {
    router.push('/receive/tonconnect');
  };

  const handleManualDeposit = () => {
    router.push('/receive/manual');
  };

  if (!activeWallet) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {t('receive')}
          </Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Portefeuille non disponible. Veuillez vous connecter.
          </Text>
          <PrimaryButton
            title="Retour"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Recevoir des Cryptos
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <Info size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.primary }]}>
            Choisissez votre méthode de dépôt préférée
          </Text>
        </View>

        {/* TON Connect Option */}
        <TouchableOpacity
          style={[styles.optionCard, { backgroundColor: theme.colors.surface }]}
          onPress={handleTonConnectDeposit}
          activeOpacity={0.7}
        >
          <View style={styles.optionHeader}>
            <View style={[styles.optionIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <Smartphone size={32} color={theme.colors.success} />
            </View>
            <View style={styles.optionBadge}>
              <Zap size={12} color="white" />
              <Text style={styles.optionBadgeText}>INSTANTANÉ</Text>
            </View>
          </View>

          <View style={styles.optionContent}>
            <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
              Dépôt avec TON Connect
            </Text>
            <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
              Connectez votre wallet TON pour des dépôts automatiques et sécurisés
            </Text>

            <View style={styles.optionFeatures}>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.success }]}>✓</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  ID interne automatiquement inclus
                </Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.success }]}>✓</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  Aucun risque d'erreur
                </Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.success }]}>✓</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  Confirmation instantanée
                </Text>
              </View>
            </View>

            <View style={styles.optionFooter}>
              <Text style={[styles.optionTime, { color: theme.colors.success }]}>
                ⚡ Instantané
              </Text>
              <ArrowRight size={16} color={theme.colors.primary} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Manual Deposit Option */}
        <TouchableOpacity
          style={[styles.optionCard, { backgroundColor: theme.colors.surface }]}
          onPress={handleManualDeposit}
          activeOpacity={0.7}
        >
          <View style={styles.optionHeader}>
            <View style={[styles.optionIcon, { backgroundColor: theme.colors.warning + '20' }]}>
              <FileText size={32} color={theme.colors.warning} />
            </View>
            <View style={[styles.optionBadge, { backgroundColor: theme.colors.warning }]}>
              <Clock size={12} color="white" />
              <Text style={styles.optionBadgeText}>12-24H</Text>
            </View>
          </View>

          <View style={styles.optionContent}>
            <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
              Dépôt Manuel
            </Text>
            <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
              Envoyez depuis un exchange ou un autre wallet avec votre ID interne
            </Text>

            <View style={styles.optionFeatures}>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.warning }]}>•</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  Copier l'adresse de dépôt
                </Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.warning }]}>•</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  Inclure votre ID interne dans le tag/memo
                </Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={[styles.featureBullet, { color: theme.colors.warning }]}>•</Text>
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  Attendre la confirmation (12-24h)
                </Text>
              </View>
            </View>

            <View style={styles.optionFooter}>
              <Text style={[styles.optionTime, { color: theme.colors.warning }]}>
                ⏱️ 12-24 heures
              </Text>
              <ArrowRight size={16} color={theme.colors.primary} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Comparison Table */}
        <View style={[styles.comparisonCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.comparisonTitle, { color: theme.colors.text }]}>
            Comparaison des méthodes
          </Text>
          
          <View style={styles.comparisonTable}>
            <View style={styles.comparisonRow}>
              <Text style={[styles.comparisonLabel, { color: theme.colors.textSecondary }]}>
                Vitesse
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.success }]}>
                Instantané
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.warning }]}>
                12-24h
              </Text>
            </View>
            
            <View style={styles.comparisonRow}>
              <Text style={[styles.comparisonLabel, { color: theme.colors.textSecondary }]}>
                Sécurité
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.success }]}>
                Automatique
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.warning }]}>
                Manuelle
              </Text>
            </View>
            
            <View style={styles.comparisonRow}>
              <Text style={[styles.comparisonLabel, { color: theme.colors.textSecondary }]}>
                Complexité
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.success }]}>
                Simple
              </Text>
              <Text style={[styles.comparisonValue, { color: theme.colors.warning }]}>
                Avancée
              </Text>
            </View>
          </View>
        </View>

        {/* Supported Assets */}
        <View style={[styles.supportedAssetsCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.supportedTitle, { color: theme.colors.text }]}>
            Cryptomonnaies Supportées
          </Text>
          
          <View style={styles.assetsList}>
            <View style={styles.assetItem}>
              <Text style={[styles.assetSymbol, { color: theme.colors.success }]}>FRE</Text>
              <Text style={[styles.assetName, { color: theme.colors.textSecondary }]}>Franc Numérique</Text>
            </View>
            <View style={styles.assetItem}>
              <Text style={[styles.assetSymbol, { color: theme.colors.primary }]}>TON</Text>
              <Text style={[styles.assetName, { color: theme.colors.textSecondary }]}>Toncoin</Text>
            </View>
            <View style={styles.assetItem}>
              <Text style={[styles.assetSymbol, { color: theme.colors.success }]}>USDT</Text>
              <Text style={[styles.assetName, { color: theme.colors.textSecondary }]}>Tether USD</Text>
            </View>
            <View style={styles.assetItem}>
              <Text style={[styles.assetSymbol, { color: theme.colors.warning }]}>BTC</Text>
              <Text style={[styles.assetName, { color: theme.colors.textSecondary }]}>Bitcoin</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter-SemiBold',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 20,
  },
  errorText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginBottom: 20,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
  optionCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  optionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  optionBadgeText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    textTransform: 'uppercase',
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
    marginBottom: 16,
  },
  optionFeatures: {
    marginBottom: 16,
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureBullet: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    width: 16,
  },
  featureText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  optionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  optionTime: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  comparisonCard: {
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
  comparisonTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  comparisonTable: {
    gap: 12,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  comparisonLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  comparisonValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
  },
  supportedAssetsCard: {
    padding: 16,
    borderRadius: 12,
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
  supportedTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
    textAlign: 'center',
  },
  assetsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  assetItem: {
    alignItems: 'center',
    width: '48%',
    padding: 8,
  },
  assetSymbol: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  assetName: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});