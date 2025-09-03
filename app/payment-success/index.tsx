import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { CircleCheck as CheckCircle, Chrome as Home, Receipt } from 'lucide-react-native';

export default function PaymentSuccessScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { session_id } = useLocalSearchParams();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading time for payment confirmation
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleGoHome = () => {
    router.replace('/(tabs)');
  };

  const handleViewReceipt = () => {
    // Navigate to receipt/order history page
    router.push('/(tabs)/transactions');
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <View style={[styles.loadingIcon, { backgroundColor: theme.colors.primary + '20' }]}>
            <CheckCircle size={48} color={theme.colors.primary} />
          </View>
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Confirmation du paiement...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Success Icon */}
        <View style={[styles.successIcon, { backgroundColor: theme.colors.success + '20' }]}>
          <CheckCircle size={64} color={theme.colors.success} />
        </View>

        {/* Success Message */}
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Paiement réussi !
        </Text>
        
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Votre achat a été traité avec succès. Vous devriez recevoir un email de confirmation sous peu.
        </Text>

        {/* Transaction Details */}
        <View style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.detailRow}>
            <Receipt size={20} color={theme.colors.primary} />
            <Text style={[styles.detailLabel, { color: theme.colors.text }]}>
              Référence de transaction
            </Text>
          </View>
          
          {session_id && (
            <Text style={[styles.sessionId, { color: theme.colors.textSecondary }]}>
              {typeof session_id === 'string' ? session_id.slice(0, 20) + '...' : 'N/A'}
            </Text>
          )}
          
          <Text style={[styles.confirmationText, { color: theme.colors.textSecondary }]}>
            Votre commande est en cours de traitement. Les FRE seront ajoutés à votre portefeuille dans les prochaines minutes.
          </Text>
        </View>

        {/* Next Steps */}
        <View style={[styles.nextStepsCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <Text style={[styles.nextStepsTitle, { color: theme.colors.primary }]}>
            Prochaines étapes
          </Text>
          
          <View style={styles.stepsList}>
            <View style={styles.step}>
              <Text style={[styles.stepNumber, { backgroundColor: theme.colors.primary, color: 'white' }]}>
                1
              </Text>
              <Text style={[styles.stepText, { color: theme.colors.text }]}>
                Vérifiez votre email pour la confirmation
              </Text>
            </View>
            
            <View style={styles.step}>
              <Text style={[styles.stepNumber, { backgroundColor: theme.colors.primary, color: 'white' }]}>
                2
              </Text>
              <Text style={[styles.stepText, { color: theme.colors.text }]}>
                Les FRE apparaîtront dans votre portefeuille
              </Text>
            </View>
            
            <View style={styles.step}>
              <Text style={[styles.stepNumber, { backgroundColor: theme.colors.primary, color: 'white' }]}>
                3
              </Text>
              <Text style={[styles.stepText, { color: theme.colors.text }]}>
                Commencez à utiliser vos nouveaux tokens
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <PrimaryButton
          title="Retour à l'accueil"
          onPress={handleGoHome}
          icon={Home}
        />
        
        <View style={styles.secondaryAction}>
          <Text 
            style={[styles.linkText, { color: theme.colors.primary }]}
            onPress={handleViewReceipt}
          >
            Voir mes transactions
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 18,
    fontFamily: 'Inter-Medium',
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  detailsCard: {
    width: '100%',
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
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  detailLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  sessionId: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  confirmationText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  nextStepsCard: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
  },
  nextStepsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  stepsList: {
    gap: 12,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  secondaryAction: {
    alignItems: 'center',
    marginTop: 16,
  },
  linkText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textDecorationLine: 'underline',
  },
});