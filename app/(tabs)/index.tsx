import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePrice } from '@/contexts/PriceContext';
import { useLegal } from '@/contexts/LegalContext';
import { WalletCard } from '@/components/WalletCard';
import { ActionButton } from '@/components/ActionButton';
import { AssetsList } from '@/components/AssetsList';
import { RecentTransactions } from '@/components/RecentTransactions';
import { WalletSelector } from '@/components/WalletSelector';
import { SendTypeModal } from '@/components/SendTypeModal';
import { CookieBanner } from '@/components/CookieBanner';
import { authService } from '@/services/authService';
import { supabase } from '@/services/supabaseClient';
import { Send, QrCode, Coins, CreditCard, CreditCard as Edit3, Check, X, Bell } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';

export default function HomeScreen() {
  const { theme } = useTheme();
  const { 
    wallets, 
    activeWallet, 
    refreshBalance, 
    updateWalletName,
    switchWallet
  } = useWallet();
  const { t } = useTranslation();
  const { refreshPrices } = usePrice();
  const { showCookieBanner, updateCookiePreferences } = useLegal();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [editingWalletName, setEditingWalletName] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [showWalletSelector, setShowWalletSelector] = useState(false);
  const [showSendTypeModal, setShowSendTypeModal] = useState(false);
  const [totalUsdBalance, setTotalUsdBalance] = useState(0);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [realBalances, setRealBalances] = useState({
    fre: 0,
    ton: 0,
    usdt: 0,
    btc: 0
  });
  const [walletInfo, setWalletInfo] = useState<any>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    // Vérifier l'authentification avant de charger les données
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      console.log('❌ Utilisateur non connecté, redirection vers landing');
      router.replace('/landing');
      return;
    }
    
    if (wallets.length > 0 || activeWallet) {
      loadCurrentUser();
      loadWalletInfo();
      checkUnreadNotifications();
    } else {
      console.log('❌ Aucun wallet trouvé, redirection vers auth');
      router.replace('/auth');
    }
  }, [wallets, activeWallet]);

  useEffect(() => {
    // Calculer le total en USD avec les vrais soldes
    calculateTotalUsdBalance();
  }, [realBalances]);

  const loadCurrentUser = async () => {
    try {
      const user = authService.getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadWalletInfo = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      
      if (currentUser) {
        // Récupérer les informations complètes du wallet depuis Supabase
        const info = await authService.getWalletInfo(currentUser.id);
        if (info) {
          setWalletInfo(info);
          setRealBalances(info.balances);
        }
      }
    } catch (error) {
      console.error('Error loading wallet info:', error);
    }
  };

  const checkUnreadNotifications = async () => {
    try {
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        // Fetch unread notifications count from Supabase
        const { count, error } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', currentUser.id)
          .eq('is_read', false);
          
        if (!error && count !== null) {
          setUnreadNotifications(count);
        }
      }
    } catch (error) {
      console.error('Error checking notifications:', error);
    }
  };

  const calculateTotalUsdBalance = () => {
    // Prix actuels des cryptomonnaies
    const prices = {
      fre: 0.000275,
      ton: 3.00,
      usdt: 1.00,
      btc: 105000.00
    };

    const total = 
      (realBalances.fre * prices.fre) +
      (realBalances.ton * prices.ton) +
      (realBalances.usdt * prices.usdt) +
      (realBalances.btc * prices.btc);

    setTotalUsdBalance(total);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshBalance();
    await loadCurrentUser();
    await loadWalletInfo();
    await refreshPrices(); // Rafraîchir les prix des assets
    await checkUnreadNotifications();
    setRefreshing(false);
  };

  const handleCopyAddress = async () => {
    if (activeWallet?.address) {
      await clipboardService.copyToClipboard(activeWallet.address);
      Alert.alert(t('success'), t('addressCopied'));
    }
  };

  const handleCopyInternalId = async () => {
    // Utiliser l'ID interne de la base de données si disponible
    const internalIdToUse = walletInfo?.internal_id || activeWallet?.internalId;
    
    if (internalIdToUse) {
      await clipboardService.copyToClipboard(internalIdToUse);
      Alert.alert(t('success'), `ID interne ${internalIdToUse} copié`);
    }
  };

  const handleSend = () => {
    setShowSendTypeModal(true);
  };

  const handleSendExternal = () => {
    router.push('/send');
  };

  const handleSendInternal = () => {
    router.push('/send-internal');
  };

  const handleReceive = () => {
    router.push('/receive');
  };

  const handleEarn = () => {
    router.push('/earn');
  };

  const handleBuy = () => {
    router.push('/buy');
  };

  const handleAssetPress = (asset: any) => {
    console.log('Asset pressed:', asset);
  };

  const handleEditWalletName = () => {
    if (activeWallet) {
      setNewWalletName(activeWallet.name);
      setEditingWalletName(true);
    }
  };

  const handleSaveWalletName = async () => {
    if (activeWallet && newWalletName.trim()) {
      try {
        await updateWalletName(activeWallet.id, newWalletName.trim());
        setEditingWalletName(false);
        Alert.alert(t('success'), 'Wallet name updated successfully');
        await loadCurrentUser();
      } catch (error) {
        Alert.alert(t('error'), 'Failed to update wallet name');
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingWalletName(false);
    setNewWalletName('');
  };

  const handleWalletSelect = async (walletId: string) => {
    await switchWallet(walletId);
    setShowWalletSelector(false);
    await loadCurrentUser();
    await loadWalletInfo();
  };

  const handleNotificationsPress = () => {
    // Navigate to notifications screen
    router.push('/notifications');
  };

  if (!activeWallet) {
    return null;
  }

  // Utiliser l'ID interne de la base de données si disponible
  const displayInternalId = walletInfo?.internal_id || activeWallet.internalId;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        removeClippedSubviews={false}
        scrollEventThrottle={16}
        bounces={true}
      >
        {/* Wallet Header */}
        <View style={styles.header}>
          <View style={styles.walletHeader}>
            {editingWalletName ? (
              <View style={styles.editContainer}>
                <TextInput
                  style={[
                    styles.walletNameInput,
                    {
                      color: theme.colors.text,
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    }
                  ]}
                  value={newWalletName}
                  onChangeText={setNewWalletName}
                  placeholder="Wallet name"
                  placeholderTextColor={theme.colors.textSecondary}
                  autoFocus
                  selectTextOnFocus
                />
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={[styles.editButton, { backgroundColor: theme.colors.success + '20' }]}
                    onPress={handleSaveWalletName}
                  >
                    <Check size={16} color={theme.colors.success} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.editButton, { backgroundColor: theme.colors.error + '20' }]}
                    onPress={handleCancelEdit}
                  >
                    <X size={16} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.walletNameContainer}>
                <Text style={[styles.walletName, { color: theme.colors.text }]}>
                  {walletInfo?.name || activeWallet.name}
                </Text>
                <TouchableOpacity
                  style={styles.editNameButton}
                  onPress={handleEditWalletName}
                >
                  <Edit3 size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
            
            <TouchableOpacity
              style={[styles.notificationButton, { backgroundColor: unreadNotifications > 0 ? theme.colors.primary : 'transparent' }]}
              onPress={handleNotificationsPress}
            >
              <Bell size={20} color={unreadNotifications > 0 ? "white" : theme.colors.text} />
              {unreadNotifications > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationCount}>
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          
        </View>

        {/* Wallet Card avec le total USD et les adresses */}
        <WalletCard
          balance={totalUsdBalance}
          address={walletInfo?.address || activeWallet.address}
          internalId={displayInternalId}
          onCopyAddress={handleCopyAddress}
          onCopyInternalId={handleCopyInternalId}
          showUsdBalance={true}
        />

        <View style={styles.actionsContainer}>
          <ActionButton
            icon={Send}
            title={t('send')}
            onPress={handleSend}
            color={theme.colors.primary}
          />
          <ActionButton
            icon={QrCode}
            title={t('receive')}
            onPress={handleReceive}
            color={theme.colors.success}
          />
          <ActionButton
            icon={Coins}
            title={t('earn')}
            onPress={handleEarn}
            color={theme.colors.accent}
          />
          <ActionButton
            icon={CreditCard}
            title="Buy"
            onPress={handleBuy}
            color={theme.colors.warning}
          />
        </View>

        <AssetsList onAssetPress={handleAssetPress} />
        
        <RecentTransactions />
      </ScrollView>

      {/* Wallet Selector Modal */}
      <SendTypeModal
        visible={showSendTypeModal}
        onClose={() => setShowSendTypeModal(false)}
        onSelectExternal={handleSendExternal}
        onSelectInternal={handleSendInternal}
      />

      {/* Cookie Banner */}
      {showCookieBanner && (
        <CookieBanner onAccept={updateCookiePreferences} />
      )}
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
    paddingTop: 10,
    paddingBottom: 8,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  walletNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginRight: 8,
  },
  editNameButton: {
    padding: 4,
  },
  editContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  walletNameInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  editActions: {
    flexDirection: 'row',
    gap: 4,
  },
  editButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: 'red',
    borderRadius: 6,
    minWidth: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  notificationCount: {
    color: 'white',
    fontSize: 8,
    fontFamily: 'Inter-Bold',
  },
  walletCount: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginBottom: 4,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
});