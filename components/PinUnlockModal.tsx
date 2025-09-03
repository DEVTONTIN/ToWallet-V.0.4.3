import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { authService } from '@/services/authService';
import { Shield, Lock, X, RotateCcw, LogOut } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

interface PinUnlockModalProps {
  visible: boolean;
  onUnlock: () => void;
  onLogout?: () => void;
}

export function PinUnlockModal({ visible, onUnlock, onLogout }: PinUnlockModalProps) {
  const { theme } = useTheme();
  
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockTimeRemaining, setBlockTimeRemaining] = useState(0);

  const MAX_ATTEMPTS = 5;
  const BLOCK_DURATION = 30; // 30 secondes

  useEffect(() => {
    if (visible) {
      // Reset state when modal opens
      setPin('');
      setError('');
      setAttempts(0);
      setIsBlocked(false);
      setBlockTimeRemaining(0);
    }
  }, [visible]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isBlocked && blockTimeRemaining > 0) {
      interval = setInterval(() => {
        setBlockTimeRemaining(prev => {
          if (prev <= 1) {
            setIsBlocked(false);
            setAttempts(0);
            setError('');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isBlocked, blockTimeRemaining]);

  const handleNumberPress = (number: string) => {
    if (isBlocked) return;

    // Vibration tactile
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (pin.length < 4) {
      const newPin = pin + number;
      setPin(newPin);
      setError('');
      
      // Auto-vérifier quand 4 chiffres sont saisis
      if (newPin.length === 4) {
        setTimeout(() => {
          handleVerifyPin(newPin);
        }, 200);
      }
    }
  };

  const handleBackspace = () => {
    if (isBlocked) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setPin(prev => prev.slice(0, -1));
    setError('');
  };

  const handleVerifyPin = async (pinToVerify: string) => {
    try {
      const result = await authService.verifyPin(pinToVerify);
      
      if (result.success) {
        // Vibration de succès
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        // Déverrouiller la session
        onUnlock();
        
        // Reset state
        setPin('');
        setError('');
        setAttempts(0);
      } else {
        // Vibration d'erreur
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        
        if (newAttempts >= MAX_ATTEMPTS) {
          // Bloquer temporairement
          setIsBlocked(true);
          setBlockTimeRemaining(BLOCK_DURATION);
          setError(`Trop de tentatives. Réessayez dans ${BLOCK_DURATION} secondes.`);
        } else {
          setError(`Code PIN incorrect (${newAttempts}/${MAX_ATTEMPTS})`);
        }
        
        // Reset PIN après erreur
        setTimeout(() => {
          setPin('');
        }, 1000);
      }
    } catch (error) {
      console.error('Erreur vérification PIN:', error);
      setError('Erreur lors de la vérification');
      setPin('');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Se déconnecter',
      'Êtes-vous sûr de vouloir vous déconnecter ? Vous devrez vous reconnecter avec vos identifiants.',
      [
        {
          text: 'Annuler',
          style: 'cancel'
        },
        {
          text: 'Se déconnecter',
          style: 'destructive',
          onPress: () => {
            onLogout?.();
          }
        }
      ]
    );
  };

  const renderPinDots = () => {
    return (
      <View style={styles.pinDotsContainer}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={[
              styles.pinDot,
              {
                backgroundColor: index < pin.length 
                  ? theme.colors.primary 
                  : 'transparent',
                borderColor: index < pin.length 
                  ? theme.colors.primary 
                  : theme.colors.border,
                transform: [{ scale: index < pin.length ? 1.1 : 1 }],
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
                    disabled={isBlocked}
                  >
                    <X size={28} color={isBlocked ? theme.colors.border : theme.colors.textSecondary} />
                  </TouchableOpacity>
                );
              }
              
              return (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.numberButton, 
                    { 
                      backgroundColor: isBlocked ? theme.colors.border : theme.colors.surface,
                      opacity: isBlocked ? 0.5 : 1
                    }
                  ]}
                  onPress={() => handleNumberPress(item)}
                  activeOpacity={0.7}
                  disabled={isBlocked}
                >
                  <Text style={[
                    styles.numberText, 
                    { color: isBlocked ? theme.colors.textSecondary : theme.colors.text }
                  ]}>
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

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="overFullScreen"
      onRequestClose={() => {}} // Empêcher la fermeture
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: theme.colors.warning + '20' }]}>
            <Lock size={40} color={theme.colors.warning} />
          </View>
          
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Session verrouillée
          </Text>
          
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Saisissez votre code PIN pour déverrouiller votre session
          </Text>
        </View>

        {/* PIN Display */}
        <View style={styles.pinSection}>
          {renderPinDots()}
          
          {error ? (
            <View style={[styles.errorContainer, { backgroundColor: theme.colors.error + '10' }]}>
              <Text style={[styles.errorText, { color: theme.colors.error }]}>
                {error}
              </Text>
            </View>
          ) : isBlocked ? (
            <View style={[styles.blockContainer, { backgroundColor: theme.colors.warning + '10' }]}>
              <Text style={[styles.blockText, { color: theme.colors.warning }]}>
                Trop de tentatives. Réessayez dans {blockTimeRemaining}s
              </Text>
            </View>
          ) : (
            <View style={styles.hintContainer}>
              <Text style={[styles.hintText, { color: theme.colors.textSecondary }]}>
                Saisissez votre code PIN à 4 chiffres
              </Text>
            </View>
          )}
        </View>

        {/* Number Pad */}
        <View style={styles.numberPadSection}>
          {renderNumberPad()}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.logoutButton, { backgroundColor: theme.colors.error + '20' }]}
            onPress={handleLogout}
          >
            <LogOut size={20} color={theme.colors.error} />
            <Text style={[styles.logoutButtonText, { color: theme.colors.error }]}>
              Se déconnecter
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security Notice */}
        <View style={[styles.securityNotice, { backgroundColor: theme.colors.surface }]}>
          <Shield size={16} color={theme.colors.success} />
          <Text style={[styles.securityNoticeText, { color: theme.colors.textSecondary }]}>
            Votre session est sécurisée. Vos données restent protégées.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: 20,
  },
  pinSection: {
    alignItems: 'center',
    marginBottom: 60,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 32,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  errorContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  errorText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
  },
  blockContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  blockText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
  hintContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  hintText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  numberPadSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberPad: {
    gap: 12,
  },
  numberRow: {
    flexDirection: 'row',
    gap: 12,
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
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  backspaceButton: {
    backgroundColor: 'transparent',
  },
  numberText: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  actions: {
    paddingBottom: 40,
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  logoutButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  securityNoticeText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
});