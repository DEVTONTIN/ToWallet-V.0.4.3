import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ArrowLeft, Cookie, Settings, ChartBar as BarChart3, Shield, Globe } from 'lucide-react-native';

export default function CookiesScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  
  const [essentialCookies, setEssentialCookies] = useState(true); // Toujours activé
  const [analyticsCookies, setAnalyticsCookies] = useState(false);
  const [marketingCookies, setMarketingCookies] = useState(false);
  const [functionalCookies, setFunctionalCookies] = useState(true);

  const handleSavePreferences = () => {
    // Sauvegarder les préférences dans le stockage local
    const preferences = {
      essential: essentialCookies,
      analytics: analyticsCookies,
      marketing: marketingCookies,
      functional: functionalCookies,
      timestamp: Date.now(),
    };
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('cookiePreferences', JSON.stringify(preferences));
    }
    
    router.back();
  };

  const handleAcceptAll = () => {
    setAnalyticsCookies(true);
    setMarketingCookies(true);
    setFunctionalCookies(true);
    
    const preferences = {
      essential: true,
      analytics: true,
      marketing: true,
      functional: true,
      timestamp: Date.now(),
    };
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('cookiePreferences', JSON.stringify(preferences));
    }
    
    router.back();
  };

  const handleRejectAll = () => {
    setAnalyticsCookies(false);
    setMarketingCookies(false);
    setFunctionalCookies(false);
    
    const preferences = {
      essential: true, // Les cookies essentiels ne peuvent pas être désactivés
      analytics: false,
      marketing: false,
      functional: false,
      timestamp: Date.now(),
    };
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('cookiePreferences', JSON.stringify(preferences));
    }
    
    router.back();
  };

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
          Gestion des cookies
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.iconContainer, { backgroundColor: theme.colors.warning + '20' }]}>
            <Cookie size={32} color={theme.colors.warning} />
          </View>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Préférences des cookies
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Gérez vos préférences de cookies et de stockage local
          </Text>
        </View>

        {/* Introduction */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <Text style={[styles.infoText, { color: theme.colors.primary }]}>
            Nous utilisons des cookies et des technologies de stockage local pour améliorer votre expérience. 
            Vous pouvez choisir quels types de cookies accepter.
          </Text>
        </View>

        {/* Cookies essentiels */}
        <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.cookieHeader}>
            <View style={styles.cookieInfo}>
              <View style={styles.cookieTitleRow}>
                <Shield size={20} color={theme.colors.success} />
                <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                  Cookies essentiels
                </Text>
              </View>
              <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                Nécessaires au fonctionnement de base de l'application. 
                Ils ne peuvent pas être désactivés.
              </Text>
            </View>
            <Switch
              value={essentialCookies}
              onValueChange={() => {}} // Pas de changement possible
              disabled={true}
              trackColor={{ false: theme.colors.border, true: theme.colors.success }}
              thumbColor={theme.colors.success}
            />
          </View>
          <View style={styles.cookieDetails}>
            <Text style={[styles.cookieDetailText, { color: theme.colors.textSecondary }]}>
              • Authentification et session utilisateur
              {'\n'}• Préférences de l'application
              {'\n'}• Sécurité et protection CSRF
            </Text>
          </View>
        </View>

        {/* Cookies fonctionnels */}
        <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.cookieHeader}>
            <View style={styles.cookieInfo}>
              <View style={styles.cookieTitleRow}>
                <Settings size={20} color={theme.colors.primary} />
                <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                  Cookies fonctionnels
                </Text>
              </View>
              <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                Améliorent l'expérience utilisateur avec des fonctionnalités personnalisées.
              </Text>
            </View>
            <Switch
              value={functionalCookies}
              onValueChange={setFunctionalCookies}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={functionalCookies ? theme.colors.primary : theme.colors.background}
            />
          </View>
          <View style={styles.cookieDetails}>
            <Text style={[styles.cookieDetailText, { color: theme.colors.textSecondary }]}>
              • Mémorisation des préférences de thème
              {'\n'}• Sauvegarde de la langue choisie
              {'\n'}• Personnalisation de l'interface
            </Text>
          </View>
        </View>

        {/* Cookies analytiques */}
        <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.cookieHeader}>
            <View style={styles.cookieInfo}>
              <View style={styles.cookieTitleRow}>
                <BarChart3 size={20} color={theme.colors.accent} />
                <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                  Cookies analytiques
                </Text>
              </View>
              <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                Nous aident à comprendre comment vous utilisez l'application pour l'améliorer.
              </Text>
            </View>
            <Switch
              value={analyticsCookies}
              onValueChange={setAnalyticsCookies}
              trackColor={{ false: theme.colors.border, true: theme.colors.accent }}
              thumbColor={analyticsCookies ? theme.colors.accent : theme.colors.background}
            />
          </View>
          <View style={styles.cookieDetails}>
            <Text style={[styles.cookieDetailText, { color: theme.colors.textSecondary }]}>
              • Statistiques d'utilisation anonymes
              {'\n'}• Analyse des performances
              {'\n'}• Détection des erreurs
            </Text>
          </View>
        </View>

        {/* Cookies marketing */}
        <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.cookieHeader}>
            <View style={styles.cookieInfo}>
              <View style={styles.cookieTitleRow}>
                <Globe size={20} color={theme.colors.warning} />
                <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                  Cookies marketing
                </Text>
              </View>
              <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                Utilisés pour vous proposer du contenu et des publicités pertinents.
              </Text>
            </View>
            <Switch
              value={marketingCookies}
              onValueChange={setMarketingCookies}
              trackColor={{ false: theme.colors.border, true: theme.colors.warning }}
              thumbColor={marketingCookies ? theme.colors.warning : theme.colors.background}
            />
          </View>
          <View style={styles.cookieDetails}>
            <Text style={[styles.cookieDetailText, { color: theme.colors.textSecondary }]}>
              • Publicités personnalisées
              {'\n'}• Suivi des conversions
              {'\n'}• Remarketing
            </Text>
          </View>
        </View>

        {/* Informations supplémentaires */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
            Informations supplémentaires
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Vous pouvez modifier ces préférences à tout moment dans les paramètres de l'application. 
            Pour plus d'informations, consultez notre politique de confidentialité complète.
          </Text>
        </View>
      </ScrollView>

      {/* Actions */}
      <View style={styles.footer}>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickButton, { backgroundColor: theme.colors.error + '20' }]}
            onPress={handleRejectAll}
          >
            <Text style={[styles.quickButtonText, { color: theme.colors.error }]}>
              Tout refuser
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.quickButton, { backgroundColor: theme.colors.success + '20' }]}
            onPress={handleAcceptAll}
          >
            <Text style={[styles.quickButtonText, { color: theme.colors.success }]}>
              Tout accepter
            </Text>
          </TouchableOpacity>
        </View>
        
        <PrimaryButton
          title="Sauvegarder mes préférences"
          onPress={handleSavePreferences}
          icon={Settings}
        />
      </View>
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
  infoCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  cookieSection: {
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
  cookieHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cookieInfo: {
    flex: 1,
    marginRight: 16,
  },
  cookieTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  cookieTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  cookieDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  cookieDetails: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  cookieDetailText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  quickActions: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  quickButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
});