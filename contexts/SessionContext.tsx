import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { authService } from '@/services/authService';

interface SessionContextType {
  isSessionLocked: boolean;
  lockSession: () => void;
  unlockSession: () => void;
  resetInactivityTimer: () => void;
  timeUntilLock: number;
  isInBackground: boolean;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

const INACTIVITY_TIMEOUT = 6 * 60 * 60 * 1000; // 6 heures en millisecondes
const BACKGROUND_LOCK_DELAY = 5 * 60 * 1000; // 5 minutes en arrière-plan

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [isSessionLocked, setIsSessionLocked] = useState(false);
  const [timeUntilLock, setTimeUntilLock] = useState(INACTIVITY_TIMEOUT);
  const [isInBackground, setIsInBackground] = useState(false);
  
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const backgroundTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  useEffect(() => {
    // Écouter les changements d'état de l'application
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      console.log('📱 État de l\'app changé:', nextAppState);
      
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setIsInBackground(true);
        handleAppGoesToBackground();
      } else if (nextAppState === 'active') {
        setIsInBackground(false);
        handleAppComesFromBackground();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    // Démarrer le minuteur d'inactivité
    startInactivityTimer();
    startCountdownTimer();

    return () => {
      subscription?.remove();
      clearAllTimers();
    };
  }, []);

  useEffect(() => {
    // Vérifier si l'utilisateur a un PIN configuré au démarrage
    checkPinRequirement();
  }, []);

  const checkPinRequirement = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      if (currentUser && !currentUser.has_pin) {
        // Si l'utilisateur n'a pas de PIN, ne pas verrouiller la session
        console.log('ℹ️ Utilisateur sans PIN, session non verrouillable');
        return;
      }
      
      // Si l'utilisateur a un PIN, vérifier s'il faut verrouiller
      if (currentUser && currentUser.has_pin) {
        // Vérifier le timestamp de dernière activité stocké
        const lastActivity = localStorage.getItem('lastActivity');
        if (lastActivity) {
          const timeSinceLastActivity = Date.now() - parseInt(lastActivity);
          if (timeSinceLastActivity > INACTIVITY_TIMEOUT) {
            console.log('🔒 Session expirée, verrouillage automatique');
            lockSession();
          }
        }
      }
    } catch (error) {
      console.error('Erreur vérification PIN:', error);
    }
  };

  const startInactivityTimer = () => {
    clearInactivityTimer();
    
    inactivityTimerRef.current = setTimeout(() => {
      console.log('⏰ Timeout d\'inactivité atteint, verrouillage de la session');
      lockSession();
    }, INACTIVITY_TIMEOUT);
  };

  const startCountdownTimer = () => {
    clearCountdownTimer();
    
    countdownTimerRef.current = setInterval(() => {
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivityRef.current;
      const remaining = Math.max(0, INACTIVITY_TIMEOUT - timeSinceLastActivity);
      
      setTimeUntilLock(remaining);
      
      if (remaining <= 0) {
        clearCountdownTimer();
      }
    }, 1000); // Mise à jour chaque seconde
  };

  const clearInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  };

  const clearBackgroundTimer = () => {
    if (backgroundTimerRef.current) {
      clearTimeout(backgroundTimerRef.current);
      backgroundTimerRef.current = null;
    }
  };

  const clearCountdownTimer = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  const clearAllTimers = () => {
    clearInactivityTimer();
    clearBackgroundTimer();
    clearCountdownTimer();
  };

  const handleAppGoesToBackground = () => {
    console.log('📱 App en arrière-plan');
    
    // Sauvegarder le timestamp de dernière activité
    localStorage.setItem('lastActivity', Date.now().toString());
    
    // Démarrer un minuteur pour verrouiller après 5 minutes en arrière-plan
    clearBackgroundTimer();
    backgroundTimerRef.current = setTimeout(() => {
      console.log('🔒 App en arrière-plan trop longtemps, verrouillage');
      lockSession();
    }, BACKGROUND_LOCK_DELAY);
  };

  const handleAppComesFromBackground = () => {
    console.log('📱 App revenue au premier plan');
    
    clearBackgroundTimer();
    
    // Vérifier si la session doit être verrouillée
    const lastActivity = localStorage.getItem('lastActivity');
    if (lastActivity) {
      const timeSinceLastActivity = Date.now() - parseInt(lastActivity);
      
      if (timeSinceLastActivity > INACTIVITY_TIMEOUT) {
        console.log('🔒 Session expirée pendant l\'arrière-plan');
        lockSession();
        return;
      }
    }
    
    // Réinitialiser le minuteur d'inactivité
    resetInactivityTimer();
  };

  const lockSession = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      
      // Ne verrouiller que si l'utilisateur a un PIN configuré
      if (!currentUser || !currentUser.has_pin) {
        console.log('ℹ️ Pas de verrouillage - utilisateur sans PIN');
        return;
      }

      console.log('🔒 Verrouillage de la session');
      setIsSessionLocked(true);
      clearAllTimers();
      
      // Sauvegarder l'état de verrouillage
      localStorage.setItem('sessionLocked', 'true');
      localStorage.setItem('lockTimestamp', Date.now().toString());
      
    } catch (error) {
      console.error('Erreur verrouillage session:', error);
    }
  };

  const unlockSession = () => {
    console.log('🔓 Déverrouillage de la session');
    setIsSessionLocked(false);
    
    // Nettoyer l'état de verrouillage
    localStorage.removeItem('sessionLocked');
    localStorage.removeItem('lockTimestamp');
    
    // Redémarrer les minuteurs
    resetInactivityTimer();
    startCountdownTimer();
  };

  const resetInactivityTimer = () => {
    lastActivityRef.current = Date.now();
    setTimeUntilLock(INACTIVITY_TIMEOUT);
    
    // Sauvegarder la dernière activité
    localStorage.setItem('lastActivity', Date.now().toString());
    
    // Redémarrer le minuteur
    startInactivityTimer();
  };

  // Fonction publique pour réinitialiser le minuteur (appelée lors d'interactions)
  const handleUserActivity = () => {
    if (!isSessionLocked && !isInBackground) {
      resetInactivityTimer();
    }
  };

  return (
    <SessionContext.Provider
      value={{
        isSessionLocked,
        lockSession,
        unlockSession,
        resetInactivityTimer: handleUserActivity,
        timeUntilLock,
        isInBackground,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}