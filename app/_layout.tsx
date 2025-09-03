import { Buffer } from 'buffer';

// Polyfill Buffer for web environment
if (typeof global !== 'undefined') {
  global.Buffer = Buffer;
}

import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useIsMounted } from '@/hooks/useIsMounted';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { SplashScreen } from 'expo-router';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { PriceProvider } from '@/contexts/PriceContext';
import { LegalProvider } from '@/contexts/LegalContext';
import { authService } from '@/services/authService';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { supabase } from '@/services/supabaseClient';

SplashScreen.preventAutoHideAsync();

function RootLayoutContent() {
  const isMounted = useIsMounted();
  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Vérifier d'abord la session Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('❌ Erreur vérification session:', error);
          if (isMounted()) {
            setIsAuthenticated(false);
          }
          return;
        }

        if (session?.user) {
          console.log('✅ Session Supabase active pour:', session.user.email);
          
          // Initialiser authService avec la session
          const hasInitialized = await authService.initializeFromSession();
          
          if (hasInitialized && isMounted()) {
            setIsAuthenticated(true);
            console.log('✅ Utilisateur authentifié, reste sur la page actuelle');
            return;
          }
        }
        
        // Pas de session ou échec d'initialisation
        console.log('ℹ️ Aucune session active');
        if (isMounted()) {
          setIsAuthenticated(false);
        }
        
      } catch (error) {
        console.error('❌ Erreur initialisation auth:', error);
        if (isMounted()) {
          setIsAuthenticated(false);
        }
      }
    };
    
    initializeAuth();
  }, [isMounted]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  // Show nothing while checking authentication
  if (isAuthenticated === null) {
    return null;
  }

  return (
    <>
      <Stack 
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="landing" options={{ gestureEnabled: false }} />
        <Stack.Screen name="auth" />
        <Stack.Screen name="wallet-setup" />
        <Stack.Screen name="send" />
        <Stack.Screen name="send-internal" />
        <Stack.Screen name="receive" />
        <Stack.Screen name="receive/manual" />
        <Stack.Screen name="receive/tonconnect" />
        <Stack.Screen name="earn" />
        <Stack.Screen name="buy" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="payment-success" />
        <Stack.Screen name="payment-cancel" />
        <Stack.Screen name="pin-setup" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="cookies" />
        <Stack.Screen name="scanner/index" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    <TonConnectUIProvider manifestUrl="https://www.towallet.site/tonconnect-manifest.json">
      <LegalProvider>
        <LanguageProvider>
          <ThemeProvider>
            <PriceProvider>
              <WalletProvider>
                <RootLayoutContent />
              </WalletProvider>
            </PriceProvider>
          </ThemeProvider>
        </LanguageProvider>
      </LegalProvider>
    </TonConnectUIProvider>
  );
}