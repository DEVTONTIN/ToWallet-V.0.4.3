import React, { createContext, useContext, useState } from 'react';

interface Translation {
  [key: string]: string;
}

interface LanguageContextType {
  language: string;
  t: (key: string, params?: { [key: string]: any }) => string;
  toggleLanguage: () => void;
}

const translations: { [key: string]: Translation } = {
  en: {
    // Navigation
    home: 'Home',
    transactions: 'Transactions',
    settings: 'Settings',
    
    // Home
    welcome: 'Welcome ToWalletToWallet',
    send: 'Send',
    receive: 'Receive',
    copy: 'Copy',
    earn: 'Earn',
    scan: 'Scan',
    balance: 'Balance',
    recentTransactions: 'Recent Transactions',
    assets: 'Assets',
    viewAll: 'View All',
    
    // Earn
    totalEarned: 'Total Earned',
    earnOpportunities: 'Earn Opportunities',
    earnOpportunitiesDesc: 'Discover ways to earn more FRE tokens',
    stakeFRE: 'Stake FRE',
    stakeFREDesc: 'Stake your FRE tokens and earn rewards over time',
    referFriends: 'Refer Friends',
    referFriendsDesc: 'Invite friends and earn FRE for each successful referral',
    dailyRewards: 'Daily Rewards',
    dailyRewardsDesc: 'Claim your daily FRE reward just for being active',
    liquidityMining: 'Liquidity Mining',
    liquidityMiningDesc: 'Provide liquidity to earn mining rewards',
    communityAirdrop: 'Community Airdrop',
    communityAirdropDesc: 'Participate in community events for exclusive airdrops',
    earnTips: 'Earning Tips',
    earnTipsDesc: 'Complete daily tasks, refer friends, and stake tokens to maximize your earnings. The more you participate, the more you earn!',
    
    // Earn Actions
    available: 'Available',
    completed: 'Completed',
    locked: 'Locked',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
    stake: 'Stake',
    claim: 'Claim',
    participate: 'Participate',
    share: 'Share',
    earnOpportunityLocked: 'This earning opportunity is currently locked. Complete other tasks to unlock it.',
    earnOpportunityCompleted: 'You have already completed this earning opportunity.',
    stakingConfirm: 'Stake your FRE tokens to earn {reward} FRE over {duration}?',
    stakingStarted: 'Staking has been initiated! You will start earning rewards.',
    referralCode: 'Referral Code',
    shareReferralCode: 'Share your referral code with friends to earn rewards:',
    referralCodeShared: 'Referral code shared successfully!',
    dailyReward: 'Daily Reward',
    claimDailyReward: 'Claim your daily reward of {reward} FRE?',
    dailyRewardClaimed: 'Daily reward of {reward} FRE claimed successfully!',
    liquidityMiningConfirm: 'Join the liquidity mining pool to earn rewards?',
    liquidityMiningStarted: 'You have joined the liquidity mining pool!',
    airdropRequirements: 'Complete more community tasks to unlock this airdrop.',
    
    // Auth
    authSubtitle: 'Your secure gateway to the TON blockchain',
    createWallet: 'Create Wallet',
    createWalletDesc: 'Generate a new wallet with a secure seed phrase',
    importWallet: 'Import Wallet',
    importWalletDesc: 'Restore your wallet using your seed phrase',
    createEmailWallet: 'Create with Email',
    createEmailWalletDesc: 'Create a new wallet secured by your email address',
    secureEncryption: 'Secure 256-bit encryption',
    
    // Wallet Setup
    yourSeedPhrase: 'Your Seed Phrase',
    seedPhraseDesc: 'Write down these 24 words in order. This is the only way to recover your wallet.',
    seedPhraseWarning: '⚠️ Keep your seed phrase safe! Anyone with these words can access your wallet.',
    confirmSeedPhrase: 'Confirm Seed Phrase',
    confirmSeedPhraseDesc: 'Tap the words in the correct order to confirm your seed phrase.',
    enterSeedPhrase: 'Enter your 24-word seed phrase',
    createEmailWalletTitle: 'Create Email Wallet',
    emailWalletDesc: 'Your wallet will be secured by your email address. You can recover it anytime using email verification.',
    enterEmail: 'Enter your email address',
    emailPlaceholder: 'your.email@example.com',
    verifyEmail: 'Verify Email',
    emailVerificationDesc: 'We\'ve sent a verification code to your email. Enter it below to create your wallet.',
    verificationCode: 'Verification Code',
    codePlaceholder: '000000',
    resendCode: 'Resend Code',
    regenerate: 'Regenerate',
    continue: 'Continue',
    back: 'Back',
    cancel: 'Cancel',
    
    // Send/Receive
    recipient: 'Recipient',
    amount: 'Amount',
    fee: 'Fee',
    total: 'Total',
    optional: 'optional',
    comment: 'Comment',
    walletAddress: 'Wallet Address',
    scanQRCode: 'Scan QR Code to receive FRE',
    receiveWarning: 'Only send FRE to this address. Sending other cryptocurrencies may result in permanent loss.',
    pointCameraAtQR: 'Point your camera at a QR code to scan',
    simulateQRScan: 'Simulate QR Scan (Web Demo)',
    qrCodeScanned: 'QR Code Scanned',
    invalidQRCode: 'Invalid QR code or not a FRE address',
    requestingCameraPermission: 'Requesting camera permission...',
    cameraPermissionDenied: 'Camera permission is required to scan QR codes',
    grantPermission: 'Grant Permission',
    
    // Settings
    appearance: 'Appearance',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    language: 'Language',
    security: 'Security',
    biometricAuth: 'Biometric Auth',
    biometricAuthDesc: 'Use Face ID or fingerprint to unlock',
    seedPhrase: 'Seed Phrase',
    seedPhraseDesc: 'View or backup your recovery phrase',
    wallet: 'Wallet',
    logout: 'Logout',
    logoutDesc: 'Sign out of your current wallet',
    deleteWallet: 'Delete Wallet',
    deleteWalletDesc: 'Permanently remove wallet from device',
    
    // Transactions
    noTransactions: 'No Transactions',
    noTransactionsDesc: 'Your transaction history will appear here',
    all: 'All',
    sent: 'Sent',
    received: 'Received',
    pending: 'Pending',
    confirmed: 'Confirmed',
    failed: 'Failed',
    
    // Common
    success: 'Success',
    error: 'Error',
    info: 'Info',
    delete: 'Delete',
    share: 'Share',
    copied: 'Copied',
    ton: 'TON',
    fre: 'FRE',
    addressCopied: 'Address copied to clipboard',
    featureComingSoon: 'This feature is coming soon',
    logoutConfirm: 'Are you sure you want to logout?',
    deleteWalletWarning: 'This will permanently delete your wallet from this device. Make sure you have your seed phrase backed up.',
    
    // Email Wallet
    invalidEmail: 'Please enter a valid email address',
    emailSent: 'Verification email sent',
    invalidCode: 'Invalid verification code',
    codeExpired: 'Verification code has expired',
    emailAlreadyExists: 'An account with this email already exists',
    
    // Errors
    errorGeneratingSeed: 'Error generating seed phrase',
    errorCreatingWallet: 'Error creating wallet',
    errorImportingWallet: 'Error importing wallet',
    invalidSeedPhrase: 'Invalid seed phrase. Please enter 24 words.',
  },
  fr: {
    // Navigation
    home: 'Accueil',
    transactions: 'Transactions',
    settings: 'Paramètres',
    
    // Home
    welcome: 'Bienvenue ToWalletToWallet',
    send: 'Envoyer',
    receive: 'Recevoir',
    copy: 'Copier',
    earn: 'Gagner',
    scan: 'Scanner',
    balance: 'Solde',
    recentTransactions: 'Transactions récentes',
    assets: 'Actifs',
    viewAll: 'Voir Tout',
    
    // Earn
    totalEarned: 'Total Gagné',
    earnOpportunities: 'Opportunités de Gains',
    earnOpportunitiesDesc: 'Découvrez des moyens de gagner plus de tokens FRE',
    stakeFRE: 'Staker FRE',
    stakeFREDesc: 'Stakez vos tokens FRE et gagnez des récompenses au fil du temps',
    referFriends: 'Parrainer des Amis',
    referFriendsDesc: 'Invitez des amis et gagnez des FRE pour chaque parrainage réussi',
    dailyRewards: 'Récompenses Quotidiennes',
    dailyRewardsDesc: 'Réclamez votre récompense FRE quotidienne juste en étant actif',
    liquidityMining: 'Mining de Liquidité',
    liquidityMiningDesc: 'Fournissez de la liquidité pour gagner des récompenses de mining',
    communityAirdrop: 'Airdrop Communautaire',
    communityAirdropDesc: 'Participez aux événements communautaires pour des airdrops exclusifs',
    earnTips: 'Conseils de Gains',
    earnTipsDesc: 'Complétez les tâches quotidiennes, parrainez des amis et stakez des tokens pour maximiser vos gains. Plus vous participez, plus vous gagnez !',
    
    // Earn Actions
    available: 'Disponible',
    completed: 'Terminé',
    locked: 'Verrouillé',
    easy: 'Facile',
    medium: 'Moyen',
    hard: 'Difficile',
    stake: 'Staker',
    claim: 'Réclamer',
    participate: 'Participer',
    share: 'Partager',
    earnOpportunityLocked: 'Cette opportunité de gain est actuellement verrouillée. Complétez d\'autres tâches pour la déverrouiller.',
    earnOpportunityCompleted: 'Vous avez déjà complété cette opportunité de gain.',
    stakingConfirm: 'Staker vos tokens FRE pour gagner {reward} FRE sur {duration} ?',
    stakingStarted: 'Le staking a été initié ! Vous allez commencer à gagner des récompenses.',
    referralCode: 'Code de Parrainage',
    shareReferralCode: 'Partagez votre code de parrainage avec des amis pour gagner des récompenses :',
    referralCodeShared: 'Code de parrainage partagé avec succès !',
    dailyReward: 'Récompense Quotidienne',
    claimDailyReward: 'Réclamer votre récompense quotidienne de {reward} FRE ?',
    dailyRewardClaimed: 'Récompense quotidienne de {reward} FRE réclamée avec succès !',
    liquidityMiningConfirm: 'Rejoindre le pool de mining de liquidité pour gagner des récompenses ?',
    liquidityMiningStarted: 'Vous avez rejoint le pool de mining de liquidité !',
    airdropRequirements: 'Complétez plus de tâches communautaires pour déverrouiller cet airdrop.',
    
    // Auth
    authSubtitle: 'Votre passerelle sécurisée vers la blockchain TON',
    createWallet: 'Créer un portefeuille',
    createWalletDesc: 'Générer un nouveau portefeuille avec une phrase de récupération sécurisée',
    importWallet: 'Importer un portefeuille',
    importWalletDesc: 'Restaurer votre portefeuille avec votre phrase de récupération',
    createEmailWallet: 'Créer avec Email',
    createEmailWalletDesc: 'Créer un nouveau portefeuille sécurisé par votre adresse email',
    secureEncryption: 'Chiffrement sécurisé 256-bit',
    
    // Wallet Setup
    yourSeedPhrase: 'Votre phrase de récupération',
    seedPhraseDesc: 'Notez ces 24 mots dans l\'ordre. C\'est le seul moyen de récupérer votre portefeuille.',
    seedPhraseWarning: '⚠️ Gardez votre phrase de récupération en sécurité ! Quiconque possède ces mots peut accéder à votre portefeuille.',
    confirmSeedPhrase: 'Confirmer la phrase de récupération',
    confirmSeedPhraseDesc: 'Appuyez sur les mots dans le bon ordre pour confirmer votre phrase de récupération.',
    enterSeedPhrase: 'Entrez votre phrase de récupération de 24 mots',
    createEmailWalletTitle: 'Créer un Portefeuille Email',
    emailWalletDesc: 'Votre portefeuille sera sécurisé par votre adresse email. Vous pourrez le récupérer à tout moment via la vérification email.',
    enterEmail: 'Entrez votre adresse email',
    emailPlaceholder: 'votre.email@exemple.com',
    verifyEmail: 'Vérifier l\'Email',
    emailVerificationDesc: 'Nous avons envoyé un code de vérification à votre email. Entrez-le ci-dessous pour créer votre portefeuille.',
    verificationCode: 'Code de Vérification',
    codePlaceholder: '000000',
    resendCode: 'Renvoyer le Code',
    regenerate: 'Régénérer',
    continue: 'Continuer',
    back: 'Retour',
    cancel: 'Annuler',
    
    // Send/Receive
    recipient: 'Destinataire',
    amount: 'Montant',
    fee: 'Frais',
    total: 'Total',
    optional: 'optionnel',
    comment: 'Commentaire',
    walletAddress: 'Adresse du portefeuille',
    scanQRCode: 'Scannez le QR Code pour recevoir des FRE',
    receiveWarning: 'Envoyez uniquement des FRE à cette adresse. L\'envoi d\'autres cryptomonnaies peut entraîner une perte permanente.',
    pointCameraAtQR: 'Pointez votre caméra vers un QR code pour scanner',
    simulateQRScan: 'Simuler scan QR (Démo Web)',
    qrCodeScanned: 'QR Code scanné',
    invalidQRCode: 'QR code invalide ou pas une adresse FRE',
    requestingCameraPermission: 'Demande d\'autorisation caméra...',
    cameraPermissionDenied: 'L\'autorisation caméra est requise pour scanner les QR codes',
    grantPermission: 'Accorder l\'autorisation',
    
    // Settings
    appearance: 'Apparence',
    theme: 'Thème',
    light: 'Clair',
    dark: 'Sombre',
    language: 'Langue',
    security: 'Sécurité',
    biometricAuth: 'Auth. biométrique',
    biometricAuthDesc: 'Utiliser Face ID ou empreinte pour déverrouiller',
    seedPhrase: 'Phrase de récupération',
    seedPhraseDesc: 'Voir ou sauvegarder votre phrase de récupération',
    wallet: 'Portefeuille',
    logout: 'Déconnexion',
    logoutDesc: 'Se déconnecter du portefeuille actuel',
    deleteWallet: 'Supprimer le portefeuille',
    deleteWalletDesc: 'Supprimer définitivement le portefeuille de l\'appareil',
    
    // Transactions
    noTransactions: 'Aucune transaction',
    noTransactionsDesc: 'Votre historique de transactions apparaîtra ici',
    all: 'Toutes',
    sent: 'Envoyées',
    received: 'Reçues',
    pending: 'En attente',
    confirmed: 'Confirmée',
    failed: 'Échouée',
    
    // Common
    success: 'Succès',
    error: 'Erreur',
    info: 'Info',
    delete: 'Supprimer',
    share: 'Partager',
    copied: 'Copié',
    ton: 'TON',
    fre: 'FRE',
    addressCopied: 'Adresse copiée dans le presse-papier',
    featureComingSoon: 'Cette fonctionnalité arrive bientôt',
    logoutConfirm: 'Êtes-vous sûr de vouloir vous déconnecter ?',
    deleteWalletWarning: 'Cela supprimera définitivement votre portefeuille de cet appareil. Assurez-vous d\'avoir sauvegardé votre phrase de récupération.',
    
    // Email Wallet
    invalidEmail: 'Veuillez entrer une adresse email valide',
    emailSent: 'Email de vérification envoyé',
    invalidCode: 'Code de vérification invalide',
    codeExpired: 'Le code de vérification a expiré',
    emailAlreadyExists: 'Un compte avec cet email existe déjà',
    
    // Errors
    errorGeneratingSeed: 'Erreur lors de la génération de la phrase de récupération',
    errorCreatingWallet: 'Erreur lors de la création du portefeuille',
    errorImportingWallet: 'Erreur lors de l\'importation du portefeuille',
    invalidSeedPhrase: 'Phrase de récupération invalide. Veuillez entrer 24 mots.',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState('en');

  const t = (key: string, params?: { [key: string]: any }): string => {
    let translation = translations[language]?.[key] || key;
    
    // Simple parameter replacement
    if (params) {
      Object.keys(params).forEach(param => {
        translation = translation.replace(`{${param}}`, params[param]);
      });
    }
    
    return translation;
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'fr' : 'en');
  };

  return (
    <LanguageContext.Provider value={{ language, t, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
}