import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { TonConnectButton, useTonConnectUI, useTonAddress } from '@tonconnect/ui-react';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ArrowLeft, Smartphone, Check, X, ChevronDown, Hash, DollarSign, Send, Info, TriangleAlert as AlertTriangle, CircleCheck, Zap } from 'lucide-react-native';
import { jettonService } from '@/services/jettonService';
import { transactionService } from '@/services/transactionService';
import { supabase } from '@/services/supabaseClient';
import { authService } from '@/services/authService';

interface DepositForm {
  amount: string;
  asset: 'FRE' | 'TON' | 'USDT' | 'BTC';
}

export default function TonConnectDepositScreen() {
  const { theme } = useTheme();
  const { activeWallet, updateBalanceAfterTransaction, refreshBalance } = useWallet();
  const [tonConnectUI] = useTonConnectUI();
  const userFriendlyAddress = useTonAddress();
  const router = useRouter();
  
  const [depositForm, setDepositForm] = useState<DepositForm>({
    amount: '',
    asset: 'FRE'
  });
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successData, setSuccessData] = useState<any>(null);
  const [walletInfo, setWalletInfo] = useState<any>(null);
  
  const COMMON_DEPOSIT_ADDRESS = 'UQBvI0aFLnw2QbZgjMPCLRdtRHxhUyinQudg6sdiohIwg5jL';
  
  const assets = [
    { id: 'fre', symbol: 'FRE', name: 'Franc Numérique' },
    { id: 'ton', symbol: 'TON', name: 'Toncoin' },
    { id: 'usdt', symbol: 'USDT', name: 'Tether USD' },
    { id: 'btc', symbol: 'BTC', name: 'Bitcoin' },
  ];

  useEffect(() => {
    loadWalletInfo();
  }, []);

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

  const handleAssetSelect = (asset: { symbol: 'FRE' | 'TON' | 'USDT' | 'BTC' }) => {
    setDepositForm(prev => ({ ...prev, asset: asset.symbol }));
    setShowAssetSelector(false);
  };

  const handleConfirmDeposit = async () => {
    try {
      if (!depositForm.amount || parseFloat(depositForm.amount) <= 0) {
        Alert.alert('Erreur', 'Veuillez entrer un montant valide');
        return;
      }

      if (!userFriendlyAddress) {
        Alert.alert('Erreur', 'Wallet TON non connecté');
        return;
      }

      const internalId = walletInfo?.internal_id || activeWallet?.internalId;
      if (!internalId) {
        Alert.alert('Erreur', 'ID interne introuvable');
        return;
      }

      setIsLoading(true);

      const requestedAmount = parseFloat(depositForm.amount);
      
      const depositResult = await jettonService.createDepositIntent(
        depositForm.asset,
        requestedAmount,
        userFriendlyAddress,
        internalId
      );

      if (!depositResult.success) {
        setErrorMessage(depositResult.error || 'Impossible de créer le dépôt');
        setShowErrorModal(true);
        return;
      }

      console.log('Sending TON Connect transaction:', depositResult.transaction);

      // Envoyer la transaction via TON Connect UI
      const result = await tonConnectUI.sendTransaction(depositResult.transaction);

      if (result) {
        // Récupérer les informations de l'utilisateur et du wallet
        const currentUser = authService.getCurrentUser();
        if (!currentUser) {
          setErrorMessage('Utilisateur non connecté');
          setShowErrorModal(true);
          return;
        }

        // Récupérer le wallet actif
        const { data: wallets, error: walletsError } = await supabase
          .from('wallets')
          .select('id')
          .eq('user_id', currentUser.id)
          .eq('is_active', true)
          .limit(1);
        
        if (walletsError || !wallets || wallets.length === 0) {
          console.error('Erreur récupération wallet:', walletsError);
          setErrorMessage('Impossible de trouver votre portefeuille actif');
          setShowErrorModal(true);
          return;
        }
        
        const walletId = wallets[0].id;

        // Créditer immédiatement le montant au portefeuille de l'utilisateur
        await updateBalanceAfterTransaction(depositForm.asset, requestedAmount, true);
        
        // Créer une transaction dans l'historique
        const transactionId = await transactionService.createTransaction(
          walletId,
          'received',
          depositForm.asset,
          requestedAmount,
          {
            fromAddress: userFriendlyAddress,
            toAddress: COMMON_DEPOSIT_ADDRESS,
            comment: `Dépôt TON Connect - ID: ${internalId}`,
            status: 'confirmed',
            hash: result.boc || 'tonconnect-' + Date.now()
          }
        );

        // Créer une notification pour informer l'utilisateur
        await supabase
          .from('notifications')
          .insert({
            user_id: currentUser.id,
            type: 'transaction',
            title: `Dépôt ${depositForm.asset} reçu`,
            message: `Vous avez reçu ${requestedAmount} ${depositForm.asset} via TON Connect. Votre solde a été mis à jour.`,
            data: {
              transaction_id: transactionId,
              amount: requestedAmount,
              asset: depositForm.asset,
              method: 'tonconnect',
              from_address: userFriendlyAddress,
              to_address: COMMON_DEPOSIT_ADDRESS,
              internal_id: internalId,
              status: 'confirmed'
            }
          });

        // Rafraîchir les soldes pour s'assurer de la cohérence
        await refreshBalance();
        
        // Afficher le modal de succès
        setSuccessData({
          amount: requestedAmount,
          asset: depositForm.asset,
          transactionId,
          intentId: depositResult.intentId
        });
        setShowSuccessModal(true);
      } else {
        setErrorMessage('Transaction annulée par l\'utilisateur');
        setShowErrorModal(true);
      }

    } catch (error) {
      console.error('Error in handleConfirmDeposit:', error);
      setErrorMessage('Une erreur est survenue lors du dépôt');
      setShowErrorModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  const formatAddress = (address: string) => {
    if (address.length <= 12) return address;
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  };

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
          Dépôt TON Connect
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Connection Status */}
        {!userFriendlyAddress ? (
          <View style={[styles.connectionCard, { backgroundColor: theme.colors.warning + '10' }]}>
            <View style={styles.connectionHeader}>
              <View style={[styles.connectionIcon, { backgroundColor: theme.colors.warning + '20' }]}>
                <Smartphone size={24} color={theme.colors.warning} />
              </View>
              <Text style={[styles.connectionTitle, { color: theme.colors.text }]}>
                Connecter votre Wallet TON
              </Text>
            </View>
            
            <Text style={[styles.connectionDescription, { color: theme.colors.textSecondary }]}>
              Connectez votre wallet TON (Tonkeeper, MyTonWallet, etc.) pour commencer
            </Text>

            <View style={styles.connectionSteps}>
              <View style={styles.stepItem}>
                <Text style={[styles.stepNumber, { backgroundColor: theme.colors.warning, color: 'white' }]}>1</Text>
                <Text style={[styles.stepText, { color: theme.colors.text }]}>
                  Cliquez sur "Connecter" ci-dessous
                </Text>
              </View>
              <View style={styles.stepItem}>
                <Text style={[styles.stepNumber, { backgroundColor: theme.colors.warning, color: 'white' }]}>2</Text>
                <Text style={[styles.stepText, { color: theme.colors.text }]}>
                  Choisissez votre wallet TON préféré
                </Text>
              </View>
              <View style={styles.stepItem}>
                <Text style={[styles.stepNumber, { backgroundColor: theme.colors.warning, color: 'white' }]}>3</Text>
                <Text style={[styles.stepText, { color: theme.colors.text }]}>
                  Autorisez la connexion dans votre wallet
                </Text>
              </View>
            </View>

            <View style={styles.connectButtonContainer}>
              {Platform.OS === 'web' ? (
                <TonConnectButton />
              ) : (
                <PrimaryButton
                  title="Connecter Wallet TON"
                  onPress={() => tonConnectUI.openModal()}
                  icon={Smartphone}
                />
              )}
            </View>
          </View>
        ) : (
          <>
            {/* Connected Status */}
            <View style={[styles.connectedCard, { backgroundColor: theme.colors.success + '10' }]}>
              <View style={styles.connectedHeader}>
                <View style={[styles.connectedIcon, { backgroundColor: theme.colors.success + '20' }]}>
                  <Check size={24} color={theme.colors.success} />
                </View>
                <View style={styles.connectedInfo}>
                  <Text style={[styles.connectedTitle, { color: theme.colors.text }]}>
                    Wallet TON Connecté
                  </Text>
                  <Text style={[styles.connectedAddress, { color: theme.colors.textSecondary }]}>
                    {formatAddress(userFriendlyAddress)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Deposit Form */}
            <View style={[styles.formCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.formTitle, { color: theme.colors.text }]}>
                Configurer le Dépôt
              </Text>

              {/* Asset Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  Cryptomonnaie
                </Text>
                <TouchableOpacity
                  style={[styles.assetSelector, { 
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border 
                  }]}
                  onPress={() => setShowAssetSelector(true)}
                >
                  <Text style={[styles.assetText, { color: theme.colors.text }]}>
                    {depositForm.asset} - {assets.find(a => a.symbol === depositForm.asset)?.name}
                  </Text>
                  <ChevronDown size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  Montant à déposer
                </Text>
                <View style={[styles.amountContainer, { 
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border 
                }]}>
                  <TextInput
                    style={[styles.amountInput, { color: theme.colors.text }]}
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={depositForm.amount}
                    onChangeText={(text) => setDepositForm(prev => ({ ...prev, amount: text }))}
                    keyboardType="numeric"
                  />
                  <Text style={[styles.amountCurrency, { color: theme.colors.textSecondary }]}>
                    {depositForm.asset}
                  </Text>
                </View>
              </View>

              {/* Internal ID Display */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  ID Interne (automatiquement inclus)
                </Text>
                <View style={[styles.idDisplay, { 
                  backgroundColor: theme.colors.success + '10',
                  borderColor: theme.colors.success 
                }]}>
                  <Hash size={16} color={theme.colors.success} />
                  <Text style={[styles.idText, { color: theme.colors.success }]}>
                    {walletInfo?.internal_id || activeWallet?.internalId}
                  </Text>
                </View>
              </View>

              {/* Info automatique */}
              <View style={[styles.autoInfoCard, { backgroundColor: theme.colors.primary + '10' }]}>
                <Zap size={16} color={theme.colors.primary} />
                <Text style={[styles.autoInfoText, { color: theme.colors.primary }]}>
                  ✅ AUTOMATIQUE: Votre ID interne sera automatiquement inclus dans la transaction {depositForm.asset === 'TON' ? 'comme commentaire' : 'comme payload jetton'}.
                </Text>
              </View>
            </View>

            {/* Steps */}
            <View style={[styles.stepsCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.stepsTitle, { color: theme.colors.text }]}>
                Étapes du Dépôt
              </Text>
              
              <View style={styles.stepsList}>
                <View style={styles.step}>
                  <View style={[styles.stepIcon, { backgroundColor: theme.colors.primary }]}>
                    <Text style={styles.stepNumber}>1</Text>
                  </View>
                  <Text style={[styles.stepDescription, { color: theme.colors.text }]}>
                    Choisissez la cryptomonnaie et le montant
                  </Text>
                </View>
                
                <View style={styles.step}>
                  <View style={[styles.stepIcon, { backgroundColor: theme.colors.primary }]}>
                    <Text style={styles.stepNumber}>2</Text>
                  </View>
                  <Text style={[styles.stepDescription, { color: theme.colors.text }]}>
                    Confirmez la transaction dans votre wallet
                  </Text>
                </View>
                
                <View style={styles.step}>
                  <View style={[styles.stepIcon, { backgroundColor: theme.colors.primary }]}>
                    <Text style={styles.stepNumber}>3</Text>
                  </View>
                  <Text style={[styles.stepDescription, { color: theme.colors.text }]}>
                    Recevez instantanément vos fonds
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Footer Actions */}
      {userFriendlyAddress && (
        <View style={styles.footer}>
          <SecondaryButton
            title="Déconnecter"
            onPress={() => tonConnectUI.disconnect()}
          />
          <PrimaryButton
            title="Initier le Dépôt"
            onPress={handleConfirmDeposit}
            disabled={!depositForm.amount || parseFloat(depositForm.amount) <= 0}
            loading={isLoading}
            icon={Send}
          />
        </View>
      )}

      {/* Asset Selector Modal */}
      <Modal
        visible={showAssetSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssetSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.assetModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Choisir la cryptomonnaie
              </Text>
              <TouchableOpacity onPress={() => setShowAssetSelector(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.assetList} showsVerticalScrollIndicator={false}>
              {assets.map((asset) => (
                <TouchableOpacity
                  key={asset.id}
                  style={[
                    styles.assetItem,
                    {
                      backgroundColor: depositForm.asset === asset.symbol 
                        ? theme.colors.primary + '20' 
                        : 'transparent',
                      borderBottomColor: theme.colors.border,
                    }
                  ]}
                  onPress={() => handleAssetSelect(asset)}
                >
                  <View style={styles.assetItemContent}>
                    <Text style={[styles.assetItemSymbol, { color: theme.colors.text }]}>
                      {asset.symbol}
                    </Text>
                    <Text style={[styles.assetItemName, { color: theme.colors.textSecondary }]}>
                      {asset.name}
                    </Text>
                  </View>
                  {depositForm.asset === asset.symbol && (
                    <Check size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.resultModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.successIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <CircleCheck size={48} color={theme.colors.success} />
            </View>
            
            <Text style={[styles.resultTitle, { color: theme.colors.text }]}>
              Dépôt Réussi !
            </Text>
            
            <Text style={[styles.resultMessage, { color: theme.colors.textSecondary }]}>
              Votre dépôt de {successData?.amount} {successData?.asset} a été traité avec succès.
            </Text>
            
            <PrimaryButton
              title="Parfait !"
              onPress={() => {
                setShowSuccessModal(false);
                router.back();
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={showErrorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowErrorModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.resultModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.errorIcon, { backgroundColor: theme.colors.error + '20' }]}>
              <X size={48} color={theme.colors.error} />
            </View>
            
            <Text style={[styles.resultTitle, { color: theme.colors.text }]}>
              Dépôt Échoué
            </Text>
            
            <Text style={[styles.resultMessage, { color: theme.colors.textSecondary }]}>
              {errorMessage}
            </Text>
            
            <View style={styles.resultActions}>
              <SecondaryButton
                title="Fermer"
                onPress={() => setShowErrorModal(false)}
              />
              <PrimaryButton
                title="Réessayer"
                onPress={() => {
                  setShowErrorModal(false);
                  setErrorMessage('');
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  connectionCard: {
    padding: 20,
    borderRadius: 16,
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
  connectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  connectionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  connectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  connectionDescription: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
    marginBottom: 20,
  },
  connectionSteps: {
    marginBottom: 20,
    gap: 12,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  connectButtonContainer: {
    alignItems: 'center',
  },
  connectedCard: {
    padding: 20,
    borderRadius: 16,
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
  connectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectedIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  connectedInfo: {
    flex: 1,
  },
  connectedTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  connectedAddress: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  formCard: {
    padding: 20,
    borderRadius: 16,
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
  formTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  assetSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  assetText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    paddingVertical: 16,
  },
  amountCurrency: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  idDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  idText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    letterSpacing: 1,
  },
  autoInfoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  autoInfoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  stepsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  stepsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
  },
  stepsList: {
    gap: 16,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDescription: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  assetModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-SemiBold',
  },
  assetList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  assetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  assetItemContent: {
    flex: 1,
  },
  assetItemSymbol: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  assetItemName: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  resultModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  errorIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  resultTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  resultMessage: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  resultDetails: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    width: '100%',
  },
  resultDetailText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    textAlign: 'center',
  },
  resultActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
});