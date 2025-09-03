import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { authService } from '@/services/authService';
import { ArrowLeft, Mail, Lock, Eye, EyeOff, Shield } from 'lucide-react-native';

export default function AuthScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { wallets, createWallet } = useWallet();
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialMode = params.mode === 'signup' ? false : true;
  
  const [isLogin, setIsLogin] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleBackToLanding = () => {
    router.replace('/landing');
  };

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  };

  const validatePassword = (password: string): boolean => {
    return password.trim().length >= 6;
  };

  const validatePasswordsMatch = (pass1: string, pass2: string): boolean => {
    return pass1.trim() === pass2.trim();
  };

  const handleAuth = async () => {
    // Nettoyer les entrées
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanConfirmPassword = confirmPassword.trim();

    if (!validateEmail(cleanEmail)) {
      Alert.alert('Erreur', 'Veuillez entrer une adresse email valide');
      return;
    }

    if (!validatePassword(cleanPassword)) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (!isLogin) {
      if (!cleanConfirmPassword) {
        Alert.alert('Erreur', 'Veuillez confirmer votre mot de passe');
        return;
      }

      if (!validatePasswordsMatch(cleanPassword, cleanConfirmPassword)) {
        Alert.alert(
          'Erreur', 
          `Les mots de passe ne correspondent pas.\nMot de passe: "${cleanPassword}"\nConfirmation: "${cleanConfirmPassword}"`
        );
        return;
      }
    }

    setIsLoading(true);

    try {
      let result;
      
      if (isLogin) {
        result = await authService.login(cleanEmail, cleanPassword);
      } else {
        result = await authService.register(cleanEmail, cleanPassword);
      }

      if (result.success) {
        if (result.wallet) {
          // Créer le wallet avec les données reçues
          await createWallet(result.wallet.mnemonic, result.wallet.name);
          router.replace('/(tabs)');
        } else if (isLogin) {
          // Pas de wallet trouvé lors de la connexion - rediriger vers la création/importation
          Alert.alert(
            'Portefeuille requis',
            'Aucun portefeuille trouvé pour votre compte. Vous devez créer ou importer un portefeuille.',
            [
              {
                text: 'Créer un portefeuille',
                onPress: () => router.push('/wallet-setup')
              }
            ]
          );
        } else {
          // Inscription réussie mais pas de wallet (cas rare) - rediriger vers l'accueil quand même
          router.replace('/(tabs)');
        }
      } else {
        Alert.alert('Erreur', result.error || 'Échec de l\'authentification');
      }
    } catch (error) {
      console.error('Erreur d\'authentification:', error);
      Alert.alert('Erreur', 'Une erreur est survenue lors de l\'authentification');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header avec bouton retour */}
      <View style={styles.headerWithBack}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackToLanding}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          {isLogin ? 'Connexion' : 'Inscription'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Logo Banner */}
          <View style={[styles.logoBanner, { backgroundColor: '#0A0F1C' }]}>
            <Image
              source={{ uri: 'https://0d20715ab7.clvaw-cdnwnd.com/33ae15b445e1f4c8edc400f1cd92e4c5/200000095-a8640a8641/ChatGPT%20Image%2012%20juin%202025%2C%2020_01_09.webp?ph=0d20715ab7' }}
              style={styles.bannerLogo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {isLogin ? 'Connexion' : 'Créer un compte'}
              </Text>
              <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
                {isLogin 
                  ? 'Connectez-vous à votre portefeuille ToWalletToWallet'
                  : 'Créez votre portefeuille sécurisé avec votre email'
                }
              </Text>
            </View>

            <View style={styles.form}>
              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  Adresse email
                </Text>
                <View style={[
                  styles.inputContainer,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  }
                ]}>
                  <Mail size={20} color={theme.colors.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.colors.text }]}
                    placeholder="votre.email@exemple.com"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              {/* Mot de passe */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  Mot de passe
                </Text>
                <View style={[
                  styles.inputContainer,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  }
                ]}>
                  <Lock size={20} color={theme.colors.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.colors.text }]}
                    placeholder="Minimum 6 caractères"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    {showPassword ? (
                      <EyeOff size={20} color={theme.colors.textSecondary} />
                    ) : (
                      <Eye size={20} color={theme.colors.textSecondary} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirmer le mot de passe (inscription uniquement) */}
              {!isLogin && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                    Confirmer le mot de passe
                  </Text>
                  <View style={[
                    styles.inputContainer,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    }
                  ]}>
                    <Lock size={20} color={theme.colors.textSecondary} />
                    <TextInput
                      style={[styles.input, { color: theme.colors.text }]}
                      placeholder="Confirmez votre mot de passe"
                      placeholderTextColor={theme.colors.textSecondary}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={styles.eyeButton}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={20} color={theme.colors.textSecondary} />
                      ) : (
                        <Eye size={20} color={theme.colors.textSecondary} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Bouton principal */}
              <View style={styles.buttonContainer}>
                <PrimaryButton
                  title={isLogin ? 'Se connecter' : 'Créer le compte'}
                  onPress={handleAuth}
                  loading={isLoading}
                  disabled={!email || !password || (!isLogin && !confirmPassword)}
                />
              </View>

              {/* Lien pour changer de mode */}
              <View style={styles.switchContainer}>
                <Text style={[styles.switchText, { color: theme.colors.textSecondary }]}>
                  {isLogin ? 'Pas encore de compte ?' : 'Déjà un compte ?'}
                </Text>
                <TouchableOpacity onPress={toggleAuthMode}>
                  <Text style={[styles.switchLink, { color: theme.colors.primary }]}>
                    {isLogin ? 'Créer un compte' : 'Se connecter'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Badge de sécurité */}
            <View style={styles.footer}>
              <View style={styles.securityBadge}>
                <Shield size={16} color={theme.colors.success} />
                <Text style={[styles.securityText, { color: theme.colors.success }]}>
                  Chiffrement sécurisé 256-bit
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerWithBack: {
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
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  placeholder: {
    width: 40,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  logoBanner: {
    width: '100%',
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bannerLogo: {
    width: '100%',
    height: 120,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  form: {
    marginBottom: 40,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    paddingVertical: 12,
  },
  eyeButton: {
    padding: 4,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  switchText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  switchLink: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textDecorationLine: 'underline',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  securityText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
});