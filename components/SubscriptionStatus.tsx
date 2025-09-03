import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/services/supabaseClient';
import { authService } from '@/services/authService';
import { CircleCheck as CheckCircle, Clock, CircleAlert as AlertCircle, CreditCard } from 'lucide-react-native';

interface SubscriptionData {
  subscription_status: string;
  price_id: string | null;
  current_period_start: number | null;
  current_period_end: number | null;
  cancel_at_period_end: boolean;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
}

interface SubscriptionStatusProps {
  onManageSubscription?: () => void;
}

export function SubscriptionStatus({ onManageSubscription }: SubscriptionStatusProps) {
  const { theme } = useTheme();
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubscriptionStatus();
  }, []);

  const loadSubscriptionStatus = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('stripe_user_subscriptions')
        .select('*')
        .maybeSingle();

      if (error) {
        console.error('Error loading subscription:', error);
      } else {
        setSubscription(data);
      }
    } catch (error) {
      console.error('Error loading subscription status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = () => {
    if (!subscription) return null;

    switch (subscription.subscription_status) {
      case 'active':
        return <CheckCircle size={20} color={theme.colors.success} />;
      case 'trialing':
        return <Clock size={20} color={theme.colors.warning} />;
      case 'past_due':
      case 'canceled':
      case 'unpaid':
        return <AlertCircle size={20} color={theme.colors.error} />;
      default:
        return <Clock size={20} color={theme.colors.textSecondary} />;
    }
  };

  const getStatusColor = () => {
    if (!subscription) return theme.colors.textSecondary;

    switch (subscription.subscription_status) {
      case 'active':
        return theme.colors.success;
      case 'trialing':
        return theme.colors.warning;
      case 'past_due':
      case 'canceled':
      case 'unpaid':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = () => {
    if (!subscription) return 'Aucun abonnement';

    switch (subscription.subscription_status) {
      case 'active':
        return 'Abonnement actif';
      case 'trialing':
        return 'Période d\'essai';
      case 'past_due':
        return 'Paiement en retard';
      case 'canceled':
        return 'Abonnement annulé';
      case 'unpaid':
        return 'Paiement échoué';
      case 'not_started':
        return 'Aucun abonnement';
      default:
        return subscription.subscription_status;
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('fr-FR');
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Chargement...
        </Text>
      </View>
    );
  }

  if (!subscription || subscription.subscription_status === 'not_started') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.statusRow}>
          <Clock size={20} color={theme.colors.textSecondary} />
          <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
            Aucun abonnement actif
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.statusRow}>
        {getStatusIcon()}
        <Text style={[styles.statusText, { color: getStatusColor() }]}>
          {getStatusText()}
        </Text>
      </View>

      {subscription.current_period_end && (
        <Text style={[styles.periodText, { color: theme.colors.textSecondary }]}>
          {subscription.cancel_at_period_end 
            ? `Se termine le ${formatDate(subscription.current_period_end)}`
            : `Renouvellement le ${formatDate(subscription.current_period_end)}`
          }
        </Text>
      )}

      {subscription.payment_method_brand && subscription.payment_method_last4 && (
        <View style={styles.paymentMethod}>
          <CreditCard size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.paymentText, { color: theme.colors.textSecondary }]}>
            {subscription.payment_method_brand.toUpperCase()} •••• {subscription.payment_method_last4}
          </Text>
        </View>
      )}

      {onManageSubscription && (
        <TouchableOpacity
          style={[styles.manageButton, { borderColor: theme.colors.primary }]}
          onPress={onManageSubscription}
        >
          <Text style={[styles.manageButtonText, { color: theme.colors.primary }]}>
            Gérer l'abonnement
          </Text>
        </TouchableOpacity>
      )}
    </View>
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
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  statusText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  periodText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  paymentText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  manageButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  manageButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  loadingText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});