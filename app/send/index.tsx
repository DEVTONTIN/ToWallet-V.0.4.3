import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ArrowLeft, ScanLine, Clipboard, ChevronDown, X, Info, TriangleAlert as AlertTriangle, Send, Zap, Shield, Clock, DollarSign, Check, Calculator } from 'lucide-react-native';
import { tonService } from '@/services/tonService';
import { clipboardService } from '@/services/clipboardService';
import { transactionService } from '@/services/transactionService';
import { authService } from '@/services/authService';

interface Asset {
  id: string;
  symbol: string;
  name: string;
  balance: number;
  iconUrl: string;
  decimals: number;
  usdPrice: number;
}

interface FeeEstimate {
  networkFee: number;
  platformFee: number;
  totalFee: number;
  estimatedTime: string;
  networkStatus: 'optimal' | 'normal' | 'congested';
}

export default function SendScreen() {
  const { theme } = useTheme();
  const { activeWallet, refreshBalance, updateBalanceAfterTransaction } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();
  const { address: prefilledAddress } = useLocalSearchParams();

  const [recipient, setRecipient] = useState(prefilledAddress?.toString() || '');
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feeEstimate, setFeeEstimate] = useState<FeeEstimate>({
    networkFee: 0.036,
    platformFee: 0.02,
    totalFee: 0.056,
    estimatedTime: '30 secondes',
    networkStatus: 'normal',
  });
  const [userBalances, setUserBalances] = useState({
    fre: 0,
    ton: 0,
    usdt: 0,
    btc: 0
  });
  const [isValidatingAddress, setIsValidatingAddress] = useState(false);
  const [addressValidation, setAddressValidation] = useState<{
    isValid: boolean;
    message: string;
  } | null>(null);

  // Assets disponibles avec prix mis à jour
  const assets: Asset[] = [
    {
      id: 'fre',
      symbol: 'FRE',
      name: 'Franc Numérique',
      balance: userBalances.fre,
      iconUrl: 'https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816',
      decimals: 9,
      usdPrice: 0.000275,
    },
    {
      id: 'ton',
      symbol: 'TON',
      name: 'Toncoin',
      balance: userBalances.ton,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png',
      decimals: 9,
      usdPrice: 3.00,
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      balance: userBalances.usdt,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png',
      decimals: 6,
      usdPrice: 1.00,
    },
    {
      id: 'btc',
      symbol: 'BTC',
      name: 'Bitcoin',
      balance: userBalances.btc,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png',
      decimals: 8,
      usdPrice: 105000.00,
    },
  ];

  useEffect(() => {
    loadUserBalances();
    // Sélectionner FRE par défaut
    setSelectedAsset(assets.find(asset => asset.id === 'fre') || assets[0]);
    // Simuler l'état du réseau
    checkNetworkStatus();
  }, []);

  useEffect(() => {
    if (recipient && amount && selectedAsset) {
      validateAddressAndCalculateFees();
    }
  }, [recipient, amount, selectedAsset]);

  const loadUserBalances = async () => {
    try {
      const currentAuthUser = authService.getCurrentUser();
      if (currentAuthUser) {
        const balances = await authService.getWalletBalances(currentAuthUser.id);
        if (balances) {
          setUserBalances(balances);
          console.log('Soldes chargés:', balances);
        }
      }
    } catch (error) {
      console.error('Error loading user balances:', error);
    }
  };

  const checkNetworkStatus = async () => {
    // Simuler la vérification de l'état du réseau TON
    const statuses: ('optimal' | 'normal' | 'congested')[] = ['optimal', 'normal', 'congested'];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    
    let networkFee = 0.036;
    let estimatedTime = '30 secondes';
    
    switch (randomStatus) {
      case 'optimal':
        networkFee = 0.025;
        estimatedTime = '15 secondes';
        break;
      case 'normal':
        networkFee = 0.036;
        estimatedTime = '30 secondes';
        break;
      case 'congested':
        networkFee = 0.08;
        estimatedTime = '2-5 minutes';
        break;
    }
    
    setFeeEstimate(prev => ({
      ...prev,
      networkFee,
      totalFee: networkFee + prev.platformFee,
      estimatedTime,
      networkStatus: randomStatus,
    }));
  };

  const validateAddressAndCalculateFees = async () => {
    if (!recipient.trim()) {
      setAddressValidation(null);
      return;
    }

    setIsValidatingAddress(true);
    
    try {
      // Simuler la validation d'adresse
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Validation d'adresse TON améliorée
      const isValid = validateTonAddress(recipient.trim());
      
      if (isValid) {
        setAddressValidation({
          isValid: true,
          message: 'Adresse TON valide'
        });
      } else {
        setAddressValidation({
          isValid: false,
          message: 'Format d\'adresse TON invalide'
        });
      }
    } catch (error) {
      setAddressValidation({
        isValid: false,
        message: 'Erreur de validation'
      });
    } finally {
      setIsValidatingAddress(false);
    }
  };

  // Validation d'adresse TON améliorée
  const validateTonAddress = (address: string): boolean => {
    if (!address || address.length === 0) return false;
    
    // Nettoyer l'adresse
    const cleanAddress = address.trim();
    
    // Format EQ... (Raw format - 48 caractères)
    const rawFormatRegex = /^EQ[A-Za-z0-9_-]{46}$/;
    
    // Format UQ... (Bounceable format - 48 caractères)
    const bounceableFormatRegex = /^UQ[A-Za-z0-9_-]{46}$/;
    
    // Format 0:... (Workchain format)
    const workchainFormatRegex = /^0:[a-fA-F0-9]{64}$/;
    
    // Format -1:... (Masterchain format)
    const masterchainFormatRegex = /^-1:[a-fA-F0-9]{64}$/;
    
    // Vérifier tous les formats possibles
    return rawFormatRegex.test(cleanAddress) || 
           bounceableFormatRegex.test(cleanAddress) ||
           workchainFormatRegex.test(cleanAddress) ||
           masterchainFormatRegex.test(cleanAddress);
  };

  const getNetworkStatusColor = (status: string) => {
    switch (status) {
      case 'optimal':
        return theme.colors.success;
      case 'normal':
        return theme.colors.warning;
      case 'congested':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getNetworkStatusText = (status: string) => {
    switch (status) {
      case 'optimal':
        return 'Réseau optimal';
      case 'normal':
        return 'Réseau normal';
      case 'congested':
        return 'Réseau congestionné';
      default:
        return 'Vérification...';
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clipboardContent = await clipboardService.getFromClipboard();
      if (clipboardContent.trim()) {
        setRecipient(clipboardContent.trim());
      } else {
        Alert.alert(t('error'), 'Presse-papier vide');
      }
    } catch (error) {
      Alert.alert(t('error'), 'Impossible de coller depuis le presse-papier');
    }
  };

  const handleScan = () => {
    router.push('/scanner?mode=send');
  };

  const handleAssetSelect = (asset: Asset) => {
    setSelectedAsset(asset);
    setShowAssetSelector(false);
    setAmount('');
  };

  const handleAmountChange = (text: string) => {
    const sanitizedText = text.replace(/,/g, '.');
    
    if (sanitizedText === '.') {
      setAmount('0.');
      return;
    }
    
    if (sanitizedText === '') {
      setAmount('');
      return;
    }
    
    const numericRegex = /^[0-9]*\.?[0-9]*$/;
    if (numericRegex.test(sanitizedText)) {
      const dotCount = (sanitizedText.match(/\./g) || []).length;
      if (dotCount <= 1) {
        setAmount(sanitizedText);
      }
    }
  };

  const handleSend = async () => {
    if (!activeWallet || !selectedAsset) return;

    // Validation
    if (!recipient.trim()) {
      Alert.alert(t('error'), 'Veuillez entrer une adresse de destinataire');
      return;
    }

    if (!addressValidation?.isValid) {
      Alert.alert(t('error'), 'Adresse de destinataire invalide');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert(t('error'), 'Veuillez entrer un montant valide');
      return;
    }

    const sendAmount = parseFloat(amount);

    if (sendAmount > selectedAsset.balance) {
      Alert.alert(t('error'), `Solde ${selectedAsset.symbol} insuffisant`);
      return;
    }

    // Vérifier le solde TON pour les frais
    const tonAsset = assets.find(a => a.id === 'ton');
    if (!tonAsset || tonAsset.balance < feeEstimate.totalFee) {
      Alert.alert(
        t('error'), 
        `Solde TON insuffisant pour les frais. Besoin de ${feeEstimate.totalFee.toFixed(3)} TON`
      );
      return;
    }

    setShowConfirmation(true);
  };

  const handleConfirmSend = async () => {
    setIsLoading(true);
    setShowConfirmation(false);

    try {
      // Simuler l'envoi
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const sendAmount = parseFloat(amount);
      
      // Mettre à jour les soldes
      await updateBalanceAfterTransaction(selectedAsset!.symbol, sendAmount, false);
      await updateBalanceAfterTransaction('TON', feeEstimate.totalFee, false);
      
      // Créer une transaction dans l'historique
      if (activeWallet) {
        await transactionService.createTransaction(
          activeWallet.id,
          'sent',
          selectedAsset!.symbol,
          sendAmount,
          {
            fee: feeEstimate.totalFee,
            toAddress: recipient,
            comment: comment,
            status: 'confirmed'
          }
        );
      }
      
      // Forcer une mise à jour des transactions
      await transactionService.refreshTransactions();
      
      Alert.alert(
        t('success'),
        `${sendAmount} ${selectedAsset!.symbol} envoyé avec succès!\n\nFrais réseau: ${feeEstimate.networkFee.toFixed(3)} TON\nFrais plateforme: ${feeEstimate.platformFee.toFixed(3)} TON\nTotal: ${feeEstimate.totalFee.toFixed(3)} TON`,
        [
          {
            text: 'OK',
            onPress: () => {
              refreshBalance();
              router.back();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(t('error'), 'Échec de l\'envoi de la transaction');
    } finally {
      setIsLoading(false);
    }
  };

  const formatBalance = (balance: number, decimals: number) => {
    if (balance >= 1000000) {
      return `${(balance / 1000000).toFixed(2)}M`;
    } else if (balance >= 1000) {
      return `${(balance / 1000).toFixed(2)}K`;
    } else if (balance < 0.01) {
      return balance.toFixed(decimals);
    } else {
      return balance.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: Math.min(decimals, 6) 
      });
    }
  };

  const formatUsdValue = (amount: number, price: number) => {
    const value = amount * price;
    return `$${value.toFixed(2)}`;
  };

  const maxAmount = selectedAsset ? selectedAsset.balance : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Envoi On-Chain</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info sur les retraits automatiques */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <Zap size={18} color={theme.colors.primary} />
          <View style={styles.infoContent}>
            <Text style={[styles.infoTitle, { color: theme.colors.primary }]}>
              Retrait Automatique
            </Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              Envoyez vers n'importe quelle adresse externe avec calcul automatique des frais
            </Text>
          </View>
        </View>

        {/* État du réseau */}
        <View style={[styles.networkCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.networkHeader}>
            <View style={[styles.networkIcon, { backgroundColor: getNetworkStatusColor(feeEstimate.networkStatus) + '20' }]}>
              <Shield size={16} color={getNetworkStatusColor(feeEstimate.networkStatus)} />
            </View>
            <View style={styles.networkInfo}>
              <Text style={[styles.networkStatus, { color: getNetworkStatusColor(feeEstimate.networkStatus) }]}>
                {getNetworkStatusText(feeEstimate.networkStatus)}
              </Text>
              <Text style={[styles.networkTime, { color: theme.colors.textSecondary }]}>
                Temps estimé: {feeEstimate.estimatedTime}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.refreshButton, { backgroundColor: theme.colors.primary + '20' }]}
              onPress={checkNetworkStatus}
            >
              <Text style={[styles.refreshText, { color: theme.colors.primary }]}>
                Actualiser
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Adresse du destinataire */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Adresse du destinataire
          </Text>
          <View style={styles.inputRow}>
            <View style={[
              styles.addressInputContainer,
              {
                backgroundColor: theme.colors.surface,
                borderColor: addressValidation?.isValid === false 
                  ? theme.colors.error 
                  : addressValidation?.isValid === true 
                    ? theme.colors.success 
                    : theme.colors.border,
              }
            ]}>
              <TextInput
                style={[styles.addressInput, { color: theme.colors.text }]}
                placeholder="EQDxyz123...abc789 ou nom de domaine"
                placeholderTextColor={theme.colors.textSecondary}
                value={recipient}
                onChangeText={setRecipient}
                multiline
                numberOfLines={2}
              />
              {isValidatingAddress && (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              )}
            </View>
            <View style={styles.inputActions}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
                onPress={handlePasteFromClipboard}
              >
                <Clipboard size={18} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
                onPress={handleScan}
              >
                <ScanLine size={18} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Validation de l'adresse */}
          {addressValidation && (
            <View style={[
              styles.validationMessage,
              { backgroundColor: addressValidation.isValid ? theme.colors.success + '10' : theme.colors.error + '10' }
            ]}>
              {addressValidation.isValid ? (
                <Check size={14} color={theme.colors.success} />
              ) : (
                <X size={14} color={theme.colors.error} />
              )}
              <Text style={[
                styles.validationText,
                { color: addressValidation.isValid ? theme.colors.success : theme.colors.error }
              ]}>
                {addressValidation.message}
              </Text>
            </View>
          )}
        </View>

        {/* Sélection d'asset et montant */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Cryptomonnaie et montant
          </Text>
          
          <View style={styles.amountRow}>
            <TouchableOpacity
              style={[styles.assetSelector, { backgroundColor: theme.colors.surface }]}
              onPress={() => setShowAssetSelector(true)}
            >
              {selectedAsset && (
                <>
                  <Image
                    source={{ uri: selectedAsset.iconUrl }}
                    style={styles.assetIcon}
                    resizeMode="contain"
                  />
                  <Text style={[styles.assetSymbol, { color: theme.colors.text }]}>
                    {selectedAsset.symbol}
                  </Text>
                  <ChevronDown size={16} color={theme.colors.textSecondary} />
                </>
              )}
            </TouchableOpacity>
            
            <View style={[styles.amountInputContainer, { backgroundColor: theme.colors.surface }]}>
              <TextInput
                style={[styles.amountInput, { color: theme.colors.text }]}
                placeholder="0"
                placeholderTextColor={theme.colors.textSecondary}
                value={amount}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
              />
            </View>
          </View>
          
          <View style={styles.amountDetails}>
            <TouchableOpacity
              style={styles.maxButton}
              onPress={() => setAmount(maxAmount.toFixed(4))}
            >
              <Text style={[styles.maxButtonText, { color: theme.colors.primary }]}>
                Max: {formatBalance(maxAmount, selectedAsset?.decimals || 2)} {selectedAsset?.symbol}
              </Text>
            </TouchableOpacity>
            
            {amount && selectedAsset && (
              <Text style={[styles.usdValue, { color: theme.colors.textSecondary }]}>
                ≈ {formatUsdValue(parseFloat(amount) || 0, selectedAsset.usdPrice)}
              </Text>
            )}
          </View>
        </View>

        {/* Commentaire */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Commentaire (optionnel)
          </Text>
          <TextInput
            style={[
              styles.commentInput,
              {
                color: theme.colors.text,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              }
            ]}
            placeholder="Ajouter un message..."
            placeholderTextColor={theme.colors.textSecondary}
            value={comment}
            onChangeText={setComment}
            maxLength={100}
          />
        </View>

        {/* Estimation des frais */}
        {amount && parseFloat(amount) > 0 && selectedAsset && (
          <View style={[styles.feeCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.feeHeader}>
              <Calculator size={18} color={theme.colors.primary} />
              <Text style={[styles.feeTitle, { color: theme.colors.text }]}>
                Estimation des Frais
              </Text>
            </View>
            
            <View style={styles.feeBreakdown}>
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, { color: theme.colors.textSecondary }]}>
                  Frais réseau TON
                </Text>
                <Text style={[styles.feeValue, { color: theme.colors.text }]}>
                  {feeEstimate.networkFee.toFixed(3)} TON
                </Text>
              </View>
              
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, { color: theme.colors.textSecondary }]}>
                  Frais plateforme
                </Text>
                <Text style={[styles.feeValue, { color: theme.colors.text }]}>
                  {feeEstimate.platformFee.toFixed(3)} TON
                </Text>
              </View>
              
              <View style={[styles.feeRow, styles.totalFeeRow, { borderTopColor: theme.colors.border }]}>
                <Text style={[styles.feeLabel, styles.totalFeeLabel, { color: theme.colors.text }]}>
                  Total des frais
                </Text>
                <Text style={[styles.feeValue, styles.totalFeeValue, { color: theme.colors.primary }]}>
                  {feeEstimate.totalFee.toFixed(3)} TON
                </Text>
              </View>
            </View>
            
            <View style={[styles.feeNote, { backgroundColor: theme.colors.warning + '10' }]}>
              <Clock size={14} color={theme.colors.warning} />
              <Text style={[styles.feeNoteText, { color: theme.colors.warning }]}>
                Les frais sont automatiquement déduits de votre solde TON
              </Text>
            </View>
          </View>
        )}

        {/* Avertissement pour les nouveaux utilisateurs */}
        <View style={[styles.warningCard, { backgroundColor: theme.colors.error + '10' }]}>
          <AlertTriangle size={18} color={theme.colors.error} />
          <View style={styles.warningContent}>
            <Text style={[styles.warningTitle, { color: theme.colors.error }]}>
              Attention
            </Text>
            <Text style={[styles.warningText, { color: theme.colors.text }]}>
              Vérifiez soigneusement l'adresse de destination. Les transactions blockchain sont irréversibles.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Actions */}
      <View style={styles.footer}>
        <SecondaryButton
          title="Effacer"
          onPress={() => {
            setAmount('');
            setRecipient('');
            setComment('');
            setAddressValidation(null);
          }}
        />
        <PrimaryButton
          title={`Envoyer ${selectedAsset?.symbol || ''}`}
          onPress={handleSend}
          loading={isLoading}
          disabled={!recipient || !amount || parseFloat(amount) <= 0 || !selectedAsset || !addressValidation?.isValid}
          icon={Send}
        />
      </View>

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
                Sélectionner la cryptomonnaie
              </Text>
              <TouchableOpacity onPress={() => setShowAssetSelector(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.assetList}>
              {assets.map((asset) => (
                <TouchableOpacity
                  key={asset.id}
                  style={[
                    styles.assetItem,
                    {
                      backgroundColor: selectedAsset?.id === asset.id 
                        ? theme.colors.primary + '20' 
                        : 'transparent'
                    }
                  ]}
                  onPress={() => handleAssetSelect(asset)}
                >
                  <View style={styles.assetInfo}>
                    <Image
                      source={{ uri: asset.iconUrl }}
                      style={styles.assetItemIcon}
                      resizeMode="contain"
                    />
                    <View style={styles.assetDetails}>
                      <Text style={[styles.assetName, { color: theme.colors.text }]}>
                        {asset.symbol}
                      </Text>
                      <Text style={[styles.assetFullName, { color: theme.colors.textSecondary }]}>
                        {asset.name}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.assetBalance}>
                    <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
                      {formatBalance(asset.balance, asset.decimals)}
                    </Text>
                    <Text style={[styles.balanceUsd, { color: theme.colors.textSecondary }]}>
                      {formatUsdValue(asset.balance, asset.usdPrice)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmation}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmationModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.confirmationHeader}>
              <View style={[styles.confirmationIcon, { backgroundColor: theme.colors.primary + '20' }]}>
                <Send size={24} color={theme.colors.primary} />
              </View>
              <Text style={[styles.confirmationTitle, { color: theme.colors.text }]}>
                Confirmer l'envoi
              </Text>
            </View>
            
            <View style={styles.confirmationDetails}>
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Destinataire
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.text }]} numberOfLines={1}>
                  {recipient.slice(0, 20)}...
                </Text>
              </View>
              
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Montant
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.text }]}>
                  {amount} {selectedAsset?.symbol}
                </Text>
              </View>
              
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Frais totaux
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.warning }]}>
                  {feeEstimate.totalFee.toFixed(3)} TON
                </Text>
              </View>
              
              {comment && (
                <View style={styles.confirmationRow}>
                  <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                    Commentaire
                  </Text>
                  <Text style={[styles.confirmationValue, { color: theme.colors.text }]} numberOfLines={2}>
                    "{comment}"
                  </Text>
                </View>
              )}
            </View>
            
            <View style={[styles.confirmationWarning, { backgroundColor: theme.colors.error + '10' }]}>
              <AlertTriangle size={16} color={theme.colors.error} />
              <Text style={[styles.confirmationWarningText, { color: theme.colors.error }]}>
                Cette transaction est irréversible. Vérifiez l'adresse avant de confirmer.
              </Text>
            </View>
            
            <View style={styles.confirmationActions}>
              <SecondaryButton
                title="Annuler"
                onPress={() => setShowConfirmation(false)}
              />
              <PrimaryButton
                title="Confirmer l'envoi"
                onPress={handleConfirmSend}
                loading={isLoading}
                icon={Send}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  infoText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  networkCard: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  networkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  networkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  networkInfo: {
    flex: 1,
  },
  networkStatus: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  networkTime: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  refreshButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  addressInputContainer: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
  },
  addressInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlignVertical: 'top',
  },
  inputActions: {
    gap: 6,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  validationMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    marginTop: 6,
    gap: 6,
  },
  validationText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  assetSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    minWidth: 100,
  },
  assetIcon: {
    width: 18,
    height: 18,
  },
  assetSymbol: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  amountInputContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  amountInput: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    paddingVertical: 12,
    textAlign: 'center',
  },
  amountDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  maxButton: {
    padding: 4,
  },
  maxButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    textDecorationLine: 'underline',
  },
  usdValue: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  commentInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    minHeight: 44,
  },
  feeCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  feeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  feeTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  feeBreakdown: {
    gap: 8,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  feeValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  totalFeeRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 4,
  },
  totalFeeLabel: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
  },
  totalFeeValue: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  feeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    gap: 6,
  },
  feeNoteText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  assetModal: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  assetList: {
    maxHeight: 300,
  },
  assetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  assetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  assetItemIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  assetDetails: {
    flex: 1,
  },
  assetName: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  assetFullName: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  assetBalance: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  balanceUsd: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  confirmationModal: {
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  confirmationHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmationIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmationTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  confirmationDetails: {
    marginBottom: 16,
    gap: 12,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  confirmationLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  confirmationValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
    textAlign: 'right',
  },
  confirmationWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  confirmationWarningText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    lineHeight: 16,
  },
  confirmationActions: {
    flexDirection: 'row',
    gap: 10,
  },
});