import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Switch,
  Animated,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { Cookie, Settings, X, Shield, Info } from 'lucide-react-native';

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  timestamp: number;
}

interface CookieBannerProps {
  onAccept?: (preferences: CookiePreferences) => void;
}

export function CookieBanner({ onAccept }: CookieBannerProps) {
  const { theme } = useTheme();
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [slideAnim] = useState(new Animated.Value(0));
  
  // Cookie preferences state
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true, // Always true, cannot be disabled
    analytics: false,
    marketing: false,
    functional: true,
    timestamp: Date.now(),
  });

  useEffect(() => {
    checkCookieConsent();
  }, []);

  const checkCookieConsent = () => {
    try {
      const stored = localStorage.getItem('cookieConsent');
      if (!stored) {
        // Show banner if no consent given
        setIsVisible(true);
        animateIn();
      } else {
        const consent = JSON.parse(stored);
        // Check if consent is older than 1 year
        const oneYear = 365 * 24 * 60 * 60 * 1000;
        if (Date.now() - consent.timestamp > oneYear) {
          setIsVisible(true);
          animateIn();
        }
      }
    } catch (error) {
      console.error('Error checking cookie consent:', error);
      setIsVisible(true);
      animateIn();
    }
  };

  const animateIn = () => {
    Animated.spring(slideAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  const animateOut = () => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsVisible(false);
    });
  };

  const savePreferences = (prefs: CookiePreferences) => {
    try {
      localStorage.setItem('cookieConsent', JSON.stringify(prefs));
      localStorage.setItem('cookiePreferences', JSON.stringify(prefs));
      onAccept?.(prefs);
    } catch (error) {
      console.error('Error saving cookie preferences:', error);
    }
  };

  const handleAcceptAll = () => {
    const allAccepted: CookiePreferences = {
      essential: true,
      analytics: true,
      marketing: true,
      functional: true,
      timestamp: Date.now(),
    };
    
    savePreferences(allAccepted);
    animateOut();
  };

  const handleRejectAll = () => {
    const onlyEssential: CookiePreferences = {
      essential: true, // Cannot be disabled
      analytics: false,
      marketing: false,
      functional: false,
      timestamp: Date.now(),
    };
    
    savePreferences(onlyEssential);
    animateOut();
  };

  const handleCustomize = () => {
    setShowSettings(true);
  };

  const handleSaveCustom = () => {
    const customPrefs = {
      ...preferences,
      timestamp: Date.now(),
    };
    
    savePreferences(customPrefs);
    setShowSettings(false);
    animateOut();
  };

  const handleViewPrivacyPolicy = () => {
    router.push('/privacy');
  };

  const handleViewCookiePolicy = () => {
    router.push('/cookies');
  };

  if (!isVisible) return null;

  return (
    <>
      {/* Cookie Banner */}
      <Animated.View
        style={[
          styles.bannerContainer,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            transform: [
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [200, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.bannerContent}>
          <View style={styles.bannerHeader}>
            <View style={[styles.cookieIcon, { backgroundColor: theme.colors.warning + '20' }]}>
              <Cookie size={20} color={theme.colors.warning} />
            </View>
            <Text style={[styles.bannerTitle, { color: theme.colors.text }]}>
              Nous utilisons des cookies
            </Text>
          </View>

          <Text style={[styles.bannerText, { color: theme.colors.textSecondary }]}>
            Nous utilisons des cookies et des technologies similaires pour améliorer votre expérience, 
            analyser le trafic et personnaliser le contenu. En continuant, vous acceptez notre utilisation des cookies.
          </Text>

          <View style={styles.bannerLinks}>
            <TouchableOpacity onPress={handleViewPrivacyPolicy}>
              <Text style={[styles.linkText, { color: theme.colors.primary }]}>
                Politique de confidentialité
              </Text>
            </TouchableOpacity>
            <Text style={[styles.separator, { color: theme.colors.textSecondary }]}>•</Text>
            <TouchableOpacity onPress={handleViewCookiePolicy}>
              <Text style={[styles.linkText, { color: theme.colors.primary }]}>
                Gestion des cookies
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bannerActions}>
            <TouchableOpacity
              style={[styles.rejectButton, { backgroundColor: theme.colors.error + '20' }]}
              onPress={handleRejectAll}
            >
              <Text style={[styles.rejectButtonText, { color: theme.colors.error }]}>
                Refuser
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.customizeButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              onPress={handleCustomize}
            >
              <Settings size={16} color={theme.colors.primary} />
              <Text style={[styles.customizeButtonText, { color: theme.colors.primary }]}>
                Personnaliser
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.acceptButton, { backgroundColor: theme.colors.success }]}
              onPress={handleAcceptAll}
            >
              <Text style={styles.acceptButtonText}>
                Tout accepter
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* Cookie Settings Modal */}
      <Modal
        visible={showSettings}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSettings(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.settingsModal, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Paramètres des cookies
              </Text>
              <TouchableOpacity onPress={() => setShowSettings(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
                Gérez vos préférences de cookies. Vous pouvez modifier ces paramètres à tout moment.
              </Text>

              {/* Essential Cookies */}
              <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.cookieHeader}>
                  <View style={styles.cookieInfo}>
                    <View style={styles.cookieTitleRow}>
                      <Shield size={18} color={theme.colors.success} />
                      <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                        Cookies essentiels
                      </Text>
                    </View>
                    <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                      Nécessaires au fonctionnement de base de l'application. Ne peuvent pas être désactivés.
                    </Text>
                  </View>
                  <Switch
                    value={true}
                    disabled={true}
                    trackColor={{ false: theme.colors.border, true: theme.colors.success }}
                    thumbColor={theme.colors.success}
                  />
                </View>
              </View>

              {/* Functional Cookies */}
              <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.cookieHeader}>
                  <View style={styles.cookieInfo}>
                    <View style={styles.cookieTitleRow}>
                      <Settings size={18} color={theme.colors.primary} />
                      <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                        Cookies fonctionnels
                      </Text>
                    </View>
                    <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                      Améliorent l'expérience utilisateur avec des fonctionnalités personnalisées.
                    </Text>
                  </View>
                  <Switch
                    value={preferences.functional}
                    onValueChange={(value) => setPreferences(prev => ({ ...prev, functional: value }))}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                    thumbColor={preferences.functional ? theme.colors.primary : theme.colors.background}
                  />
                </View>
              </View>

              {/* Analytics Cookies */}
              <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.cookieHeader}>
                  <View style={styles.cookieInfo}>
                    <View style={styles.cookieTitleRow}>
                      <Info size={18} color={theme.colors.accent || theme.colors.primary} />
                      <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                        Cookies analytiques
                      </Text>
                    </View>
                    <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                      Nous aident à comprendre comment vous utilisez l'application pour l'améliorer.
                    </Text>
                  </View>
                  <Switch
                    value={preferences.analytics}
                    onValueChange={(value) => setPreferences(prev => ({ ...prev, analytics: value }))}
                    trackColor={{ false: theme.colors.border, true: theme.colors.accent || theme.colors.primary }}
                    thumbColor={preferences.analytics ? (theme.colors.accent || theme.colors.primary) : theme.colors.background}
                  />
                </View>
              </View>

              {/* Marketing Cookies */}
              <View style={[styles.cookieSection, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.cookieHeader}>
                  <View style={styles.cookieInfo}>
                    <View style={styles.cookieTitleRow}>
                      <Cookie size={18} color={theme.colors.warning} />
                      <Text style={[styles.cookieTitle, { color: theme.colors.text }]}>
                        Cookies marketing
                      </Text>
                    </View>
                    <Text style={[styles.cookieDescription, { color: theme.colors.textSecondary }]}>
                      Utilisés pour vous proposer du contenu et des publicités pertinents.
                    </Text>
                  </View>
                  <Switch
                    value={preferences.marketing}
                    onValueChange={(value) => setPreferences(prev => ({ ...prev, marketing: value }))}
                    trackColor={{ false: theme.colors.border, true: theme.colors.warning }}
                    thumbColor={preferences.marketing ? theme.colors.warning : theme.colors.background}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                onPress={() => setShowSettings(false)}
              >
                <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
                  Annuler
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleSaveCustom}
              >
                <Text style={styles.saveButtonText}>
                  Sauvegarder
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  bannerContent: {
    padding: 20,
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  cookieIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  bannerText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    marginBottom: 16,
  },
  bannerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  linkText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    textDecorationLine: 'underline',
  },
  separator: {
    fontSize: 14,
  },
  bannerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rejectButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  customizeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  customizeButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  settingsModal: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  modalContent: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    marginBottom: 20,
  },
  cookieSection: {
    padding: 16,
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
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  saveButton: {},
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});