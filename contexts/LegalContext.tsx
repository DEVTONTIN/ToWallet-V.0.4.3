import React, { createContext, useContext, useState, useEffect } from 'react';

interface LegalAcceptance {
  terms: boolean;
  privacy: boolean;
  cookies: boolean;
  timestamp: number;
}

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  timestamp: number;
}

interface LegalContextType {
  hasAcceptedLegal: boolean;
  legalAcceptance: LegalAcceptance | null;
  cookiePreferences: CookiePreferences | null;
  showLegalModal: boolean;
  showCookieBanner: boolean;
  acceptLegal: () => void;
  declineLegal: () => void;
  updateCookiePreferences: (preferences: CookiePreferences) => void;
  checkLegalStatus: () => void;
}

const LegalContext = createContext<LegalContextType | undefined>(undefined);

const defaultCookiePreferences: CookiePreferences = {
  essential: true,
  analytics: false,
  marketing: false,
  functional: true,
  timestamp: Date.now(),
};

export function LegalProvider({ children }: { children: React.ReactNode }) {
  const [hasAcceptedLegal, setHasAcceptedLegal] = useState(false);
  const [legalAcceptance, setLegalAcceptance] = useState<LegalAcceptance | null>(null);
  const [cookiePreferences, setCookiePreferences] = useState<CookiePreferences | null>(null);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showCookieBanner, setShowCookieBanner] = useState(false);

  useEffect(() => {
    checkLegalStatus();
  }, []);

  const checkLegalStatus = () => {
    try {
      // Check legal acceptance
      const legalData = localStorage.getItem('legalAcceptance');
      if (legalData) {
        const acceptance: LegalAcceptance = JSON.parse(legalData);
        
        // Check if acceptance is older than 1 year
        const oneYear = 365 * 24 * 60 * 60 * 1000;
        if (Date.now() - acceptance.timestamp < oneYear) {
          setLegalAcceptance(acceptance);
          setHasAcceptedLegal(true);
        } else {
          // Legal acceptance expired, show modal again
          setShowLegalModal(true);
        }
      } else {
        // No legal acceptance found, show modal
        setShowLegalModal(true);
      }

      // Check cookie preferences
      const cookieData = localStorage.getItem('cookiePreferences');
      if (cookieData) {
        const preferences: CookiePreferences = JSON.parse(cookieData);
        setCookiePreferences(preferences);
        
        // Check if cookie consent is older than 1 year
        const oneYear = 365 * 24 * 60 * 60 * 1000;
        if (Date.now() - preferences.timestamp > oneYear) {
          setShowCookieBanner(true);
        }
      } else {
        // No cookie preferences found, will be handled by cookie banner
        setCookiePreferences(defaultCookiePreferences);
        setShowCookieBanner(true);
      }
    } catch (error) {
      console.error('Error checking legal status:', error);
      setShowLegalModal(true);
      setShowCookieBanner(true);
    }
  };

  const acceptLegal = () => {
    const acceptance: LegalAcceptance = {
      terms: true,
      privacy: true,
      cookies: true,
      timestamp: Date.now(),
    };

    try {
      localStorage.setItem('legalAcceptance', JSON.stringify(acceptance));
      setLegalAcceptance(acceptance);
      setHasAcceptedLegal(true);
      setShowLegalModal(false);
      
      // Show cookie banner after legal acceptance if needed
      if (!cookiePreferences) {
        setShowCookieBanner(true);
      }
    } catch (error) {
      console.error('Error saving legal acceptance:', error);
    }
  };

  const declineLegal = () => {
    // User declined legal terms, they cannot use the app
    setShowLegalModal(false);
    setHasAcceptedLegal(false);
    
    // Optionally redirect to a "terms declined" page or close the app
    alert('Vous devez accepter les conditions d\'utilisation pour utiliser ToWallet.');
  };

  const updateCookiePreferences = (preferences: CookiePreferences) => {
    try {
      localStorage.setItem('cookiePreferences', JSON.stringify(preferences));
      localStorage.setItem('cookieConsent', JSON.stringify(preferences));
      setCookiePreferences(preferences);
      setShowCookieBanner(false);
    } catch (error) {
      console.error('Error updating cookie preferences:', error);
    }
  };

  return (
    <LegalContext.Provider
      value={{
        hasAcceptedLegal,
        legalAcceptance,
        cookiePreferences,
        showLegalModal,
        showCookieBanner,
        acceptLegal,
        declineLegal,
        updateCookiePreferences,
        checkLegalStatus,
      }}
    >
      {children}
    </LegalContext.Provider>
  );
}

export function useLegal() {
  const context = useContext(LegalContext);
  if (context === undefined) {
    throw new Error('useLegal must be used within a LegalProvider');
  }
  return context;
}