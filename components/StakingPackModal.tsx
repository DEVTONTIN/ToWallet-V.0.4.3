import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';
import { X, TrendingUp, Clock, Calendar, Info, TriangleAlert as AlertTriangle, Coins, Calculator } from 'lucide-react-native';
import { supabase } from '@/services/supabaseClient';
import { transactionService } from '@/services/transactionService';

interface SpecialOffer {
  id: string;
  title: string;
  apy: number;
  duration: string;
  durationDays: number;
  maxAmount: number;
  userLimit: number;
  remaining: number;
  endDate: string;
  isLimited: boolean;
  poolId?: string;
  userStaked?: number;
}

interface StakingPackModalProps {
  visible: boolean;
  offer: SpecialOffer | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function StakingPackModal({ visible, offer, onClose, onSuccess }: StakingPackModalProps) {
  const { theme } = useTheme();
  const { activeWallet, refreshBalance } = useWallet();
  
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Reset amount when modal is opened or closed
  React.useEffect(() => {
    if (visible) {
      setAmount('');
      setShowConfirmation(false);
    }
  }, [visible]);

  if (!offer) return null;

  const walletBalance = activeWallet?.balances.fre || 0;
  const maxStakeAmount = walletBalance; // Pas de limite utilisateur
  
  const handleAmountChange = (text: string) => {
    // Allow only numbers and one decimal point
    if (text === '' || /^\d*\.?\d*$/.test(text)) {
      setAmount(text);
    }
  };

  const handleMaxAmount = () => {
    setAmount(maxStakeAmount.toString());
  };

  const calculateReturns = () => {
    const principal = parseFloat(amount) || 0;
    const days = offer.durationDays;
    const rate = offer.apy;
    
    if (principal <= 0 || days <= 0) {
      return { estimatedGain: 0, finalAmount: 0, dailyReward: 0 };
    }
    
    // Calcul avec intérêts composés annuels
    const years = days / 365;
    const finalAmount = principal * Math.pow(1 + rate / 100, years);
    const estimatedGain = finalAmount - principal;
    
    // Calcul du gain journalier (approximation)
    const dailyReward = estimatedGain / days;
    
    return { estimatedGain, finalAmount, dailyReward };
  };

  const handleStake = () => {
    const stakeAmount = parseFloat(amount);
    
    if (isNaN(stakeAmount) || stakeAmount <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }
    
    if (stakeAmount > walletBalance) {
      Alert.alert('Erreur', 'Solde insuffisant');
      return;
    }
    
    // Show confirmation screen
    setShowConfirmation(true);
  };

  const handleConfirmStake = async () => {
    try {
      setIsLoading(true);
      
      const stakeAmount = parseFloat(amount);
      
      // Récupérer la session utilisateur
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        Alert.alert('Erreur', 'Vous devez être connecté pour effectuer cette action');
        return;
      }
      
      // Récupérer le wallet actif
      const { data: wallets, error: walletsError } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('is_active', true)
        .limit(1);
      
      if (walletsError || !wallets || wallets.length === 0) {
        Alert.alert('Erreur', 'Impossible de trouver votre portefeuille actif');
        return;
      }
      
      const walletId = wallets[0].id;
      
      // Créer la position de staking
      const { data: stakingResult, error: stakingError } = await supabase.rpc(
        'create_staking_position',
        {
          wallet_uuid: walletId,
          staking_asset: 'FRE',
          staking_amount: stakeAmount,
          staking_apy: offer.apy,
          staking_duration_days: offer.durationDays,
          is_special: true,
          staking_data: { 
            type: 'special',
            pool_id: offer.poolId,
            offer_id: offer.id
          }
        }
      );
      
      if (stakingError) {
        console.error('Erreur lors de la création de la position de staking:', stakingError);
        Alert.alert('Erreur', 'Impossible de créer la position de staking');
        return;
      }
      
      console.log('Position de staking créée avec succès:', stakingResult);
      
      // Forcer une mise à jour des transactions
      await transactionService.refreshTransactions();
      
      // Mettre à jour le solde du wallet
      await refreshBalance();
      
      Alert.alert(
        'Succès', 
        `Staking de ${stakeAmount.toLocaleString()} FRE initié avec succès dans le ${offer.title} !`,
        [
          {
            text: 'OK',
            onPress: () => {
              onSuccess();
              onClose();
            }
          }
        ]
      );
      
    } catch (error) {
      console.error('Erreur lors du staking:', error);
      Alert.alert('Erreur', 'Une erreur est survenue lors du staking');
    } finally {
      setIsLoading(false);
      setShowConfirmation(false);
    }
  };

  const { estimatedGain, finalAmount, dailyReward } = calculateReturns();
  const formattedEndDate = new Date(offer.endDate).toLocaleDateString('fr-FR');

  // Render confirmation screen
  if (showConfirmation) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Confirmer le staking
              </Text>
              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => setShowConfirmation(false)}
              >
                <X size={20} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={[styles.confirmationCard, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.confirmationHeader}>
                  <Text style={[styles.confirmationTitle, { color: theme.colors.text }]}>
                    {offer.title}
                  </Text>
                  <View style={[styles.apyBadge, { backgroundColor: theme.colors.success + '20' }]}>
                    <TrendingUp size={14} color={theme.colors.success} />
                    <Text style={[styles.apyText, { color: theme.colors.success }]}>
                      {offer.apy}% APY
                    </Text>
                  </View>
                </View>

                <View style={styles.confirmationDetails}>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                      Montant à staker
                    </Text>
                    <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                      {parseFloat(amount).toLocaleString()} FRE
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                      Durée de blocage
                    </Text>
                    <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                      {offer.duration} ({offer.durationDays} jours)
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                      Date de fin
                    </Text>
                    <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                      {new Date(Date.now() + offer.durationDays * 24 * 60 * 60 * 1000).toLocaleDateString('fr-FR')}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                      Gain estimé total
                    </Text>
                    <Text style={[styles.detailValue, { color: theme.colors.success }]}>
                      +{estimatedGain.toFixed(2)} FRE
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                      Récompense journalière
                    </Text>
                    <Text style={[styles.detailValue, { color: theme.colors.success }]}>
                      +{dailyReward.toFixed(4)} FRE/jour
                    </Text>
                  </View>

                  <View style={[styles.detailRow, styles.totalRow, { borderTopColor: theme.colors.border }]}>
                    <Text style={[styles.detailLabel, styles.totalLabel, { color: theme.colors.text }]}>
                      Montant final estimé
                    </Text>
                    <Text style={[styles.detailValue, styles.totalValue, { color: theme.colors.text }]}>
                      {finalAmount.toFixed(2)} FRE
                    </Text>
                  </View>
                </View>

                <View style={[styles.warningBox, { backgroundColor: theme.colors.warning + '10' }]}>
                  <AlertTriangle size={16} color={theme.colors.warning} />
                  <Text style={[styles.warningText, { color: theme.colors.warning }]}>
                    Les fonds seront bloqués pendant toute la durée du staking. Les récompenses seront créditées quotidiennement dans votre portefeuille.
                  </Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              {isLoading ? (
                <ActivityIndicator size="large" color={theme.colors.primary} />
              ) : (
                <>
                  <SecondaryButton
                    title="Annuler"
                    onPress={() => setShowConfirmation(false)}
                  />
                  <PrimaryButton
                    title="Confirmer le staking"
                    onPress={handleConfirmStake}
                    icon={Coins}
                  />
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {offer.title}
            </Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
              onPress={onClose}
            >
              <X size={20} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Pack Details */}
            <View style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.detailsHeader}>
                <View style={[styles.apyBadge, { backgroundColor: theme.colors.success + '20' }]}>
                  <TrendingUp size={16} color={theme.colors.success} />
                  <Text style={[styles.apyText, { color: theme.colors.success }]}>
                    {offer.apy}% APY
                  </Text>
                </View>
                
                <View style={styles.durationBadge}>
                  <Clock size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.durationText, { color: theme.colors.textSecondary }]}>
                    {offer.duration}
                  </Text>
                </View>
              </View>

              <View style={styles.detailsBody}>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                    Pool Total
                  </Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {offer.maxAmount.toLocaleString()} FRE
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                    Disponible
                  </Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {offer.remaining.toLocaleString()} FRE
                  </Text>
                </View>


                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                    Date de fin de l'offre
                  </Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {formattedEndDate}
                  </Text>
                </View>
              </View>
            </View>

            {/* Stake Amount Input */}
            <View style={styles.inputSection}>
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                Montant à staker
              </Text>
              
              <View style={styles.inputRow}>
                <View style={[styles.inputContainer, { 
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border
                }]}>
                  <TextInput
                    style={[styles.input, { color: theme.colors.text }]}
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSecondary}
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={handleAmountChange}
                  />
                  <Text style={[styles.inputCurrency, { color: theme.colors.textSecondary }]}>
                    FRE
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={[styles.maxButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleMaxAmount}
                >
                  <Text style={styles.maxButtonText}>MAX</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.balanceRow}>
                <Text style={[styles.balanceText, { color: theme.colors.textSecondary }]}>
                  Les récompenses sont créditées quotidiennement dans votre portefeuille. Durée de blocage : 3 ans. Vous pouvez suivre vos gains dans l'historique des transactions.
                </Text>
              </View>
            </View>

            {/* Simulation Results */}
            {amount && parseFloat(amount) > 0 && (
              <View style={[styles.simulationCard, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.simulationHeader}>
                  <Calculator size={20} color={theme.colors.success} />
                  <Text style={[styles.simulationTitle, { color: theme.colors.text }]}>
                    Simulation de Gains
                  </Text>
                </View>
                
                <View style={styles.simulationResults}>
                  <View style={styles.simulationRow}>
                    <Text style={[styles.simulationLabel, { color: theme.colors.textSecondary }]}>
                      Montant initial
                    </Text>
                    <Text style={[styles.simulationValue, { color: theme.colors.text }]}>
                      {parseFloat(amount).toFixed(2)} FRE
                    </Text>
                  </View>
                  
                  <View style={styles.simulationRow}>
                    <Text style={[styles.simulationLabel, { color: theme.colors.textSecondary }]}>
                      Gain estimé
                    </Text>
                    <Text style={[styles.simulationValue, { color: theme.colors.success }]}>
                      +{estimatedGain.toFixed(2)} FRE
                    </Text>
                  </View>
                  
                  <View style={styles.simulationRow}>
                    <Text style={[styles.simulationLabel, { color: theme.colors.textSecondary }]}>
                      Récompense journalière
                    </Text>
                    <Text style={[styles.simulationValue, { color: theme.colors.success }]}>
                      +{dailyReward.toFixed(4)} FRE/jour
                    </Text>
                  </View>
                  
                  <View style={[styles.simulationRow, styles.totalRow, { borderTopColor: theme.colors.border }]}>
                    <Text style={[styles.simulationLabel, styles.totalLabel, { color: theme.colors.text }]}>
                      Montant final
                    </Text>
                    <Text style={[styles.simulationValue, styles.totalValue, { color: theme.colors.text }]}>
                      {finalAmount.toFixed(2)} FRE
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Info Box */}
            <View style={[styles.infoBox, { backgroundColor: theme.colors.primary + '10' }]}>
              <Info size={16} color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.primary }]}>
                Les récompenses sont créditées quotidiennement dans votre portefeuille. Vous pouvez suivre vos gains dans l'historique des transactions.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <SecondaryButton
              title="Annuler"
              onPress={onClose}
            />
            <PrimaryButton
              title="Staker"
              onPress={handleStake}
              icon={Coins}
              disabled={!amount || parseFloat(amount) <= 0 || parseFloat(amount) > maxStakeAmount}
            />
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
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
  },
  detailsCard: {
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
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  apyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  apyText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  detailsBody: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  detailValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  inputCurrency: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  maxButton: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  maxButtonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  balanceRow: {
    marginTop: 8,
    alignItems: 'flex-end',
  },
  balanceText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  simulationCard: {
    padding: 20,
    borderRadius: 16,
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
  simulationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  simulationTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  simulationResults: {
    gap: 12,
  },
  simulationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  simulationLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  simulationValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  totalRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
  },
  totalValue: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  confirmationCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  confirmationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmationTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  confirmationDetails: {
    gap: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warningBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    alignItems: 'flex-start',
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    lineHeight: 16,
  },
});