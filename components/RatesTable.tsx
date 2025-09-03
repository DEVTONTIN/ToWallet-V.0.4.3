import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { TrendingUp, Clock } from 'lucide-react-native';

interface StakingRate {
  duration: string;
  durationDays: number;
  apy: number;
  isMaxRate?: boolean;
}

interface RatesTableProps {
  rates: StakingRate[];
}

export function RatesTable({ rates }: RatesTableProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <View style={styles.headerCell}>
          <Clock size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.headerText, { color: theme.colors.textSecondary }]}>
            Durée
          </Text>
        </View>
        <View style={styles.headerCell}>
          <TrendingUp size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.headerText, { color: theme.colors.textSecondary }]}>
            APY
          </Text>
        </View>
      </View>

      {rates.map((rate, index) => (
        <View
          key={index}
          style={[
            styles.row,
            {
              backgroundColor: rate.isMaxRate
                ? theme.colors.primary + '10'
                : 'transparent',
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.cell}>
            <Text style={[styles.cellText, { color: theme.colors.text }]}>
              {rate.duration}
            </Text>
            {rate.isMaxRate && (
              <View style={[styles.maxBadge, { backgroundColor: theme.colors.primary }]}>
                <Text style={[styles.maxBadgeText, { color: 'white' }]}>
                  MAX
                </Text>
              </View>
            )}
          </View>
          <View style={styles.cell}>
            <Text
              style={[
                styles.cellText,
                styles.apyText,
                {
                  color: rate.isMaxRate
                    ? theme.colors.primary
                    : theme.colors.success,
                },
              ]}
            >
              {rate.apy.toFixed(2)}%
            </Text>
          </View>
        </View>
      ))}

      <View style={[styles.footer, { borderTopColor: theme.colors.border }]}>
        <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
          Les taux sont calculés avec intérêts composés annuels
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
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
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  headerCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  cell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cellText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  apyText: {
    fontFamily: 'Inter-SemiBold',
  },
  maxBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  maxBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter-Bold',
  },
  footer: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});