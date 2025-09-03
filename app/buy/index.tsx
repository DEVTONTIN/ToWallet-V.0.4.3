import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Image,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ArrowLeft, CreditCard, Euro, Info, Shield, CircleCheck as CheckCircle, TriangleAlert as AlertTriangle, X } from 'lucide-react-native';
import { authService } from '@/services/authService';
import { supabase } from '@/services/supabaseClient';

export default function BuyScreen() {
  const { theme } = useTheme();
  const { activeWallet, refreshBalance } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();
  
  const [amount, setAmount] = useState('');
  const [receiveAmount, setReceiveAmount] = useState('0');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // Taux de conversion EUR/FRE (1 EUR = 3636.36 FRE)
  const conversionRate = 3636.36;
  
  // Frais de plateforme (2.5%)
  const platformFee = 0.025;

  useEffect(() => {
    checkAuthentication();
  }, []);
  
  useEffect(() => {
    // Calculer le montant à recevoir en FRE
    if (amount && !isNaN(parseFloat(amount))) {
      const eurAmount = parseFloat(amount);
      const freAmount = (eurAmount * (1 - platformFee)) * conversionRate;
      setReceiveAmount(freAmount.toFixed(2));
    } else {
      setReceiveAmount('0');
    }
  }, [amount]);

  const checkAuthentication = () => {
    const currentUser = authService.getCurrentUser();
    setIsAuthenticated(!!currentUser);
  };
  
  const handleAmountChange = (text: string) => {
    // Accepter uniquement les nombres avec au plus 2 décimales
    if (text === '' || /^\d+(\.\d{0,2})?$/.test(text)) {
      setAmount(text);
    }
  };
  
  const handleBuy = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Connexion requise',
        'Vous devez être connecté pour effectuer un achat.',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se connecter', onPress: () => router.push('/auth') }
        ]
      );
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }
    
    const eurAmount = parseFloat(amount);
    
    if (eurAmount < 5) {
      Alert.alert('Erreur', 'Le montant minimum est de 5 €');
      return;
    }
    
    if (eurAmount > 1000) {
      Alert.alert('Erreur', 'Le montant maximum est de 1000 €');
      return;
    }
    
    // Afficher la confirmation
    setShowConfirmation(true);
  };
  
  const handleConfirmPurchase = async () => {
    setShowConfirmation(false);
    setIsLoading(true);
    
    try {
      // Créer une session de checkout Stripe
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Utilisateur non connecté');
      }

      // Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }

      // Créer un produit dynamique pour ce montant
      const eurAmount = parseFloat(amount);
      const freAmount = parseFloat(receiveAmount);
      
      // Créer la session de checkout avec Stripe
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/stripe-checkout-custom`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          amount_eur: eurAmount,
          amount_fre: freAmount,
          success_url: `${window.location.origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${window.location.origin}/payment-cancel`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la création de la session de paiement');
      }

      if (data.url) {
        // Rediriger vers Stripe Checkout en utilisant Linking pour la compatibilité mobile
        if (Platform.OS === 'web') {
          // Pour le web, utiliser window.open pour ouvrir dans un nouvel onglet
          window.open(data.url, '_blank');
        } else {
          // Pour mobile, utiliser Linking
          await Linking.openURL(data.url);
        }
      } else {
        throw new Error('URL de paiement non reçue');
      }
      
    } catch (error) {
      console.error('Erreur lors de l\'achat:', error);
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Erreur lors du paiement');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleFinish = () => {
    setShowSuccess(false);
    router.back();
  };
  
  const getTotalFees = () => {
    if (!amount) return 0;
    
    const eurAmount = parseFloat(amount);
    const platformFees = eurAmount * platformFee;
    
    return platformFees;
  };
  
  const formatCurrency = (value: number, currency: string = '€') => {
    return `${value.toFixed(2)} ${currency}`;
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
          Acheter des FRE
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Authentication Warning */}
        {!isAuthenticated && (
          <View style={[styles.authWarning, { backgroundColor: theme.colors.warning + '10' }]}>
            <AlertTriangle size={20} color={theme.colors.warning} />
            <Text style={[styles.authWarningText, { color: theme.colors.warning }]}>
              Vous devez être connecté pour effectuer un achat
            </Text>
          </View>
        )}

        {/* Bannière d'information */}
        <View style={[styles.infoBanner, { backgroundColor: theme.colors.primary + '10' }]}>
          <Info size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.text }]}>
            Achetez des FRE directement avec votre carte bancaire. Conversion instantanée.
          </Text>
        </View>
        
        {/* Montant en EUR */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Montant à payer
          </Text>
          
          <View style={styles.amountContainer}>
            <View style={[styles.currencyBadge, { backgroundColor: theme.colors.primary }]}>
              <Euro size={20} color="white" />
            </View>
            <TextInput
              style={[
                styles.amountInput,
                { color: theme.colors.text, backgroundColor: theme.colors.surface }
              ]}
              placeholder="0.00"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="numeric"
              value={amount}
              onChangeText={handleAmountChange}
            />
            <Text style={[styles.currencyLabel, { color: theme.colors.text }]}>EUR</Text>
          </View>
          
          <View style={styles.limitsContainer}>
            <Text style={[styles.limitsText, { color: theme.colors.textSecondary }]}>
              Min: 5 € • Max: 1000 €
            </Text>
          </View>
        </View>
        
        {/* Simulation de conversion */}
        <View style={[styles.conversionCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.conversionHeader}>
            <Text style={[styles.conversionTitle, { color: theme.colors.text }]}>
              Vous recevrez
            </Text>
            <View style={[styles.conversionBadge, { backgroundColor: theme.colors.success + '20' }]}>
              <Text style={[styles.conversionBadgeText, { color: theme.colors.success }]}>
                Taux: 1 € = {conversionRate.toFixed(2)} FRE
              </Text>
            </View>
          </View>
          
          <Text style={[styles.receiveAmount, { color: theme.colors.success }]}>
            {receiveAmount} FRE
          </Text>
          
          <Text style={[styles.conversionNote, { color: theme.colors.textSecondary }]}>
            Frais de service inclus ({(platformFee * 100).toFixed(1)}%)
          </Text>
        </View>
        
        {/* Récapitulatif */}
        {amount && parseFloat(amount) > 0 && (
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
              Récapitulatif
            </Text>
            
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                Montant en EUR
              </Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {formatCurrency(parseFloat(amount))}
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                Frais de service ({(platformFee * 100).toFixed(1)}%)
              </Text>
              <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                {formatCurrency(getTotalFees())}
              </Text>
            </View>
            
            <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: theme.colors.border }]}>
              <Text style={[styles.summaryLabel, styles.totalLabel, { color: theme.colors.text }]}>
                Vous recevrez
              </Text>
              <View style={styles.totalValueContainer}>
                <Text style={[styles.totalValue, { color: theme.colors.success }]}>
                  {receiveAmount} FRE
                </Text>
                <Text style={[styles.totalValueFiat, { color: theme.colors.textSecondary }]}>
                  ≈ {formatCurrency(parseFloat(amount) - getTotalFees())}
                </Text>
              </View>
            </View>
          </View>
        )}
        
        {/* Informations de paiement */}
        <View style={[styles.paymentInfoCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.paymentInfoTitle, { color: theme.colors.text }]}>
            Méthodes de paiement acceptées
          </Text>
          
          <View style={styles.paymentMethods}>
            <View style={[styles.paymentMethod, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.paymentMethodText, { color: theme.colors.text }]}>
                Visa
              </Text>
            </View>
            <View style={[styles.paymentMethod, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.paymentMethodText, { color: theme.colors.text }]}>
                Mastercard
              </Text>
            </View>
            <View style={[styles.paymentMethod, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.paymentMethodText, { color: theme.colors.text }]}>
                Apple Pay
              </Text>
            </View>
            <View style={[styles.paymentMethod, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.paymentMethodText, { color: theme.colors.text }]}>
                Google Pay
              </Text>
            </View>
          </View>
        </View>
        
        {/* Informations de sécurité */}
        <View style={styles.securitySection}>
          <View style={styles.securityHeader}>
            <Shield size={16} color={theme.colors.success} />
            <Text style={[styles.securityTitle, { color: theme.colors.success }]}>
              Paiement sécurisé
            </Text>
          </View>
          
          <Text style={[styles.securityText, { color: theme.colors.textSecondary }]}>
            Toutes les transactions sont sécurisées avec un chiffrement SSL. Vos informations de paiement ne sont jamais stockées sur nos serveurs.
          </Text>
        </View>
      </ScrollView>
      
      {/* Bouton d'achat */}
      <View style={styles.footer}>
        <PrimaryButton
          title={`Acheter ${receiveAmount} FRE`}
          onPress={handleBuy}
          disabled={!amount || parseFloat(amount) <= 0}
          icon={CreditCard}
        />
      </View>
      
      {/* Modal de confirmation */}
      <Modal
        visible={showConfirmation}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmationModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.confirmationHeader}>
              <AlertTriangle size={24} color={theme.colors.warning} />
              <Text style={[styles.confirmationTitle, { color: theme.colors.text }]}>
                Confirmer l'achat
              </Text>
            </View>
            
            <Text style={[styles.confirmationText, { color: theme.colors.textSecondary }]}>
              Vous êtes sur le point d'acheter {receiveAmount} FRE pour {amount} €.
            </Text>
            
            <View style={styles.confirmationDetails}>
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Méthode de paiement
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.text }]}>
                  Carte bancaire
                </Text>
              </View>
              
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Frais totaux
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.text }]}>
                  {formatCurrency(getTotalFees())}
                </Text>
              </View>
              
              <View style={styles.confirmationRow}>
                <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                  Vous recevrez
                </Text>
                <Text style={[styles.confirmationValue, { color: theme.colors.success }]}>
                  {receiveAmount} FRE
                </Text>
              </View>
            </View>
            
            <View style={styles.confirmationActions}>
              <SecondaryButton
                title="Annuler"
                onPress={() => setShowConfirmation(false)}
              />
              <PrimaryButton
                title="Confirmer"
                onPress={handleConfirmPurchase}
                loading={isLoading}
              />
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Modal de succès */}
      <Modal
        visible={showSuccess}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccess(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.successModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.successIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <CheckCircle size={48} color={theme.colors.success} />
            </View>
            
            <Text style={[styles.successTitle, { color: theme.colors.text }]}>
              Achat réussi !
            </Text>
            
            <Text style={[styles.successText, { color: theme.colors.textSecondary }]}>
              Vous avez acheté {receiveAmount} FRE avec succès. Votre solde a été mis à jour.
            </Text>
            
            <PrimaryButton
              title="Terminer"
              onPress={handleFinish}
            />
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
  authWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  authWarningText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  currencyBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  amountInput: {
    flex: 1,
    height: 60,
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  currencyLabel: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginLeft: 12,
  },
  limitsContainer: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  limitsText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  conversionCard: {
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
  conversionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  conversionTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  conversionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  conversionBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  receiveAmount: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  conversionNote: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  summaryCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  summaryValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  totalRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  totalValueContainer: {
    alignItems: 'flex-end',
  },
  totalValue: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  totalValueFiat: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  paymentInfoCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  paymentInfoTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  paymentMethod: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  paymentMethodText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  securitySection: {
    marginBottom: 24,
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  securityTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  securityText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmationModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
  },
  confirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  confirmationTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  confirmationText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    marginBottom: 24,
    textAlign: 'center',
  },
  confirmationDetails: {
    marginBottom: 24,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  confirmationLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  confirmationValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  confirmationActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  successModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 12,
  },
  successText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 24,
  },
});