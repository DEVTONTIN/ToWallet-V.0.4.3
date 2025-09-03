import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { ArrowLeft, Scale, Shield, FileText } from 'lucide-react-native';

export default function TermsScreen() {
  const { theme } = useTheme();
  const router = useRouter();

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
          Conditions d'utilisation
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary + '20' }]}>
            <Scale size={32} color={theme.colors.primary} />
          </View>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Conditions d'utilisation
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Dernière mise à jour : 31 août 2025
          </Text>
        </View>

        {/* Introduction */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            1. Introduction
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Bienvenue sur ToWallet (https://towallet.site), une application de portefeuille de cryptomonnaies. 
            En utilisant notre service, vous acceptez ces conditions d'utilisation. 
            Veuillez les lire attentivement avant d'utiliser notre application.
          </Text>
        </View>

        {/* Acceptation des conditions */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            2. Acceptation des conditions
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            En accédant et en utilisant ToWallet, vous acceptez d'être lié par ces conditions d'utilisation 
            et notre politique de confidentialité. Si vous n'acceptez pas ces conditions, 
            veuillez ne pas utiliser notre service.
          </Text>
        </View>

        {/* Description du service */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            3. Description du service
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            ToWallet est une application de portefeuille de cryptomonnaies qui permet aux utilisateurs de :
            {'\n'}• Stocker et gérer des cryptomonnaies (FRE, TON, USDT, BTC)
            {'\n'}• Effectuer des transactions on-chain et off-chain
            {'\n'}• Participer au staking de tokens
            {'\n'}• Acheter des cryptomonnaies avec des cartes bancaires
          </Text>
        </View>

        {/* Responsabilités de l'utilisateur */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            4. Responsabilités de l'utilisateur
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Vous êtes responsable de :
            {'\n'}• La sécurité de votre phrase de récupération et clés privées
            {'\n'}• La vérification des adresses de destination avant les transactions
            {'\n'}• Le respect des lois locales concernant les cryptomonnaies
            {'\n'}• La protection de vos informations de connexion
            {'\n'}• L'utilisation appropriée de notre service
          </Text>
        </View>

        {/* Sécurité et risques */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            5. Sécurité et risques
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Les cryptomonnaies présentent des risques inhérents :
            {'\n'}• Volatilité des prix
            {'\n'}• Perte potentielle de fonds en cas de perte des clés
            {'\n'}• Transactions irréversibles
            {'\n'}• Risques technologiques et de sécurité
            {'\n\n'}Nous ne sommes pas responsables des pertes dues à ces risques.
          </Text>
        </View>

        {/* Limitation de responsabilité */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            6. Limitation de responsabilité
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            ToWallet est fourni "en l'état" sans garantie. Nous ne sommes pas responsables des :
            {'\n'}• Pertes financières liées à l'utilisation du service
            {'\n'}• Interruptions de service ou bugs
            {'\n'}• Actions de tiers ou piratages
            {'\n'}• Erreurs de l'utilisateur
          </Text>
        </View>

        {/* Modifications */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            7. Modifications des conditions
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous nous réservons le droit de modifier ces conditions à tout moment. 
            Les modifications prendront effet immédiatement après publication. 
            Votre utilisation continue du service constitue une acceptation des nouvelles conditions.
          </Text>
        </View>

        {/* Contact */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            8. Contact
          </Text>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Pour toute question concernant ces conditions d'utilisation, 
            veuillez nous contacter à : support@towallet.site
            {'\n\n'}Site web : https://towallet.site
            {'\n'}Email : contact@towallet.site
          </Text>
        </View>
      </ScrollView>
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
  headerCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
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
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  section: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 24,
  },
});