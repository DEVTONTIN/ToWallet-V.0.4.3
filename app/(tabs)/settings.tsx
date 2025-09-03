import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  Image,
  Platform,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { useLegal } from '@/contexts/LegalContext';
import { SeedPhraseModal } from '@/components/SeedPhraseModal';
import { SubscriptionStatus } from '@/components/SubscriptionStatus';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { Moon, Sun, Globe, Shield, Key, TriangleAlert, LogOut, UserPlus, ChevronRight, Copy, Info, CreditCard, Wallet, Bell, CircleHelp as HelpCircle, ExternalLink, Smartphone, Lock, Fingerprint, Share2, Brush, Hash, Cookie, FileText, Scale } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';
import { authService } from '@/services/authService';

export default function SettingsScreen() {
  const { theme, toggleTheme, isDark } = useTheme();
  const { activeWallet, clearAllWallets } = useWallet();
  const { t, language, toggleLanguage } = useTranslation();
  const { checkLegalStatus } = useLegal();
  const router = useRouter();
  const [showSeedPhrase, setShowSeedPhrase] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [appVersion, setAppVersion] = useState('0.3.9');
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedInternalId, setCopiedInternalId] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    checkAuthentication();
  }, []);

  useEffect(() => {
    if (copiedAddress) {
      const timer = setTimeout(() => {
        setCopiedAddress(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [copiedAddress]);

  useEffect(() => {
    if (copiedInternalId) {
      const timer = setTimeout(() => {
        setCopiedInternalId(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [copiedInternalId]);

  const checkAuthentication = () => {
    const currentUser = authService.getCurrentUser();
    setIsAuthenticated(!!currentUser);
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  const handleLanguageToggle = () => {
    toggleLanguage();
  };

  const handleCopyAddress = async () => {
    if (activeWallet?.address) {
      try {
        await clipboardService.copyToClipboard(activeWallet.address);
        setCopiedAddress(true);
        Alert.alert(t('success'), t('addressCopied'));
      } catch (error) {
        Alert.alert(t('error'), 'Failed to copy address');
      }
    }
  };

  const handleCopyInternalId = async () => {
    if (activeWallet?.internalId) {
      try {
        await clipboardService.copyToClipboard(activeWallet.internalId);
        setCopiedInternalId(true);
        Alert.alert(t('success'), `ID interne ${activeWallet.internalId} copié`);
      } catch (error) {
        Alert.alert(t('error'), 'Impossible de copier l\'ID');
      }
    }
  };

  const handleViewSeedPhrase = () => {
    if (!activeWallet) {
      Alert.alert(t('error'), 'No active wallet found');
      return;
    }

    Alert.alert(
      'Afficher la phrase de récupération',
      'Êtes-vous sûr de vouloir afficher votre phrase de récupération ? Assurez-vous que personne ne regarde votre écran.',
      [
        {
          text: t('cancel'),
          style: 'cancel',
        },
        {
          text: 'Afficher',
          style: 'default',
          onPress: () => setShowSeedPhrase(true),
        },
      ]
    );
  };

  const handleBiometricAuth = () => {
    Alert.alert(
      t('biometricAuth'),
      'L\'authentification biométrique sera disponible dans une prochaine mise à jour.',
      [{ text: 'OK' }]
    );
  };

  const handleCreateNewWallet = () => {
    Alert.alert(
      'Créer un nouveau portefeuille',
      'Voulez-vous créer un nouveau portefeuille ?',
      [
        {
          text: t('cancel'),
          style: 'cancel',
        },
        {
          text: 'Créer',
          style: 'default',
          onPress: () => {
            router.push('/auth');
          },
        },
      ]
    );
  };

  const handleManageSubscription = () => {
    // Navigate to subscription management or open external portal
    Alert.alert(
      'Gérer l\'abonnement',
      'Cette fonctionnalité sera disponible dans une prochaine mise à jour.',
      [{ text: 'OK' }]
    );
  };

  const handleBuyTokens = () => {
    router.push('/buy');
  };

  const handleNotificationSettings = () => {
    Alert.alert(
      'Paramètres de notification',
      'Les paramètres de notification seront disponibles dans une prochaine mise à jour.',
      [{ text: 'OK' }]
    );
  };

  const handleHelpSupport = () => {
    Alert.alert(
      'Aide & Support',
      'Comment pouvons-nous vous aider ?',
      [
        {
          text: 'FAQ',
          onPress: () => {
            // Ouvrir la FAQ
            if (Platform.OS === 'web') {
              window.open('https://www.towallet.site/faq', '_blank');
            } else {
              Linking.openURL('https://www.towallet.site/faq');
            }
          }
        },
        {
          text: 'Contacter le support',
          onPress: () => {
            // Ouvrir le formulaire de contact
            if (Platform.OS === 'web') {
              window.open('https://www.towallet.site/support', '_blank');
            } else {
              Linking.openURL('https://www.towallet.site/support');
            }
          }
        },
        {
          text: 'Annuler',
          style: 'cancel'
        }
      ]
    );
  };

  const handleShareApp = () => {
    const message = "Découvrez ToWalletToWallet, le portefeuille crypto simple et sécurisé ! https://www.towallet.site";
    
    if (Platform.OS === 'web') {
      if (navigator.share) {
        navigator.share({
          title: 'ToWalletToWallet',
          text: message,
          url: 'https://www.towallet.site',
        }).catch(err => {
          console.error('Error sharing:', err);
        });
      } else {
        // Fallback pour les navigateurs qui ne supportent pas l'API Web Share
        Alert.alert(
          'Partager l\'application',
          'Copiez ce lien et partagez-le avec vos amis : https://www.towallet.site'
        );
      }
    } else {
      // Pour les plateformes mobiles
      Share.share({
        message: message,
      }).catch(err => {
        console.error('Error sharing:', err);
      });
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const handleAccountLogout = async () => {
    try {
      setIsLoggingOut(true);
      
      // Déconnexion complète du compte Supabase
      await authService.logout();
      
      // Nettoyer les données locales
      clearAllWallets();
      
      // Fermer la modal
      setShowLogoutModal(false);
      
      // Rediriger vers la page d'authentification
      router.replace('/auth');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      Alert.alert('Erreur', 'Impossible de se déconnecter. Veuillez réessayer.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleDeleteWallet = () => {
    Alert.alert(
      t('deleteWallet'),
      'Cela supprimera définitivement votre portefeuille de cet appareil ET déconnectera votre compte. Assurez-vous d\'avoir sauvegardé votre phrase de récupération.',
      [
        {
          text: t('cancel'),
          style: 'cancel',
        },
        {
          text: 'Supprimer et déconnecter',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirmation finale',
              'Êtes-vous absolument sûr ? Cette action supprimera votre portefeuille ET vous déconnectera de votre compte. C\'est irréversible.',
              [
                {
                  text: t('cancel'),
                  style: 'cancel',
                },
                {
                  text: 'Supprimer et déconnecter',
                  style: 'destructive',
                  onPress: handleAccountLogout,
                },
              ]
            );
          },
        },
      ]
    );
  };

  const SettingsItem = ({ 
    icon: Icon, 
    title, 
    subtitle, 
    onPress, 
    showArrow = true, 
    iconColor, 
    rightElement 
  }: {
    icon: any;
    title: string;
    subtitle?: string;
    onPress: () => void;
    showArrow?: boolean;
    iconColor?: string;
    rightElement?: React.ReactNode;
  }) => (
    <TouchableOpacity
      style={[styles.settingsItem, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.settingsItemLeft}>
        <View style={[styles.iconContainer, { backgroundColor: (iconColor || theme.colors.primary) + '15' }]}>
          <Icon size={20} color={iconColor || theme.colors.primary} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.itemTitle, { color: theme.colors.text }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.itemSubtitle, { color: theme.colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      
      <View style={styles.settingsItemRight}>
        {rightElement}
        {showArrow && (
          <ChevronRight size={18} color={theme.colors.textSecondary} />
        )}
      </View>
    </TouchableOpacity>
  );

  const formatAddress = (address: string) => {
    if (!address) return 'N/A';
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {t('settings')}
        </Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profil & Wallet */}
        {activeWallet && (
          <View style={styles.section}>
            <View style={[styles.profileCard, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.profileHeader}>
                <View style={[styles.profileAvatar, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Wallet size={24} color={theme.colors.primary} />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={[styles.profileName, { color: theme.colors.text }]}>
                    {activeWallet.name}
                  </Text>
                  <Text style={[styles.profileSubtitle, { color: theme.colors.textSecondary }]}>
                    {formatAddress(activeWallet.address)}
                  </Text>
                </View>
              </View>

              <View style={styles.addressActions}>
                <TouchableOpacity 
                  style={[styles.addressButton, { 
                    backgroundColor: copiedAddress ? theme.colors.success + '15' : theme.colors.primary + '15'
                  }]}
                  onPress={handleCopyAddress}
                >
                  {copiedAddress ? (
                    <>
                      <Check size={14} color={theme.colors.success} />
                      <Text style={[styles.addressButtonText, { color: theme.colors.success }]}>
                        Copié
                      </Text>
                    </>
                  ) : (
                    <>
                      <Copy size={14} color={theme.colors.primary} />
                      <Text style={[styles.addressButtonText, { color: theme.colors.primary }]}>
                        Copier l'adresse
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.addressButton, { 
                    backgroundColor: copiedInternalId ? theme.colors.success + '15' : theme.colors.primary + '15'
                  }]}
                  onPress={handleCopyInternalId}
                >
                  {copiedInternalId ? (
                    <>
                      <Check size={14} color={theme.colors.success} />
                      <Text style={[styles.addressButtonText, { color: theme.colors.success }]}>
                        Copié
                      </Text>
                    </>
                  ) : (
                    <>
                      <Hash size={14} color={theme.colors.primary} />
                      <Text style={[styles.addressButtonText, { color: theme.colors.primary }]}>
                        ID: {activeWallet.internalId}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Subscription Status */}
        {isAuthenticated && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              Abonnement
            </Text>
            <SubscriptionStatus onManageSubscription={handleManageSubscription} />
          </View>
        )}

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            {t('appearance')}
          </Text>
          
          <SettingsItem
            icon={isDark ? Moon : Sun}
            title={t('theme')}
            subtitle={isDark ? t('dark') : t('light')}
            onPress={handleThemeToggle}
            showArrow={false}
            rightElement={
              <Switch
                value={isDark}
                onValueChange={handleThemeToggle}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary + '70' }}
                thumbColor={isDark ? theme.colors.primary : theme.colors.background}
                ios_backgroundColor={theme.colors.border}
              />
            }
          />
          
          <SettingsItem
            icon={Globe}
            title={t('language')}
            subtitle={language === 'fr' ? 'Français' : 'English'}
            onPress={handleLanguageToggle}
          />

          <SettingsItem
            icon={Brush}
            title="Personnalisation"
            subtitle="Couleurs, thèmes et apparence"
            onPress={() => Alert.alert('Personnalisation', 'Cette fonctionnalité sera disponible dans une prochaine mise à jour.')}
          />
        </View>

        {/* Legal & Privacy */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            Légal & Confidentialité
          </Text>
          
          <SettingsItem
            icon={Scale}
            title="Conditions d'utilisation"
            subtitle="Consulter nos conditions d'utilisation"
            onPress={() => router.push('/terms')}
            iconColor={theme.colors.primary}
          />
          
          <SettingsItem
            icon={Shield}
            title="Politique de confidentialité"
            subtitle="Comment nous protégeons vos données"
            onPress={() => router.push('/privacy')}
            iconColor={theme.colors.success}
          />
          
          <SettingsItem
            icon={Cookie}
            title="Gestion des cookies"
            subtitle="Gérer vos préférences de cookies"
            onPress={() => router.push('/cookies')}
            iconColor={theme.colors.warning}
          />
        </View>

        {/* Security */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            {t('security')}
          </Text>
          
          <SettingsItem
            icon={Fingerprint}
            title={t('biometricAuth')}
            subtitle={t('biometricAuthDesc')}
            onPress={handleBiometricAuth}
            iconColor={theme.colors.success}
          />
          
          <SettingsItem
            icon={Key}
            title={t('seedPhrase')}
            subtitle={t('seedPhraseDesc')}
            onPress={handleViewSeedPhrase}
            iconColor={theme.colors.warning}
          />

          <SettingsItem
            icon={Lock}
            title="Code PIN"
            subtitle="Configurer un code PIN pour l'application"
            onPress={() => Alert.alert('Code PIN', 'Cette fonctionnalité sera disponible dans une prochaine mise à jour.')}
            iconColor={theme.colors.success}
          />
        </View>

        {/* Payments */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            Paiements
          </Text>
          
          <SettingsItem
            icon={CreditCard}
            title="Acheter des tokens"
            subtitle="Achetez des FRE avec votre carte bancaire"
            onPress={handleBuyTokens}
            iconColor={theme.colors.success}
          />

          <SettingsItem
            icon={Wallet}
            title="Méthodes de paiement"
            subtitle="Gérer vos cartes et comptes bancaires"
            onPress={() => Alert.alert('Méthodes de paiement', 'Cette fonctionnalité sera disponible dans une prochaine mise à jour.')}
            iconColor={theme.colors.primary}
          />
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            Notifications
          </Text>
          
          <SettingsItem
            icon={Bell}
            title="Paramètres de notification"
            subtitle="Gérer les alertes et notifications"
            onPress={handleNotificationSettings}
            iconColor={theme.colors.warning}
          />
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            Support
          </Text>
          
          <SettingsItem
            icon={HelpCircle}
            title="Aide & Support"
            subtitle="FAQ, contact et assistance"
            onPress={handleHelpSupport}
            iconColor={theme.colors.info || theme.colors.primary}
          />

          <SettingsItem
            icon={Share2}
            title="Partager l'application"
            subtitle="Inviter des amis à utiliser ToWalletToWallet"
            onPress={handleShareApp}
            iconColor={theme.colors.success}
          />

          <SettingsItem
            icon={ExternalLink}
            title="Site web"
            subtitle="Visiter notre site web"
            onPress={() => {
              const url = 'https://www.towallet.site';
              if (Platform.OS === 'web') {
                window.open(url, '_blank');
              } else {
                Linking.openURL(url);
              }
            }}
            iconColor={theme.colors.primary}
          />
        </View>

        {/* Wallet Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            Actions
          </Text>
          
          <SettingsItem
            icon={UserPlus}
            title="Informations du portefeuille"
            subtitle="Voir les détails de votre portefeuille"
            onPress={() => Alert.alert('Informations', 'Votre portefeuille est unique et lié à votre compte.')}
            iconColor={theme.colors.primary}
          />
          
          <SettingsItem
            icon={LogOut}
            title="Se déconnecter du compte"
            subtitle="Déconnexion complète de votre compte ToWalletToWallet"
            onPress={handleLogout}
            iconColor={theme.colors.warning}
          />
          
          <SettingsItem
            icon={TriangleAlert}
            title="Supprimer le portefeuille"
            subtitle="Supprimer définitivement le portefeuille et déconnecter le compte"
            onPress={handleDeleteWallet}
            iconColor={theme.colors.error}
          />
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Image
            source={{ uri: 'https://0d20715ab7.clvaw-cdnwnd.com/33ae15b445e1f4c8edc400f1cd92e4c5/200000095-a8640a8641/ChatGPT%20Image%2012%20juin%202025%2C%2020_01_09.webp?ph=0d20715ab7' }}
            style={styles.appLogo}
            resizeMode="contain"
          />
          <Text style={[styles.version, { color: theme.colors.textSecondary }]}>
            ToWalletToWallet v{appVersion}
          </Text>
          <Text style={[styles.buildInfo, { color: theme.colors.textSecondary }]}>
            Application BETA
          </Text>
        </View>
      </ScrollView>

      {/* Seed Phrase Modal */}
      <SeedPhraseModal
        visible={showSeedPhrase}
        seedPhrase={activeWallet?.mnemonic || []}
        walletName={activeWallet?.name || ''}
        onClose={() => setShowSeedPhrase(false)}
      />

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.logoutModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.logoutModalHeader}>
              <View style={[styles.logoutIcon, { backgroundColor: theme.colors.warning + '20' }]}>
                <LogOut size={32} color={theme.colors.warning} />
              </View>
              <Text style={[styles.logoutModalTitle, { color: theme.colors.text }]}>
                Se déconnecter
              </Text>
            </View>
            
            <Text style={[styles.logoutModalText, { color: theme.colors.textSecondary }]}>
              Êtes-vous sûr de vouloir vous déconnecter de votre compte ToWalletToWallet ?
            </Text>
            
            <View style={[styles.logoutModalInfo, { backgroundColor: theme.colors.primary + '10' }]}>
              <Info size={16} color={theme.colors.primary} />
              <Text style={[styles.logoutModalInfoText, { color: theme.colors.primary }]}>
                Vos données seront conservées et vous pourrez vous reconnecter à tout moment.
              </Text>
            </View>
            
            <View style={styles.logoutModalActions}>
              <SecondaryButton
                title="Annuler"
                onPress={() => setShowLogoutModal(false)}
                disabled={isLoggingOut}
              />
              <PrimaryButton
                title="Se déconnecter"
                onPress={handleAccountLogout}
                loading={isLoggingOut}
                icon={LogOut}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profileCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  profileSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  addressActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  addressButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  addressButtonText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  settingsItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appInfo: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  appLogo: {
    width: 80,
    height: 80,
    marginBottom: 8,
  },
  version: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  buildInfo: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logoutModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  logoutModalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoutModalTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  logoutModalText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  logoutModalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  logoutModalInfoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  logoutModalActions: {
    flexDirection: 'row',
    gap: 12,
  },
});