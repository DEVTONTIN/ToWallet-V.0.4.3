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
import { ArrowLeft, Shield, Eye, Lock, Database, Globe } from 'lucide-react-native';

export default function PrivacyScreen() {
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
          Politique de confidentialité
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.iconContainer, { backgroundColor: theme.colors.success + '20' }]}>
            <Shield size={32} color={theme.colors.success} />
          </View>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Politique de confidentialité
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Dernière mise à jour : 31 août 2025
          </Text>
        </View>

        {/* Introduction */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Eye size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              1. Introduction
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Chez ToWallet, nous respectons votre vie privée et nous nous engageons à protéger vos données personnelles. 
            Cette politique explique comment nous collectons, utilisons et protégeons vos informations.
          </Text>
        </View>

        {/* Données collectées */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Database size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              2. Données collectées
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous collectons les informations suivantes :
            {'\n\n'}• Adresse email (pour l'authentification)
            {'\n'}• Adresses de portefeuilles publiques
            {'\n'}• Historique des transactions
            {'\n'}• Données d'utilisation de l'application
            {'\n'}• Informations techniques (adresse IP, type d'appareil)
            {'\n\n'}Nous ne stockons JAMAIS vos clés privées ou phrases de récupération.
          </Text>
        </View>

        {/* Utilisation des données */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Globe size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              3. Utilisation des données
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Vos données sont utilisées pour :
            {'\n\n'}• Fournir et améliorer nos services
            {'\n'}• Authentifier votre compte
            {'\n'}• Traiter vos transactions
            {'\n'}• Vous envoyer des notifications importantes
            {'\n'}• Assurer la sécurité de la plateforme
            {'\n'}• Respecter nos obligations légales
          </Text>
        </View>

        {/* Sécurité des données */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Lock size={20} color={theme.colors.success} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              4. Sécurité des données
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous mettons en place des mesures de sécurité robustes :
            {'\n\n'}• Chiffrement AES-256 pour toutes les données sensibles
            {'\n'}• Authentification sécurisée avec Supabase
            {'\n'}• Stockage sécurisé des données sur des serveurs protégés
            {'\n'}• Accès limité aux données par notre équipe
            {'\n'}• Surveillance continue des menaces de sécurité
          </Text>
        </View>

        {/* Partage des données */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <FileText size={20} color={theme.colors.warning} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              5. Partage des données
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous ne vendons jamais vos données personnelles. Nous pouvons partager vos informations uniquement :
            {'\n\n'}• Avec votre consentement explicite
            {'\n'}• Pour respecter les obligations légales
            {'\n'}• Avec nos prestataires de services (sous contrat strict)
            {'\n'}• En cas de fusion ou acquisition (avec notification préalable)
          </Text>
        </View>

        {/* Cookies et technologies similaires */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Database size={20} color={theme.colors.accent} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              6. Cookies et stockage local
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous utilisons des technologies de stockage local pour :
            {'\n\n'}• Maintenir votre session de connexion
            {'\n'}• Sauvegarder vos préférences d'application
            {'\n'}• Améliorer les performances de l'application
            {'\n'}• Analyser l'utilisation de nos services
            {'\n\n'}Vous pouvez gérer ces préférences dans les paramètres de votre navigateur.
          </Text>
        </View>

        {/* Vos droits */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Shield size={20} color={theme.colors.success} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              7. Vos droits (RGPD)
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Conformément au RGPD, vous avez le droit de :
            {'\n\n'}• Accéder à vos données personnelles
            {'\n'}• Rectifier des informations incorrectes
            {'\n'}• Supprimer vos données (droit à l'oubli)
            {'\n'}• Limiter le traitement de vos données
            {'\n'}• Portabilité de vos données
            {'\n'}• Vous opposer au traitement
            {'\n\n'}Pour exercer ces droits, contactez-nous à : privacy@towallet.site
          </Text>
        </View>

        {/* Conservation des données */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Database size={20} color={theme.colors.textSecondary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              8. Conservation des données
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Nous conservons vos données personnelles aussi longtemps que nécessaire pour :
            {'\n\n'}• Fournir nos services
            {'\n'}• Respecter nos obligations légales
            {'\n'}• Résoudre les litiges
            {'\n'}• Faire respecter nos accords
            {'\n\n'}Les données inactives sont supprimées après 3 ans d'inactivité.
          </Text>
        </View>

        {/* Transferts internationaux */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Globe size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              9. Transferts internationaux
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Vos données peuvent être traitées dans des pays autres que votre pays de résidence. 
            Nous nous assurons que ces transferts respectent les normes de protection des données 
            applicables et utilisent des clauses contractuelles types approuvées.
          </Text>
        </View>

        {/* Contact */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <FileText size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              10. Contact
            </Text>
          </View>
          <Text style={[styles.sectionText, { color: theme.colors.textSecondary }]}>
            Pour toute question concernant cette politique de confidentialité :
            {'\n\n'}• Email : privacy@towallet.site
            {'\n'}• Support : support@towallet.site
            {'\n'}• Site web : https://towallet.site
            {'\n'}• Adresse : ToWallet, Protection des données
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
    paddingBottom: 20,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  sectionText: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 24,
  },
});