import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';
import { CreditCard, ExternalLink } from 'lucide-react-native';
import { supabase } from '@/services/supabaseClient';
import { authService } from '@/services/authService';
import type { StripeProduct } from '@/src/stripe-config';

interface StripeCheckoutProps {
  product: StripeProduct;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function StripeCheckout({ product, onSuccess, onCancel }: StripeCheckoutProps) {
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);

  const handleCheckout = async () => {
    try {
      setIsLoading(true);

      // Check if user is authenticated
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Erreur', 'Vous devez être connecté pour effectuer un achat');
        return;
      }

      // Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        Alert.alert('Erreur', 'Session expirée. Veuillez vous reconnecter.');
        return;
      }

      // Create checkout session
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/stripe-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          price_id: product.priceId,
          mode: product.mode,
          success_url: `${window.location.origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${window.location.origin}/payment-cancel`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la création de la session de paiement');
      }

      if (data.url) {
        // Redirect to Stripe Checkout
        window.location.href = data.url;
      } else {
        throw new Error('URL de paiement non reçue');
      }

    } catch (error) {
      console.error('Erreur checkout:', error);
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Erreur lors du paiement');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.productInfo}>
        <Text style={[styles.productName, { color: theme.colors.text }]}>
          {product.name}
        </Text>
        <Text style={[styles.productDescription, { color: theme.colors.textSecondary }]}>
          {product.description}
        </Text>
        <View style={[styles.badge, { backgroundColor: theme.colors.primary + '20' }]}>
          <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
            {product.mode === 'payment' ? 'Achat unique' : 'Abonnement'}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          title={product.mode === 'payment' ? 'Acheter maintenant' : 'S\'abonner'}
          onPress={handleCheckout}
          loading={isLoading}
          icon={CreditCard}
        />
        
        {onCancel && (
          <SecondaryButton
            title="Annuler"
            onPress={onCancel}
          />
        )}
      </View>

      <View style={[styles.securityInfo, { backgroundColor: theme.colors.success + '10' }]}>
        <ExternalLink size={16} color={theme.colors.success} />
        <Text style={[styles.securityText, { color: theme.colors.success }]}>
          Paiement sécurisé par Stripe
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productInfo: {
    marginBottom: 20,
  },
  productName: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  productDescription: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    lineHeight: 24,
    marginBottom: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
  },
  actions: {
    gap: 12,
    marginBottom: 16,
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  securityText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
});