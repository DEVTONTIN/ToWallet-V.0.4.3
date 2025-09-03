import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { Clock, Lock, type LucideIcon } from 'lucide-react-native';

interface EarnOpportunity {
  id: string;
  title: string;
  description: string;
  reward: number;
  type: 'staking' | 'referral' | 'task' | 'airdrop' | 'mining';
  duration?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  status: 'available' | 'completed' | 'locked';
  icon: LucideIcon;
}

interface EarnCardProps {
  opportunity: EarnOpportunity;
  onPress: () => void;
}

export function EarnCard({ opportunity, onPress }: EarnCardProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return theme.colors.success;
      case 'medium':
        return theme.colors.warning;
      case 'hard':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return theme.colors.primary;
      case 'completed':
        return theme.colors.success;
      case 'locked':
        return theme.colors.textSecondary;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available':
        return t('available');
      case 'completed':
        return t('completed');
      case 'locked':
        return t('locked');
      default:
        return status;
    }
  };

  const IconComponent = opportunity.icon;
  const isDisabled = opportunity.status === 'completed' || opportunity.status === 'locked';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          opacity: isDisabled ? 0.7 : 1,
        }
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary + '20' }]}>
          <IconComponent size={24} color={theme.colors.primary} />
        </View>
        
        <View style={styles.headerInfo}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {opportunity.title}
          </Text>
          <View style={styles.badges}>
            <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(opportunity.difficulty) + '20' }]}>
              <Text style={[styles.difficultyText, { color: getDifficultyColor(opportunity.difficulty) }]}>
                {t(opportunity.difficulty)}
              </Text>
            </View>
            {opportunity.duration && (
              <View style={styles.durationBadge}>
                <Clock size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.durationText, { color: theme.colors.textSecondary }]}>
                  {opportunity.duration}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.rewardSection}>
          <Text style={[styles.rewardAmount, { color: theme.colors.text }]}>
            +{opportunity.reward} FRE
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(opportunity.status) + '20' }]}>
            {opportunity.status === 'locked' && <Lock size={10} color={getStatusColor(opportunity.status)} />}
            <Text style={[styles.statusText, { color: getStatusColor(opportunity.status) }]}>
              {getStatusText(opportunity.status)}
            </Text>
          </View>
        </View>
      </View>

      <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
        {opportunity.description}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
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
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 6,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 11,
    fontFamily: 'Inter-Medium',
    textTransform: 'uppercase',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
  },
  rewardSection: {
    alignItems: 'flex-end',
  },
  rewardAmount: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontFamily: 'Inter-Medium',
    textTransform: 'uppercase',
  },
  description: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
});