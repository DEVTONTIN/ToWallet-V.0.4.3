import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Vibration,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { authService } from '@/services/authService';
import { pinCrypto } from '@/utils/pinCrypto';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { Shield, Lock, Check, X, RotateCcw } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

type SetupStep = 'create' | 'confirm';

export default function PinSetupScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  
  const [step, setStep] = useState<SetupStep>('create');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleNumberPress = (number: string) => {
    // Vibration tactile
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (step === 'create') {
      if (pin.length < 4) {
        const newPin = pin + number;
        setPin(newPin);
        setError('');
        
        // Auto-avancer à l'étape de confirmation quand 4 chiffres sont saisis
        if (newPin.length === 4) {
          // Vérifier la force du PIN
          const strengthCheck = pinCrypto.validatePinStrength(newPin);
          if (!strengthCheck.isStrong) {
            setError(strengthCheck.message || 'Code PIN faible');
            // Vibration d'erreur
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
            return;
          }
          
          // Passer à l'étape de confirmation après un délai
          setTimeout(() => {
            setStep('confirm');
          }, 500);
        }
      }
    } else {
      if (confirmPin.length < 4) {
        const newConfirmPin = confirmPin + number;
        setConfirmPin(newConfirmPin);
        setError('');
        
        // Auto-vérifier quand 4 chiffres sont saisis
        if (newConfirmPin.length === 4) {
          if (newConfirmPin === pin) {
            // PINs correspondent, configurer
            setTimeout(() => {
              handleSetupPin();
            }, 300);
          } else {
            setError('Les codes PIN ne correspondent pas');
            // Vibration d'erreur
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
            // Reset après 1 seconde
            setTimeout(() => {
              setConfirmPin('');
              setError('');
            }, 1000);
          }
        }
      }
    }
  };

  const handleBackspace = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (step === 'create') {
      setPin(prev => prev.slice(0, -1));
      setError('');
    } else {
      setConfirmPin(prev => prev.slice(0, -1));
      setError('');
    }
  };

  const handleReset = () => {
    setPin('');
    setConfirmPin('');
    setStep('create');
    setError('');
  };

  const handleSetupPin = async () => {
    try {
      setIsLoading(true);
      
      const result = await authService.setupPin(pin);
      
      if (result.success) {
        // Vibration de succès
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        // Vibration de succès
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        // Marquer que l'utilisateur a visité le site
        localStorage.setItem('hasVisitedToWallet', 'true');
        
        // Rediriger immédiatement vers l'application
        router.replace('/(tabs)');
      } else {
        setError(result.error || 'Erreur lors de la configuration');
        setStep('create');
        setPin('');
        setConfirmPin('');
      }
    } catch (error) {
      console.error('Erreur configuration PIN:', error);
      setError('Erreur lors de la configuration du code PIN');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    // Marquer que l'utilisateur a visité le site
    localStorage.setItem('hasVisitedToWallet', 'true');
    
    // Rediriger immédiatement vers l'application
    router.replace('/(tabs)');
  };

  const renderPinDots = (currentPin: string) => {
    return (
      <View style={styles.pinDotsContainer}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={[
              styles.pinDot,
              {
                backgroundColor: index < currentPin.length 
                  ? theme.colors.primary 
                  : theme.colors.border,
                borderColor: index < currentPin.length 
                  ? theme.colors.primary 
                  : theme.colors.border,
              }
            ]}
          />
        ))}
      </View>
    );
  };

  const renderNumberPad = () => {
    const numbers = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['', '0', 'backspace']
    ];

    return (
      <View style={styles.numberPad}>
        {numbers.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.numberRow}>
            {row.map((item, itemIndex) => {
              if (item === '') {
                return <View key={itemIndex} style={styles.numberButton} />;
              }
              
              if (item === 'backspace') {
                return (
                  <TouchableOpacity
                    key={itemIndex}
                    style={[styles.numberButton, styles.backspaceButton]}
                    onPress={handleBackspace}
                    activeOpacity={0.7}
                  >
                    <X size={24} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                );
              }
              
              return (
                <TouchableOpacity
                  key={itemIndex}
                  style={[styles.numberButton, { backgroundColor: theme.colors.surface }]}
                  onPress={() => handleNumberPress(item)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.numberText, { color: theme.colors.text }]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  const currentPin = step === 'create' ? pin : confirmPin;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {step === 'create' ? 'Créer un code PIN' : 'Confirmer le code PIN'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {step === 'create' 
              ? 'Choisissez un code PIN à 4 chiffres'
              : 'Confirmez votre code PIN'
            }
          </Text>
        </View>

        {/* PIN Display */}
        <View style={styles.pinSection}>
          {renderPinDots(currentPin)}
          
          {error ? (
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
          ) : (
            <Text style={[styles.hintText, { color: theme.colors.textSecondary }]}>
              {step === 'create' 
                ? 'Évitez 1234 ou 0000'
                : 'Saisissez à nouveau'
              }
            </Text>
          )}
        </View>

        {/* Number Pad */}
        <View style={styles.numberPadSection}>
          {renderNumberPad()}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {step === 'confirm' && (
            <TouchableOpacity
              style={[styles.resetButton, { backgroundColor: theme.colors.surface }]}
              onPress={handleReset}
            >
              <RotateCcw size={16} color={theme.colors.primary} />
              <Text style={[styles.resetButtonText, { color: theme.colors.primary }]}>
                Recommencer
              </Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={[styles.skipButton, { backgroundColor: theme.colors.primary + '20' }]}
            onPress={handleSkip}
          >
            <Text style={[styles.skipButtonText, { color: theme.colors.primary }]}>
              Ignorer pour l'instant
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security Info */}
        <View style={[styles.securityInfo, { backgroundColor: theme.colors.primary + '10' }]}>
          <Lock size={12} color={theme.colors.primary} />
          <Text style={[styles.securityText, { color: theme.colors.primary }]}>
            Session verrouillée après 6h d'inactivité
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
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  pinSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  pinDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginTop: 8,
  },
  hintText: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginTop: 8,
  },
  numberPadSection: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  numberPad: {
    gap: 12,
  },
  numberRow: {
    flexDirection: 'row',
    gap: 20,
  },
  numberButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backspaceButton: {
    backgroundColor: 'transparent',
  },
  numberText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  actions: {
    gap: 12,
    paddingVertical: 20,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  resetButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  securityText: {
    flex: 1,
    fontSize: 11,
    fontFamily: 'Inter-Regular',
    lineHeight: 13,
  },
});