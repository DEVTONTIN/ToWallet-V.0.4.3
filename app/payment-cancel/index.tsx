import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { Circle as XCircle, ArrowLeft, CreditCard, CircleHelp as HelpCircle } from 'lucide-react-native';

export default function PaymentCancelScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  const handleGoBack = () => {
    router.back();
  };

  const handleGoHome = () => {
    router.replace('/(tabs)');
  };

  const handleTryAgain = () => {
    router.push('/buy');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Cancel Icon */}
        <View style={[styles.cancelIcon, { backgroundColor: theme.colors.warning + '20' }]}>
          <XCircle size={64} color={theme.colors.warning} />
        </View>

        {/* Cancel Message */}
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Paiement annulé
        </Text>
        
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Votre paiement a été annulé. Aucun montant n'a été débité de votre compte.
        </Text>

        {/* Information Card */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.infoRow}>
            <HelpCircle size={20} color={theme.colors.primary} />
            <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
              Que s'est-il passé ?
            </Text>
          </View>
          
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Le processus de paiement a été interrompu. Cela peut arriver si vous avez fermé la fenêtre de paiement ou cliqué sur le bouton retour.
          </Text>
        </View>

        {/* Reasons Card */}
        <View style={[styles.reasonsCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.reasonsTitle, { color: theme.colors.text }]}>
            Raisons possibles
          </Text>
          
          <View style={styles.reasonsList}>
            <View style={styles.reason}>
              <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>•</Text>
              <Text style={[styles.reasonText, { color: theme.colors.textSecondary }]}>
                Vous avez fermé la fenêtre de paiement
              </Text>
            </View>
            
            <View style={styles.reason}>
              <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>•</Text>
              <Text style={[styles.reasonText, { color: theme.colors.textSecondary }]}>
                Vous avez cliqué sur "Retour" ou "Annuler"
              </Text>
            </View>
            
            <View style={styles.reason}>
              <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>•</Text>
              <Text style={[styles.reasonText, { color: theme.colors.textSecondary }]}>
                Problème de connexion internet
              </Text>
            </View>
            
            <View style={styles.reason}>
              <Text style={[styles.bullet, { color: theme.colors.textSecondary }]}>•</Text>
              <Text style={[styles.reasonText, { color: theme.colors.textSecondary }]}>
                Session expirée
              </Text>
            </View>
          </View>
        </View>

        {/* Help Card */}
        <View style={[styles.helpCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <Text style={[styles.helpTitle, { color: theme.colors.primary }]}>
            Besoin d'aide ?
          </Text>
          
          <Text style={[styles.helpText, { color: theme.colors.text }]}>
            Si vous rencontrez des difficultés avec le paiement, n'hésitez pas à nous contacter. Notre équipe support est là pour vous aider.
          </Text>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <PrimaryButton
          title="Réessayer le paiement"
          onPress={handleTryAgain}
          icon={CreditCard}
        />
        
        <View style={styles.secondaryActions}>
          <SecondaryButton
            title="Retour"
            onPress={handleGoBack}
            icon={ArrowLeft}
          />
        </View>
        
        <View style={styles.tertiaryAction}>
          <Text 
            style={[styles.linkText, { color: theme.colors.primary }]}
            onPress={handleGoHome}
          >
            Retour à l'accueil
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
  cancelIcon: {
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
  infoCard: {
    width: '100%',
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  infoText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  reasonsCard: {
    width: '100%',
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
  reasonsTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
  },
  reasonsList: {
    gap: 8,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    fontSize: 16,
    lineHeight: 20,
  },
  reasonText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  helpCard: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
  },
  helpTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  helpText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  secondaryActions: {
    marginTop: 12,
  },
  tertiaryAction: {
    alignItems: 'center',
    marginTop: 16,
  },
  linkText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textDecorationLine: 'underline',
  },
});