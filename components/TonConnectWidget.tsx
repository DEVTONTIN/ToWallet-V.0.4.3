import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Platform,
  Dimensions,
  ScrollView,
} from 'react-native';
import { TonConnectButton, useTonConnectUI, useTonAddress } from '@tonconnect/ui-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { jettonService } from '@/services/jettonService';
import { transactionService } from '@/services/transactionService';
import { supabase } from '@/services/supabaseClient';
import { authService } from '@/services/authService';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';
import { Smartphone, Wallet, X, Check, ChevronDown, Hash, DollarSign, Send, Info, TriangleAlert as AlertTriangle } from 'lucide-react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface TonConnectWidgetProps {
  onDepositSuccess?: () => void;
}

interface DepositForm {
  amount: string;
  asset: 'FRE' | 'TON' | 'USDT' | 'BTC';
}

export function TonConnectWidget({ onDepositSuccess }: TonConnectWidgetProps) {
  const { theme } = useTheme();
  const { activeWallet, updateBalanceAfterTransaction, refreshBalance } = useWallet();
  const [tonConnectUI] = useTonConnectUI();
  const userFriendlyAddress = useTonAddress();
  
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [depositForm, setDepositForm] = useState<DepositForm>({
    amount: '',
    asset: 'FRE'
  });
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [walletInfo, setWalletInfo] = useState<{ internal_id: string } | null>(null);
  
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
      if (activeWallet) {
        setWalletInfo({
          internal_id: activeWallet.internalId
        });
      }
    } catch (error) {
      console.error('Error loading wallet info:', error);
    }
  };

  const handleInitiateDeposit = () => {
    if (!userFriendlyAddress) {
      Alert.alert('Erreur', 'Veuillez d\'abord connecter votre wallet TON');
      return;
    }
    
    setShowDepositModal(true);
  };

  const handleConfirmDeposit = async () => {
    try {
      if (!depositForm.amount || parseFloat(depositForm.amount) <= 0) {
        Alert.alert('Erreur', 'Veuillez entrer un montant valide');
        return;
      }

      const internalId = walletInfo?.internal_id || activeWallet?.internalId;
      if (!internalId) {
        Alert.alert('Erreur', 'ID interne introuvable');
        return;
      }

      setIsLoading(true);

      // Tous les dépôts vont vers la même adresse commune
      const targetAddress = COMMON_DEPOSIT_ADDRESS;
      
      // Pour tous les actifs, envoyer un montant fixe de TON (0.1 TON)
      // Le serveur identifiera l'actif voulu via l'ID interne
      let amountInNano: number;
      const requestedAmount = parseFloat(depositForm.amount);
      
      const depositResult = await jettonService.createDepositIntent(
        depositForm.asset,
        requestedAmount,
        userFriendlyAddress,
        internalId
      );

      if (!depositResult.success) {
        Alert.alert('Erreur', depositResult.error || 'Impossible de créer le dépôt');
        return;
      }

      console.log('Sending TON Connect transaction:', depositResult.transaction);

      // Envoyer la transaction via TON Connect UI
      const result = await tonConnectUI.sendTransaction(depositResult.transaction);

      if (result) {
        // Récupérer les informations de l'utilisateur et du wallet
        const currentUser = authService.getCurrentUser();
        if (!currentUser) {
          Alert.alert('Erreur', 'Utilisateur non connecté');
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
          Alert.alert('Erreur', 'Impossible de trouver votre portefeuille actif');
          return;
        }
        
        const walletId = wallets[0].id;
        const internalId = walletInfo?.internal_id || activeWallet?.internalId;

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
        
        const assetType = depositForm.asset === 'TON' ? 'natif' : 'jetton';
        Alert.alert(
          'Dépôt initié',
          `Dépôt ${assetType} de ${depositForm.amount} ${depositForm.asset} réussi !\n\n✅ Votre solde a été mis à jour\n✅ Transaction ajoutée à l'historique\n✅ Notification créée\n\nID Transaction: ${transactionId}\nID Intent: ${depositResult.intentId}\n\n${depositForm.asset === 'TON' ? '✅ ID interne automatiquement inclus dans le commentaire' : '✅ ID interne automatiquement inclus dans le payload jetton'}`,
          [
            {
              text: 'OK',
              onPress: () => {
                setShowDepositModal(false);
                setDepositForm({ amount: '', asset: 'FRE' });
                onDepositSuccess?.();
              }
            }
          ]
        );
      }
      
      if (depositForm.asset === 'TON') {
        // Pour TON natif, utiliser le montant demandé
        amountInNano = Math.floor(requestedAmount * 1000000000);
      } else {
        // Pour les tokens (FRE, USDT, BTC), envoyer 0.1 TON fixe
        // Le serveur comprendra l'actif voulu via l'ID interne
        amountInNano = Math.floor(0.1 * 1000000000); // 0.1 TON en nanotons
      }
      // Toujours afficher le sélecteur de wallets pour une meilleure UX
      setShowWalletSelector(true);
      
      Alert.alert('Erreur', errorMessage);
    } catch (error) {
      console.error('Error in handleConfirmDeposit:', error);
      Alert.alert('Erreur', 'Une erreur est survenue lors du dépôt');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssetSelect = (asset: { symbol: 'FRE' | 'TON' | 'USDT' | 'BTC' }) => {
    setDepositForm(prev => ({ ...prev, asset: asset.symbol }));
    setShowAssetSelector(false);
  };

  const formatAddress = (address: string) => {
    if (address.length <= 12) return address;
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  };

  // Si pas connecté, afficher le bouton de connexion officiel
  if (!userFriendlyAddress) {
    return (
      <View style={[styles.connectContainer, { backgroundColor: theme.colors.primary + '10' }]}>
        <View style={styles.connectHeader}>
          <View style={[styles.connectIcon, { backgroundColor: theme.colors.primary + '20' }]}>
            <Smartphone size={24} color={theme.colors.primary} />
          </View>
          <View style={styles.connectInfo}>
            <Text style={[styles.connectTitle, { color: theme.colors.text }]}>
              TON Connect (Recommandé)
            </Text>
            <Text style={[styles.connectSubtitle, { color: theme.colors.textSecondary }]}>
              Connectez votre wallet TON pour des dépôts automatiques
            </Text>
          </View>
        </View>

        <View style={styles.connectBenefits}>
          <View style={styles.benefitItem}>
            <Check size={16} color={theme.colors.success} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              ID interne automatiquement inclus
            </Text>
          </View>
          <View style={styles.benefitItem}>
            <Check size={16} color={theme.colors.success} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Pas de risque d'erreur de saisie
            </Text>
          </View>
          <View style={styles.benefitItem}>
            <Check size={16} color={theme.colors.success} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Interface simplifiée
            </Text>
          </View>
        </View>

        {/* Bouton officiel TON Connect */}
        <View style={styles.officialButtonContainer}>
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
    );
  }

  // Si connecté, afficher les options de dépôt
  return (
    <View style={[styles.connectedContainer, { backgroundColor: theme.colors.success + '10' }]}>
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

      <View style={styles.connectedActions}>
        <PrimaryButton
          title="Initier un Dépôt"
          onPress={handleInitiateDeposit}
          icon={DollarSign}
        />
        
        <SecondaryButton
          title="Déconnecter"
          onPress={() => tonConnectUI.disconnect()}
        />
      </View>

      {/* Deposit Form Modal - Optimisé pour mobile */}
      <Modal
        visible={showDepositModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDepositModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.depositModal, 
            { 
              backgroundColor: theme.colors.background,
              width: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 400) : screenWidth * 0.95,
              maxHeight: screenHeight * 0.85,
            }
          ]}>
            {/* Header avec titre et bouton fermer */}
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Initier un Dépôt
              </Text>
              <TouchableOpacity 
                style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => setShowDepositModal(false)}
              >
                <X size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* Info importante */}
              <View style={[styles.infoCard, { backgroundColor: theme.colors.primary + '10' }]}>
                <Info size={20} color={theme.colors.primary} />
                <Text style={[styles.infoText, { color: theme.colors.primary }]}>
                  Cette action initiera directement le dépôt en envoyant une transaction pré-remplie à votre wallet avec l'adresse, le montant et votre ID interne automatiquement inclus.
                </Text>
              </View>

              {/* Asset Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  Cryptomonnaie
                </Text>
                <TouchableOpacity
                  style={[styles.assetSelector, { 
                    backgroundColor: theme.colors.surface,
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
                  backgroundColor: theme.colors.surface,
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

              {/* Warning pour mobile */}
              <View style={[styles.infoCard, { backgroundColor: theme.colors.success + '10' }]}>
                <Info size={16} color={theme.colors.success} />
                <Text style={[styles.infoText, { color: theme.colors.success }]}>
                  ✅ AUTOMATIQUE: Votre ID interne ({walletInfo?.internal_id || activeWallet?.internalId}) sera automatiquement inclus dans la transaction {depositForm.asset === 'TON' ? 'comme commentaire' : 'comme payload jetton'}.
                </Text>
              </View>
            </ScrollView>

            {/* Footer avec boutons */}
            <View style={[styles.modalFooter, { borderTopColor: theme.colors.border }]}>
              <SecondaryButton
                title="Annuler"
                onPress={() => setShowDepositModal(false)}
              />
              <PrimaryButton
                title={isLoading ? "Traitement..." : "Confirmer le Dépôt"}
                onPress={handleConfirmDeposit}
                disabled={isLoading}
                icon={Send}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Asset Selector Modal - Optimisé pour mobile */}
      <Modal
        visible={showAssetSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssetSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.assetModal, 
            { 
              backgroundColor: theme.colors.surface,
              width: screenWidth,
              maxHeight: screenHeight * 0.6,
            }
          ]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Choisir la cryptomonnaie
              </Text>
              <TouchableOpacity 
                style={[styles.closeButton, { backgroundColor: theme.colors.background }]}
                onPress={() => setShowAssetSelector(false)}
              >
                <X size={20} color={theme.colors.textSecondary} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  connectContainer: {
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
  connectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  connectIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  connectInfo: {
    flex: 1,
  },
  connectTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  connectSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  connectBenefits: {
    marginBottom: 20,
    gap: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  officialButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  connectedContainer: {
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
    marginBottom: 16,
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
  connectedActions: {
    gap: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'web' ? 20 : 10,
  },
  depositModal: {
    borderRadius: 20,
    overflow: 'hidden',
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    maxHeight: screenHeight * 0.5,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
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
    minHeight: 56,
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
    minHeight: 56,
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
    minHeight: 56,
  },
  idText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    letterSpacing: 1,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    lineHeight: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  assetModal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    position: 'absolute',
    bottom: 0,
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
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    minHeight: 64,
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
});

export { TonConnectWidget };