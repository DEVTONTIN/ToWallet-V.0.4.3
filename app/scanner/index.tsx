import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { ArrowLeft, Flashlight, FlashlightOff } from 'lucide-react-native';
import { tonService } from '@/services/tonService';

// Mock camera component for web
const MockCamera = ({ onScan }: { onScan: (data: string) => void }) => {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const simulateQRScan = () => {
    // Simulate scanning a TON address
    const mockAddress = 'EQDxyz123abc456def789ghi012jkl345mno678pqr901stu234vwx567yza890';
    onScan(mockAddress);
  };

  return (
    <View style={[styles.mockCamera, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.scanArea}>
        <View style={[styles.corner, styles.topLeft, { borderColor: theme.colors.primary }]} />
        <View style={[styles.corner, styles.topRight, { borderColor: theme.colors.primary }]} />
        <View style={[styles.corner, styles.bottomLeft, { borderColor: theme.colors.primary }]} />
        <View style={[styles.corner, styles.bottomRight, { borderColor: theme.colors.primary }]} />
      </View>
      
      <TouchableOpacity
        style={[styles.simulateButton, { backgroundColor: theme.colors.primary }]}
        onPress={simulateQRScan}
      >
        <Text style={styles.simulateButtonText}>
          {t('simulateQRScan')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default function ScannerScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { mode } = useLocalSearchParams();
  
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [flashOn, setFlashOn] = useState(false);

  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    requestCameraPermission();
  }, []);

  const requestCameraPermission = async () => {
    if (isWeb) {
      // For web, we'll use the mock camera
      setHasPermission(true);
      return;
    }

    // For mobile, request camera permission
    try {
      // This would use expo-camera's permission system
      setHasPermission(true);
    } catch (error) {
      setHasPermission(false);
    }
  };

  const handleBarCodeScanned = (data: string) => {
    // Validate if it's a TON address
    if (tonService.isValidTonAddress(data)) {
      if (mode === 'send') {
        // Navigate back to send screen with the address
        router.push({
          pathname: '/send',
          params: { address: data }
        });
      } else {
        Alert.alert(
          t('qrCodeScanned'),
          `Address: ${data.slice(0, 16)}...`,
          [
            {
              text: t('copy'),
              onPress: async () => {
                try {
                  // Copy to clipboard logic would go here
                  Alert.alert(t('success'), t('addressCopied'));
                } catch (error) {
                  Alert.alert(t('error'), 'Failed to copy address');
                }
              },
            },
            {
              text: t('send'),
              onPress: () => {
                router.push({
                  pathname: '/send',
                  params: { address: data }
                });
              },
            },
            {
              text: t('cancel'),
              style: 'cancel',
            },
          ]
        );
      }
    } else {
      Alert.alert(t('error'), t('invalidQRCode'));
    }
  };

  const toggleFlash = () => {
    setFlashOn(!flashOn);
  };

  if (hasPermission === null) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContent}>
          <Text style={[styles.message, { color: theme.colors.text }]}>
            {t('requestingCameraPermission')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerContent}>
          <Text style={[styles.message, { color: theme.colors.text }]}>
            {t('cameraPermissionDenied')}
          </Text>
          <TouchableOpacity
            style={[styles.permissionButton, { backgroundColor: theme.colors.primary }]}
            onPress={requestCameraPermission}
          >
            <Text style={styles.permissionButtonText}>
              {t('grantPermission')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color="white" />
        </TouchableOpacity>
        
        <Text style={styles.title}>
          {t('scanQRCode')}
        </Text>
        
        {!isWeb && (
          <TouchableOpacity
            style={styles.flashButton}
            onPress={toggleFlash}
          >
            {flashOn ? (
              <FlashlightOff size={24} color="white" />
            ) : (
              <Flashlight size={24} color="white" />
            )}
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.cameraContainer}>
        {isWeb ? (
          <MockCamera onScan={handleBarCodeScanned} />
        ) : (
          // Real camera component would go here for mobile
          <MockCamera onScan={handleBarCodeScanned} />
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.instruction}>
          {t('pointCameraAtQR')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: 'white',
  },
  flashButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraContainer: {
    flex: 1,
  },
  mockCamera: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  scanArea: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  simulateButton: {
    position: 'absolute',
    bottom: 50,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  simulateButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  footer: {
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
  },
  instruction: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  message: {
    fontSize: 18,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});