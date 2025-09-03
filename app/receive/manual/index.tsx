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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ArrowLeft, Copy, QrCode, Info, TriangleAlert as AlertTriangle, Check, Hash, Wallet, Clock, FileText, Shield } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';
import QRCode from 'react-native-qrcode-svg';
import { authService } from '@/services/authService';

const { width } = Dimensions.get('window');
const QR_SIZE = Math.min(width - 100, 200);

// Adresse de dépôt commune pour tous les utilisateurs
const COMMON_DEPOSIT_ADDRESS = 'UQCP0lUbs-Z5Q5saNmRH0WLqL8c0StIw0sGYlKcPdxuFMosC';

export default function ManualDepositScreen() {
  const { theme } = useTheme();
  const { activeWallet } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();

  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [walletInfo, setWalletInfo] = useState<any>(null);

  useEffect(() => {
    loadCurrentUser();
    loadWalletInfo();
  }, []);

  useEffect(() => {
    // Reset copied states after 3 seconds
    if (copiedAddress) {
      const timer = setTimeout(() => {
        setCopiedAddress(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [copiedAddress]);

  useEffect(() => {
    if (copiedId) {
      const timer = setTimeout(() => {
        setCopiedId(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [copiedId]);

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

  const handleCopyAddress = async () => {
    try {
      await clipboardService.copyToClipboard(COMMON_DEPOSIT_ADDRESS);
      setCopiedAddress(true);
      Alert.alert(t('success'), 'Adresse de dépôt copiée');
    } catch (error) {
      Alert.alert(t('error'), 'Impossible de copier l\'adresse');
    }
  };

  const handleCopyInternalId = async () => {
    const internalIdToUse = walletInfo?.internal_id || activeWallet?.internalId;
    
    if (internalIdToUse) {
      try {
        await clipboardService.copyToClipboard(internalIdToUse);
        setCopiedId(true);
        Alert.alert(t('success'), `ID interne ${internalIdToUse} copié`);
      } catch (error) {
        Alert.alert(t('error'), 'Impossible de copier l\'ID');
      }
    }
  };

  const displayInternalId = walletInfo?.internal_id || activeWallet?.internalId;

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
          Dépôt Manuel
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Warning Card */}
        <View style={[styles.warningCard, { backgroundColor: theme.colors.error + '10' }]}>
          <View style={styles.warningHeader}>
            <AlertTriangle size={20} color={theme.colors.error} />
            <Text style={[styles.warningTitle, { color: theme.colors.error }]}>
              ⚠️ IMPORTANT - ÉVITER LA PERTE DE FONDS
            </Text>
          </View>
          
          <Text style={[styles.warningText, { color: theme.colors.text }]}>
            <Text style={styles.bold}>OBLIGATOIRE :</Text> Vous DEVEZ inclure votre ID interne dans le tag/memo de la transaction, sinon vos fonds peuvent être perdus définitivement.
          </Text>
        </View>

        {/* Processing Time */}
        <View style={[styles.timeCard, { backgroundColor: theme.colors.warning + '10' }]}>
          <Clock size={20} color={theme.colors.warning} />
          <View style={styles.timeInfo}>
            <Text style={[styles.timeTitle, { color: theme.colors.warning }]}>
              Délai de Traitement
            </Text>
            <Text style={[styles.timeDescription, { color: theme.colors.text }]}>
              Les dépôts manuels sont traités dans un délai de 12 à 24 heures après confirmation sur la blockchain.
            </Text>
          </View>
        </View>

        {/* Step 1: Copy Internal ID */}
        <View style={[styles.stepCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.stepHeader}>
            <View style={[styles.stepNumber, { backgroundColor: theme.colors.error }]}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              Copiez votre ID Interne
            </Text>
          </View>
          
          <View style={[styles.internalIdContainer, { backgroundColor: theme.colors.error + '15' }]}>
            <View style={styles.internalIdHeader}>
              <Hash size={20} color={theme.colors.error} />
              <Text style={[styles.internalIdLabel, { color: theme.colors.error }]}>
                À INCLURE DANS LE TAG/MEMO
              </Text>
            </View>
            
            <View style={[styles.internalIdBox, { backgroundColor: theme.colors.error + '20' }]}>
              <Text style={[styles.internalId, { color: theme.colors.error }]}>
                {displayInternalId}
              </Text>
            </View>

            <TouchableOpacity 
              style={[
                styles.copyIdButton, 
                { 
                  backgroundColor: copiedId ? theme.colors.success : theme.colors.error
                }
              ]}
              onPress={handleCopyInternalId}
            >
              {copiedId ? (
                <View style={styles.copyButtonContent}>
                  <Check size={16} color="white" />
                  <Text style={styles.copyButtonText}>
                    ID Copié
                  </Text>
                </View>
              ) : (
                <View style={styles.copyButtonContent}>
                  <Copy size={16} color="white" />
                  <Text style={styles.copyButtonText}>
                    Copier l'ID
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Step 2: Copy Deposit Address */}
        <View style={[styles.stepCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.stepHeader}>
            <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              Copiez l'Adresse de Dépôt
            </Text>
          </View>
          
          <View style={styles.addressSection}>
            <View style={[
              styles.qrContainer, 
              { 
                backgroundColor: theme.colors.background,
                alignSelf: 'center',
              }
            ]}>
              <QRCode
                value={COMMON_DEPOSIT_ADDRESS}
                size={QR_SIZE}
                color={theme.colors.text}
                backgroundColor="transparent"
                logo={{
                  uri: 'https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png',
                }}
                logoSize={32}
                logoBackgroundColor="white"
                logoBorderRadius={16}
              />
            </View>
            
            <View style={[styles.addressBox, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.fullAddressText, { color: theme.colors.text }]}>
                {COMMON_DEPOSIT_ADDRESS}
              </Text>
            </View>
            
            <TouchableOpacity 
              style={[
                styles.copyAddressButton, 
                { 
                  backgroundColor: copiedAddress ? theme.colors.success : theme.colors.primary
                }
              ]}
              onPress={handleCopyAddress}
            >
              {copiedAddress ? (
                <View style={styles.copyButtonContent}>
                  <Check size={16} color="white" />
                  <Text style={styles.copyButtonText}>
                    Adresse copiée
                  </Text>
                </View>
              ) : (
                <View style={styles.copyButtonContent}>
                  <Copy size={16} color="white" />
                  <Text style={styles.copyButtonText}>
                    Copier l'adresse
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Step 3: Instructions */}
        <View style={[styles.stepCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.stepHeader}>
            <View style={[styles.stepNumber, { backgroundColor: theme.colors.warning }]}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              Suivez les Instructions
            </Text>
          </View>
          
          <View style={styles.instructionsList}>
            <View style={styles.instructionItem}>
              <Text style={[styles.instructionNumber, { color: theme.colors.text }]}>1.</Text>
              <Text style={[styles.instructionText, { color: theme.colors.text }]}>
                Ouvrez votre exchange ou wallet externe
              </Text>
            </View>
            
            <View style={styles.instructionItem}>
              <Text style={[styles.instructionNumber, { color: theme.colors.text }]}>2.</Text>
              <Text style={[styles.instructionText, { color: theme.colors.text }]}>
                Collez l'adresse de dépôt dans le champ destinataire
              </Text>
            </View>
            
            <View style={styles.instructionItem}>
              <Text style={[styles.instructionNumber, { color: theme.colors.error }]}>3.</Text>
              <Text style={[styles.instructionText, { color: theme.colors.text }]}>
                <Text style={[styles.bold, { color: theme.colors.error }]}>OBLIGATOIRE :</Text> Collez votre ID interne ({displayInternalId}) dans le champ "Tag", "Memo" ou "Message"
              </Text>
            </View>
            
            <View style={styles.instructionItem}>
              <Text style={[styles.instructionNumber, { color: theme.colors.text }]}>4.</Text>
              <Text style={[styles.instructionText, { color: theme.colors.text }]}>
                Envoyez vos cryptomonnaies (FRE, TON, USDT ou BTC)
              </Text>
            </View>
            
            <View style={styles.instructionItem}>
              <Text style={[styles.instructionNumber, { color: theme.colors.text }]}>5.</Text>
              <Text style={[styles.instructionText, { color: theme.colors.text }]}>
                Attendez la confirmation (12-24 heures)
              </Text>
            </View>
          </View>
        </View>

        {/* Example */}
        <View style={[styles.exampleCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <View style={styles.exampleHeader}>
            <Info size={20} color={theme.colors.primary} />
            <Text style={[styles.exampleTitle, { color: theme.colors.primary }]}>
              Exemple de Tag/Memo
            </Text>
          </View>
          
          <View style={[styles.exampleBox, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.exampleLabel, { color: theme.colors.textSecondary }]}>
              Tag/Memo à saisir :
            </Text>
            <Text style={[styles.exampleValue, { color: theme.colors.primary }]}>
              {displayInternalId}
            </Text>
          </View>
          
          <Text style={[styles.exampleNote, { color: theme.colors.primary }]}>
            Copiez exactement cet ID dans le champ "Tag", "Memo" ou "Message" de votre wallet/exchange
          </Text>
        </View>

        {/* Processing Info */}
        <View style={[styles.processingCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.processingHeader}>
            <Clock size={20} color={theme.colors.warning} />
            <Text style={[styles.processingTitle, { color: theme.colors.text }]}>
              Traitement des Dépôts
            </Text>
          </View>
          
          <View style={styles.processingSteps}>
            <View style={styles.processingStep}>
              <View style={[styles.processingStepIcon, { backgroundColor: theme.colors.primary + '20' }]}>
                <FileText size={16} color={theme.colors.primary} />
              </View>
              <View style={styles.processingStepContent}>
                <Text style={[styles.processingStepTitle, { color: theme.colors.text }]}>
                  Envoi de la transaction
                </Text>
                <Text style={[styles.processingStepDescription, { color: theme.colors.textSecondary }]}>
                  Vous envoyez depuis votre exchange/wallet
                </Text>
              </View>
              <Text style={[styles.processingStepTime, { color: theme.colors.textSecondary }]}>
                Immédiat
              </Text>
            </View>
            
            <View style={styles.processingStep}>
              <View style={[styles.processingStepIcon, { backgroundColor: theme.colors.warning + '20' }]}>
                <Shield size={16} color={theme.colors.warning} />
              </View>
              <View style={styles.processingStepContent}>
                <Text style={[styles.processingStepTitle, { color: theme.colors.text }]}>
                  Confirmation blockchain
                </Text>
                <Text style={[styles.processingStepDescription, { color: theme.colors.textSecondary }]}>
                  Attente des confirmations réseau
                </Text>
              </View>
              <Text style={[styles.processingStepTime, { color: theme.colors.textSecondary }]}>
                5-30 min
              </Text>
            </View>
            
            <View style={styles.processingStep}>
              <View style={[styles.processingStepIcon, { backgroundColor: theme.colors.success + '20' }]}>
                <Wallet size={16} color={theme.colors.success} />
              </View>
              <View style={styles.processingStepContent}>
                <Text style={[styles.processingStepTitle, { color: theme.colors.text }]}>
                  Crédit sur votre compte
                </Text>
                <Text style={[styles.processingStepDescription, { color: theme.colors.textSecondary }]}>
                  Vérification et ajout à votre solde
                </Text>
              </View>
              <Text style={[styles.processingStepTime, { color: theme.colors.textSecondary }]}>
                12-24h
              </Text>
            </View>
          </View>
        </View>

        {/* Security Warnings */}
        <View style={[styles.securityCard, { backgroundColor: theme.colors.warning + '10' }]}>
          <View style={styles.securityHeader}>
            <AlertTriangle size={20} color={theme.colors.warning} />
            <Text style={[styles.securityTitle, { color: theme.colors.warning }]}>
              Avertissements de Sécurité
            </Text>
          </View>
          
          <View style={styles.securityList}>
            <View style={styles.securityItem}>
              <Text style={[styles.securityBullet, { color: theme.colors.text }]}>•</Text>
              <Text style={[styles.securityText, { color: theme.colors.text }]}>
                <Text style={styles.bold}>ID obligatoire :</Text> Toujours inclure votre ID interne dans le tag/memo
              </Text>
            </View>
            <View style={styles.securityItem}>
              <Text style={[styles.securityBullet, { color: theme.colors.text }]}>•</Text>
              <Text style={[styles.securityText, { color: theme.colors.text }]}>
                <Text style={styles.bold}>Adresse unique :</Text> Utilisez uniquement l'adresse fournie ci-dessus
              </Text>
            </View>
            <View style={styles.securityItem}>
              <Text style={[styles.securityBullet, { color: theme.colors.text }]}>•</Text>
              <Text style={[styles.securityText, { color: theme.colors.text }]}>
                <Text style={styles.bold}>Cryptos supportées :</Text> Envoyez seulement FRE, TON, USDT ou BTC
              </Text>
            </View>
            <View style={styles.securityItem}>
              <Text style={[styles.securityBullet, { color: theme.colors.text }]}>•</Text>
              <Text style={[styles.securityText, { color: theme.colors.text }]}>
                <Text style={styles.bold}>Double vérification :</Text> Vérifiez l'adresse et l'ID avant d'envoyer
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

      {/* Footer Actions */}
      <View style={styles.footer}>
        <SecondaryButton
          title="Copier l'Adresse"
          onPress={handleCopyAddress}
          icon={Copy}
        />
        <PrimaryButton
          title="Copier l'ID Interne"
          onPress={handleCopyInternalId}
          icon={Hash}
        />
      </View>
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
  warningCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    flex: 1,
  },
  warningText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  bold: {
    fontFamily: 'Inter-Bold',
  },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  timeInfo: {
    flex: 1,
  },
  timeTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  timeDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  stepCard: {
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
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  stepTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    flex: 1,
  },
  internalIdContainer: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  internalIdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  internalIdLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  internalIdBox: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  internalId: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    letterSpacing: 3,
  },
  copyIdButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  copyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  copyButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  addressSection: {
    alignItems: 'center',
  },
  qrContainer: {
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 12,
  },
  addressBox: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    width: '100%',
  },
  fullAddressText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    lineHeight: 18,
  },
  copyAddressButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionsList: {
    gap: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  instructionNumber: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    width: 20,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  exampleCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  exampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  exampleTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  exampleBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  exampleLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginBottom: 4,
  },
  exampleValue: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    letterSpacing: 2,
    textAlign: 'center',
  },
  exampleNote: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 16,
  },
  processingCard: {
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
  processingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  processingTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  processingSteps: {
    gap: 16,
  },
  processingStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  processingStepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processingStepContent: {
    flex: 1,
  },
  processingStepTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  processingStepDescription: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  processingStepTime: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  securityCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  securityTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  securityList: {
    gap: 8,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  securityBullet: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    width: 12,
  },
  securityText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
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
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
});