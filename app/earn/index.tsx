import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { StakingCard } from '@/components/StakingCard';
import { SpecialOfferCard } from '@/components/SpecialOfferCard';
import { StakingPackModal } from '@/components/StakingPackModal';
import { RatesTable } from '@/components/RatesTable';
import { DurationSlider } from '@/components/DurationSlider';
import { ArrowLeft, Coins, TrendingUp, Clock, Star, Calculator, Info } from 'lucide-react-native';
import { supabase } from '@/services/supabaseClient';

interface StakingRate {
  duration: string;
  durationDays: number;
  apy: number;
  isMaxRate?: boolean;
}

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

interface StakingPosition {
  id: string;
  amount: number;
  apy: number;
  duration: string;
  startDate: string;
  endDate: string;
  estimatedReward: number;
  status: 'active' | 'completed' | 'pending';
  isSpecialOffer: boolean;
  poolId?: string;
}

export default function EarnScreen() {
  const { theme } = useTheme();
  const { activeWallet } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();
  
  const [refreshing, setRefreshing] = useState(false);
  const [amount, setAmount] = useState('');
  const [customDuration, setCustomDuration] = useState(30);
  const [selectedRate, setSelectedRate] = useState<StakingRate | null>(null);
  const [totalStaked, setTotalStaked] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOffer, setSelectedOffer] = useState<SpecialOffer | null>(null);
  const [showStakingModal, setShowStakingModal] = useState(false);

  // Taux standards (modifiables par la plateforme)
  const standardRates: StakingRate[] = [
    { duration: '1 semaine', durationDays: 7, apy: 0.05 },
    { duration: '1 mois', durationDays: 30, apy: 0.20 },
    { duration: '3 mois', durationDays: 90, apy: 0.50 },
    { duration: '6 mois', durationDays: 180, apy: 0.80 },
    { duration: '1 an', durationDays: 365, apy: 1.20 },
    { duration: '2 ans', durationDays: 730, apy: 2.50 },
    { duration: '5 ans', durationDays: 1825, apy: 5.00, isMaxRate: true },
  ];

  // Offres exceptionnelles (packs de staking)
  const specialOffers: SpecialOffer[] = [
    {
      id: 'elite',
      title: 'Pack Elite',
      apy: 7.5,
      duration: '3 ans',
      durationDays: 1095,
      maxAmount: 5000000,
      userLimit: 0, // Pas de limite
      remaining: 5000000,
      endDate: '2026-09-02',
      isLimited: true,
      poolId: 'elite-pool'
    },
    {
      id: 'premium',
      title: 'Pack Premium',
      apy: 5.0,
      duration: '3 ans',
      durationDays: 1095,
      maxAmount: 7500000,
      userLimit: 0, // Pas de limite
      remaining: 7500000,
      endDate: '2026-09-02',
      isLimited: true,
      poolId: 'premium-pool'
    },
    {
      id: 'standard',
      title: 'Pack Standard',
      apy: 3.0,
      duration: '3 ans',
      durationDays: 1095,
      maxAmount: 10000000,
      userLimit: 0, // Pas de limite
      remaining: 10000000,
      endDate: '2026-09-02',
      isLimited: true,
      poolId: 'standard-pool'
    },
  ];

  useEffect(() => {
    loadStakingData();
  }, []);

  useEffect(() => {
    // Auto-sélection du taux basé sur la durée personnalisée
    const matchingRate = findRateForDuration(customDuration);
    setSelectedRate(matchingRate);
  }, [customDuration]);

  const loadStakingData = async () => {
    try {
      setIsLoading(true);
      
      // Récupérer l'utilisateur actuel
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        console.log('Aucun utilisateur connecté');
        setIsLoading(false);
        return;
      }
      
      // Récupérer les positions de staking de l'utilisateur
      const { data: positions, error } = await supabase.rpc('get_user_staking_positions', {
        user_uuid: session.user.id
      });
      
      if (error) {
        console.error('Erreur lors du chargement des positions de staking:', error);
        Alert.alert('Erreur', 'Impossible de charger vos positions de staking');
      } else if (positions) {
        console.log('Positions de staking chargées:', positions);
        
        // Calculer le total staké et les gains
        let totalStakedAmount = 0;
        let totalEarnedAmount = 0;
        
        // Formater les positions pour l'affichage
        const formattedPositions: StakingPosition[] = positions.map((pos: any) => {
          // Ajouter au total si la position est active
          if (pos.status === 'active') {
            totalStakedAmount += parseFloat(pos.amount);
            totalEarnedAmount += parseFloat(pos.estimated_reward);
          }
          
          return {
            id: pos.id,
            amount: parseFloat(pos.amount),
            apy: parseFloat(pos.apy),
            duration: `${pos.duration_days} jours`,
            startDate: new Date(pos.start_date).toLocaleDateString('fr-FR'),
            endDate: new Date(pos.end_date).toLocaleDateString('fr-FR'),
            estimatedReward: parseFloat(pos.estimated_reward),
            status: pos.status,
            isSpecialOffer: pos.is_special_offer,
            poolId: pos.data?.pool_id
          };
        });
        
        setStakingPositions(formattedPositions);
        setTotalStaked(totalStakedAmount);
        setTotalEarned(totalEarnedAmount);
        
        // Mettre à jour les offres spéciales avec les montants déjà stakés
        updateSpecialOffersWithUserStakes(formattedPositions);
        
        // Récupérer les transactions de staking pour mettre à jour les pools
        await loadPoolUsage();
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données de staking:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPoolUsage = async () => {
    try {
      // Récupérer toutes les positions de staking actives pour chaque pool
      const { data: poolData, error } = await supabase
        .from('staking_positions')
        .select('data, amount')
        .eq('status', 'active')
        .eq('is_special_offer', true);
      
      if (error) {
        console.error('Erreur lors du chargement des données de pool:', error);
        return;
      }
      
      // Calculer l'utilisation de chaque pool
      const poolUsage: Record<string, number> = {};
      
      poolData?.forEach(position => {
        if (position.data) {
          // Essayer différentes clés pour identifier le pool
          const poolId = position.data.pool_id || position.data.offer_id || position.data.type;
          poolUsage[poolId] = (poolUsage[poolId] || 0) + parseFloat(position.amount);
          
          // Aussi compter par type d'offre pour compatibilité
          if (position.data.offer_id) {
            poolUsage[position.data.offer_id] = (poolUsage[position.data.offer_id] || 0) + parseFloat(position.amount);
          }
        }
      });
      
      console.log('Utilisation des pools:', poolUsage);
      
      // Mettre à jour les offres spéciales avec l'utilisation des pools
      specialOffers.forEach(offer => {
        // Essayer plusieurs clés pour trouver l'utilisation du pool
        const used = poolUsage[offer.poolId] || poolUsage[offer.id] || poolUsage[offer.id + '-pool'] || 0;
        if (used > 0) {
          offer.remaining = Math.max(0, offer.maxAmount - used);
          console.log(`Pool ${offer.id}: ${used} FRE utilisés, ${offer.remaining} FRE restants`);
        }
      });
      
    } catch (error) {
      console.error('Erreur lors du chargement de l\'utilisation des pools:', error);
    }
  };

  const updateSpecialOffersWithUserStakes = (positions: StakingPosition[]) => {
    // Pour chaque offre spéciale, calculer combien l'utilisateur a déjà staké
    specialOffers.forEach(offer => {
      const userStakedInPool = positions
        .filter(pos => 
          pos.status === 'active' && 
          pos.isSpecialOffer && 
          (pos.poolId === offer.poolId || 
           (pos.poolId === offer.id) || // Fallback si poolId n'est pas défini
           (offer.id === 'elite' && pos.poolId === 'elite-pool') ||
           (offer.id === 'premium' && pos.poolId === 'premium-pool') ||
           (offer.id === 'standard' && pos.poolId === 'standard-pool'))
        )
        .reduce((sum, pos) => sum + pos.amount, 0);
      
      console.log(`Utilisateur a déjà staké ${userStakedInPool} FRE dans le pool ${offer.id} (${offer.poolId})`);
      
      // Mettre à jour l'offre avec cette information
      offer.userStaked = userStakedInPool;
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStakingData();
    setRefreshing(false);
  };

  const findRateForDuration = (days: number): StakingRate => {
    // Interpolation linéaire entre les taux standards
    const sortedRates = [...standardRates].sort((a, b) => a.durationDays - b.durationDays);
    
    if (days <= sortedRates[0].durationDays) {
      return sortedRates[0];
    }
    
    if (days >= sortedRates[sortedRates.length - 1].durationDays) {
      return sortedRates[sortedRates.length - 1];
    }
    
    // Trouver les deux taux encadrants
    for (let i = 0; i < sortedRates.length - 1; i++) {
      const current = sortedRates[i];
      const next = sortedRates[i + 1];
      
      if (days >= current.durationDays && days <= next.durationDays) {
        // Interpolation linéaire
        const ratio = (days - current.durationDays) / (next.durationDays - current.durationDays);
        const interpolatedAPY = current.apy + (next.apy - current.apy) * ratio;
        
        return {
          duration: `${days} jours`,
          durationDays: days,
          apy: interpolatedAPY,
        };
      }
    }
    
    return sortedRates[0];
  };

  const calculateReturns = () => {
    const principal = parseFloat(amount) || 0;
    const days = customDuration;
    const rate = selectedRate?.apy || 0;
    
    if (principal <= 0 || days <= 0) {
      return { estimatedGain: 0, finalAmount: 0 };
    }
    
    // Calcul avec intérêts composés annuels
    const years = days / 365;
    const finalAmount = principal * Math.pow(1 + rate / 100, years);
    const estimatedGain = finalAmount - principal;
    
    return { estimatedGain, finalAmount };
  };

  const handleStake = async () => {
    const principal = parseFloat(amount) || 0;
    const days = customDuration;
    
    if (!activeWallet) {
      Alert.alert(t('error'), 'Wallet not connected');
      return;
    }
    
    if (principal <= 0) {
      Alert.alert(t('error'), 'Veuillez entrer un montant valide');
      return;
    }
    
    if (principal > activeWallet.balances.fre) {
      Alert.alert(t('error'), 'Solde insuffisant');
      return;
    }
    
    if (days < 7) {
      Alert.alert(t('error'), 'La durée minimale est de 7 jours');
      return;
    }
    
    if (days > 1825) {
      Alert.alert(t('error'), 'La durée maximale est de 5 ans (1825 jours)');
      return;
    }
    
    const { estimatedGain, finalAmount } = calculateReturns();
    
    Alert.alert(
      'Confirmer le staking personnalisé',
      `Montant: ${principal} FRE\nDurée: ${days} jours\nAPY: ${selectedRate?.apy.toFixed(2)}%\nGain estimé: ${estimatedGain.toFixed(4)} FRE\nMontant final: ${finalAmount.toFixed(4)} FRE\n\n⚠️ Les fonds seront bloqués pendant toute la durée.`,
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            try {
              setIsLoading(true);
              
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
                  staking_amount: principal,
                  staking_apy: selectedRate?.apy || 0,
                  staking_duration_days: days,
                  is_special: false,
                  staking_data: { type: 'custom' }
                }
              );
              
              if (stakingError) {
                console.error('Erreur lors de la création de la position de staking:', stakingError);
                Alert.alert('Erreur', 'Impossible de créer la position de staking');
                return;
              }
              
              console.log('Position de staking créée avec succès:', stakingResult);
              
              // Créer une transaction pour enregistrer le staking
              const { data: transactionData, error: transactionError } = await supabase
                .from('transactions')
                .insert({
                  wallet_id: walletId,
                  type: 'sent',
                  asset: 'FRE',
                  amount: principal,
                  to_address: `Staking:Custom`,
                  comment: `Staking personnalisé (${selectedRate?.apy.toFixed(2)}% APY)`,
                  status: 'confirmed'
                })
                .select('id')
                .single();
              
              if (transactionError) {
                console.error('Erreur lors de la création de la transaction:', transactionError);
                // Continue même si la transaction échoue, car le staking a réussi
              } else {
                console.log('Transaction de staking créée avec succès:', transactionData);
              }
              
              Alert.alert('Succès', 'Staking initié avec succès !');
              setAmount('');
              setCustomDuration(30);
              
              // Recharger les données
              await loadStakingData();
              
            } catch (error) {
              console.error('Erreur lors du staking:', error);
              Alert.alert('Erreur', 'Une erreur est survenue lors du staking');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSpecialOffer = (offer: SpecialOffer) => {
    setSelectedOffer(offer);
    setShowStakingModal(true);
  };

  const handleStakingSuccess = async () => {
    // Recharger les données après un staking réussi
    await loadStakingData();
  };

  const formatDuration = (days: number) => {
    if (days < 30) {
      return `${days} jour${days > 1 ? 's' : ''}`;
    } else if (days < 365) {
      const months = Math.round(days / 30);
      return `${months} mois`;
    } else {
      const years = Math.round(days / 365 * 10) / 10;
      return `${years} an${years > 1 ? 's' : ''}`;
    }
  };

  const { estimatedGain, finalAmount } = calculateReturns();
  const maxAmount = activeWallet ? activeWallet.balances.fre : 0;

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
          Staking FRE
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Portfolio Summary */}
        <View style={[styles.portfolioCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.portfolioHeader}>
            <Image
              source={{ uri: 'https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816' }}
              style={styles.portfolioIcon}
              resizeMode="contain"
              lowThreshold={500000} // Seuil d'alerte à 500k FRE restants
            />
            <Text style={[styles.portfolioTitle, { color: theme.colors.text }]}>
              Mon Portfolio Staking
            </Text>
          </View>
          <View style={styles.portfolioStats}>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                Total Staké
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.text }]}>
                {totalStaked.toFixed(2)} FRE
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                Gains Totaux
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.success }]}>
                +{totalEarned.toFixed(2)} FRE
              </Text>
            </View>
          </View>
        </View>

        {/* Packs de Staking */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Star size={20} color={theme.colors.warning} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Packs de Staking
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Taux garantis et plafonnés par utilisateur
          </Text>
          
          <View style={styles.specialOffers}>
            {specialOffers.map((offer) => (
              <SpecialOfferCard
                key={offer.id}
                offer={offer}
                onPress={() => handleSpecialOffer(offer)}
                poolTotal={offer.maxAmount}
                poolUsed={offer.maxAmount - offer.remaining} // Calculé à partir du remaining
                userTotal={offer.userLimit}
                userUsed={offer.userStaked || 0}
              />
            ))}
          </View>
        </View>

        {/* Staking Personnalisé */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Calculator size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Staking Personnalisé
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Choisissez votre durée et votre montant
          </Text>
          
          <View style={[styles.stakingForm, { backgroundColor: theme.colors.surface }]}>
            {/* Montant */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                Montant à staker
              </Text>
              <View style={styles.amountContainer}>
                <TextInput
                  style={[
                    styles.amountInput,
                    {
                      color: theme.colors.text,
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                    }
                  ]}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                />
                
                <Text style={[styles.currency, { color: theme.colors.textSecondary }]}>
                  FRE
                </Text>
              </View>
              <TouchableOpacity
                style={styles.maxButton}
                onPress={() => setAmount(maxAmount.toFixed(4))}
              >
                <Text style={[styles.maxButtonText, { color: theme.colors.primary }]}>
                  Max: {maxAmount.toFixed(4)} FRE
                </Text>
              </TouchableOpacity>
            </View>

            {/* Durée avec curseur */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                Durée de blocage
              </Text>
              
              <DurationSlider
                value={customDuration}
                onValueChange={setCustomDuration}
                minimumValue={7}
                maximumValue={1825}
                step={1}
                formatLabel={formatDuration}
              />
              
              <View style={styles.durationDisplay}>
                <Text style={[styles.durationValue, { color: theme.colors.primary }]}>
                  {formatDuration(customDuration)}
                </Text>
                <Text style={[styles.durationDays, { color: theme.colors.textSecondary }]}>
                  ({customDuration} jours)
                </Text>
              </View>
              
              <Text style={[styles.durationRange, { color: theme.colors.textSecondary }]}>
                Minimum: 7 jours • Maximum: 1825 jours (5 ans)
              </Text>
            </View>

            {/* APY affiché */}
            {selectedRate && (
              <View style={[styles.apyDisplay, { backgroundColor: theme.colors.primary + '10' }]}>
                <TrendingUp size={20} color={theme.colors.primary} />
                <View style={styles.apyInfo}>
                  <Text style={[styles.apyLabel, { color: theme.colors.textSecondary }]}>
                    APY pour {formatDuration(customDuration)}
                  </Text>
                  <Text style={[styles.apyValue, { color: theme.colors.primary }]}>
                    {selectedRate.apy.toFixed(2)}%
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Simulation dynamique */}
        {amount && customDuration && estimatedGain > 0 && (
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
                  {parseFloat(amount).toFixed(4)} FRE
                </Text>
              </View>
              
              <View style={styles.simulationRow}>
                <Text style={[styles.simulationLabel, { color: theme.colors.textSecondary }]}>
                  Gain estimé
                </Text>
                <Text style={[styles.simulationValue, { color: theme.colors.success }]}>
                  +{estimatedGain.toFixed(4)} FRE
                </Text>
              </View>
              
              <View style={[styles.simulationRow, styles.totalRow]}>
                <Text style={[styles.simulationLabel, styles.totalLabel, { color: theme.colors.text }]}>
                  Montant final
                </Text>
                <Text style={[styles.simulationValue, styles.totalValue, { color: theme.colors.text }]}>
                  {finalAmount.toFixed(4)} FRE
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Positions de staking actives */}
        {stakingPositions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Coins size={20} color={theme.colors.success} />
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Mes Positions Actives
              </Text>
            </View>
            
            <View style={styles.stakingPositions}>
              {stakingPositions
                .filter(pos => pos.status === 'active')
                .map((position) => (
                  <StakingCard
                    key={position.id}
                    position={position}
                  />
                ))}
            </View>
          </View>
        )}

        {/* Tableau des taux */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Info size={20} color={theme.colors.textSecondary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Taux Standards
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            ⚠️ Taux indicatifs modifiables selon les conditions de marché
          </Text>
          
          <RatesTable rates={standardRates} />
        </View>

        {/* Bouton de staking */}
        <View style={styles.stakingButton}>
          <PrimaryButton
            title="Commencer le Staking Personnalisé"
            onPress={handleStake}
            disabled={!amount || !customDuration || parseFloat(amount) <= 0}
            icon={Coins}
          />
        </View>

        {/* Avertissement */}
        <View style={[styles.warningCard, { backgroundColor: theme.colors.warning + '10' }]}>
          <Text style={[styles.warningText, { color: theme.colors.warning }]}>
            ⚠️ Important: Les fonds stakés sont bloqués pendant toute la durée choisie. Les taux peuvent être modifiés par la plateforme selon les conditions de marché. Assurez-vous de bien comprendre les risques avant de staker.
          </Text>
        </View>
      </ScrollView>

      {/* Staking Pack Modal */}
      <StakingPackModal
        visible={showStakingModal}
        offer={selectedOffer}
        onClose={() => setShowStakingModal(false)}
        onSuccess={handleStakingSuccess}
      />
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
  portfolioCard: {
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
  portfolioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  portfolioIcon: {
    width: 24,
    height: 24,
  },
  portfolioTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  portfolioStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    flex: 1,
  },
  statLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  sectionSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    marginBottom: 16,
  },
  specialOffers: {
    gap: 12,
  },
  stakingForm: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingRight: 16,
  },
  amountInput: {
    flex: 1,
    padding: 16,
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    borderWidth: 0,
  },
  currency: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  maxButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  maxButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  durationDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  durationValue: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  durationDays: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  durationRange: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 8,
    textAlign: 'center',
  },
  apyDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  apyInfo: {
    flex: 1,
  },
  apyLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 2,
  },
  apyValue: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  simulationCard: {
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
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  totalValue: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  stakingPositions: {
    gap: 12,
  },
  stakingButton: {
    marginBottom: 24,
  },
  warningCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  warningText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
    textAlign: 'center',
  },
});