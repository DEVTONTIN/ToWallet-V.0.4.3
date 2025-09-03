import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Clock, TrendingUp, Coins } from 'lucide-react-native';

interface StakingPosition {
  id: string;
  amount: number;
  apy: number;
  duration: string;
  startDate: string;
  endDate: string;
  estimatedReward: number;
  status: 'active' | 'completed' | 'pending';
}

interface StakingCardProps {
  position: StakingPosition;
  onPress?: () => void;
}

export function StakingCard({ position, onPress }: StakingCardProps) {
  const { theme } = useTheme();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return theme.colors.success;
      case 'completed':
        return theme.colors.primary;
      case 'pending':
        return theme.colors.warning;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Actif';
      case 'completed':
        return 'Terminé';
      case 'pending':
        return 'En attente';
      default:
        return status;
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.amountSection}>
          <Coins size={20} color={theme.colors.primary} />
          <Text style={[styles.amount, { color: theme.colors.text }]}>
            {position.amount.toFixed(2)} FRE
          </Text>
        </View>
        
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(position.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(position.status) }]}>
            {getStatusText(position.status)}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <TrendingUp size={14} color={theme.colors.success} />
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              APY
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.success }]}>
              {position.apy.toFixed(2)}%
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <Clock size={14} color={theme.colors.textSecondary} />
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
              Durée
            </Text>
            <Text style={[styles.detailValue, { color: theme.colors.text }]}>
              {position.duration}
            </Text>
          </View>
        </View>

        <View style={styles.rewardSection}>
          <Text style={[styles.rewardLabel, { color: theme.colors.textSecondary }]}>
            Récompense estimée
          </Text>
          <Text style={[styles.rewardValue, { color: theme.colors.success }]}>
            +{position.estimatedReward.toFixed(4)} FRE
          </Text>
        </View>

        <View style={styles.dateSection}>
          <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
            {position.startDate} → {position.endDate}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amount: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
  },
  details: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  detailValue: {
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
  },
  rewardSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  rewardLabel: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  rewardValue: {
    fontSize: 15,
    fontFamily: 'Inter-Bold',
  },
  dateSection: {
    alignItems: 'center',
  },
  dateText: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
  },
});