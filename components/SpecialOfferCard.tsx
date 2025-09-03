import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Star, Clock, TrendingUp } from 'lucide-react-native';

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
}

interface SpecialOfferCardProps {
  offer: SpecialOffer;
  onPress: () => void;
  poolTotal?: number;
  poolUsed?: number;
  userTotal?: number;
  userUsed?: number;
  lowThreshold?: number;
}

export function SpecialOfferCard({ 
  offer, 
  onPress, 
  poolTotal = 0, 
  poolUsed = 0, 
  userTotal = 0, 
  userUsed = 0,
  lowThreshold = 1000000 
}: SpecialOfferCardProps) {
  const { theme } = useTheme();

  // Use the offer properties if poolTotal/poolUsed are not provided
  const effectivePoolTotal = poolTotal || offer.maxAmount;
  const effectivePoolUsed = poolUsed || (offer.maxAmount - offer.remaining);
  
  // Calculate percentages
  const poolRemainingPercentage = Math.max(0, Math.min(100, ((effectivePoolTotal - effectivePoolUsed) / effectivePoolTotal) * 100));
  const userRemainingPercentage = userTotal > 0 ? ((userTotal - userUsed) / userTotal) * 100 : 100;
  
  // Determine if the pool is almost full (less than 1 million FRE remaining)
  const isPoolLow = effectivePoolTotal - effectivePoolUsed <= lowThreshold;
  
  // Couleur de la barre de progression du pool
  const poolProgressColor = isPoolLow ? theme.colors.error : theme.colors.primary;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Star size={16} color={theme.colors.warning} />
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {offer.title}
          </Text>
        </View>
        <View style={[styles.apyBadge, { backgroundColor: theme.colors.success + '20' }]}>
          <TrendingUp size={14} color={theme.colors.success} />
          <Text style={[styles.apyText, { color: theme.colors.success }]}>
            {offer.apy}% APY
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Clock size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
            Durée: {offer.duration}
          </Text>
        </View>
      </View>

      {/* Pool Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressTitle, { color: theme.colors.text }]}>
            Pool Total: {offer.maxAmount.toLocaleString()} FRE
          </Text>
        </View>
        
        <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: poolProgressColor,
                width: `${100 - poolRemainingPercentage}%`,
              },
            ]}
          />
        </View>
        
        <Text style={[styles.progressText, { 
          color: isPoolLow ? theme.colors.error : theme.colors.textSecondary 
        }]}>
          {isPoolLow ? 'Pool presque complet!' : `${(effectivePoolTotal - effectivePoolUsed).toLocaleString()} FRE disponibles`}
        </Text>
      </View>


      <Text style={[styles.endDate, { color: theme.colors.textSecondary }]}>
        Valide jusqu'au {new Date(offer.endDate).toLocaleDateString('fr-FR')}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  apyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  apyText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  details: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  progressSection: {
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  progressValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'right',
  },
  userLimitSection: {
    marginBottom: 12,
  },
  userLimitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  userLimitTitle: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  userLimitValue: {
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
  },
  userLimitBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: 4,
  },
  userLimitFill: {
    height: '100%',
    borderRadius: 3,
  },
  userLimitText: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
  },
  endDate: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});