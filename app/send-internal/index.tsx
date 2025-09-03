import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { userService, type InternalUser } from '@/services/userService';
import { authService } from '@/services/authService';
import { ArrowLeft, Search, User, X, Users, Zap, Hash, Copy, ChevronDown, Send, Plus, BookOpen, Star, Check, CircleCheck, CircleAlert as AlertCircle } from 'lucide-react-native';
import { clipboardService } from '@/services/clipboardService';
import { transactionService } from '@/services/transactionService';

interface Asset {
  id: string;
  symbol: string;
  name: string;
  balance: number;
  iconUrl: string;
  decimals: number;
  usdPrice: number;
}

interface SavedContact {
  id: string;
  internalId: string;
  name: string;
  lastUsed: number;
  isFavorite: boolean;
}

export default function SendOffChainScreen() {
  const { theme } = useTheme();
  const { activeWallet, refreshBalance, updateBalanceAfterTransaction } = useWallet();
  const { t } = useTranslation();
  const router = useRouter();
  const { username: prefilledUsername } = useLocalSearchParams();

  const [searchQuery, setSearchQuery] = useState(prefilledUsername?.toString() || '');
  const [selectedUser, setSelectedUser] = useState<InternalUser | null>(null);
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [currentUser, setCurrentUser] = useState<InternalUser | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [showContactBook, setShowContactBook] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [savedContacts, setSavedContacts] = useState<SavedContact[]>([]);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [resultMessage, setResultMessage] = useState('');
  const [userBalances, setUserBalances] = useState({
    fre: 0,
    ton: 0,
    usdt: 0,
    btc: 0
  });
  const [isValidInternalId, setIsValidInternalId] = useState<boolean | null>(null);

  // Assets disponibles
  const assets: Asset[] = [
    {
      id: 'fre',
      symbol: 'FRE',
      name: 'Franc Numérique',
      balance: userBalances.fre,
      iconUrl: 'https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816',
      decimals: 9,
      usdPrice: 0.000275,
    },
    {
      id: 'ton',
      symbol: 'TON',
      name: 'Toncoin',
      balance: userBalances.ton,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png',
      decimals: 9,
      usdPrice: 3.00,
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      balance: userBalances.usdt,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/825.png',
      decimals: 6,
      usdPrice: 1.00,
    },
    {
      id: 'btc',
      symbol: 'BTC',
      name: 'Bitcoin',
      balance: userBalances.btc,
      iconUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png',
      decimals: 8,
      usdPrice: 105000.00,
    },
  ];

  useEffect(() => {
    loadCurrentUser();
    loadUserBalances();
    loadSavedContacts();
    // Sélectionner FRE par défaut
    setSelectedAsset(assets[0]);
  }, []);

  useEffect(() => {
    if (searchQuery.length > 0) {
      const isValid = userService.isValidInternalId(searchQuery);
      setIsValidInternalId(isValid);
      
      if (isValid) {
        searchUsers();
      } else {
        setSelectedUser(null);
      }
    } else {
      setSelectedUser(null);
      setIsValidInternalId(null);
    }
  }, [searchQuery]);

  const loadCurrentUser = async () => {
    try {
      const user = await userService.getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadUserBalances = async () => {
    try {
      const currentAuthUser = authService.getCurrentUser();
      if (currentAuthUser) {
        const balances = await authService.getWalletBalances(currentAuthUser.id);
        if (balances) {
          setUserBalances(balances);
        }
      }
    } catch (error) {
      console.error('Error loading user balances:', error);
    }
  };

  const loadSavedContacts = () => {
    try {
      const saved = localStorage.getItem('savedContacts');
      if (saved) {
        const contacts = JSON.parse(saved);
        setSavedContacts(contacts.sort((a: SavedContact, b: SavedContact) => {
          if (a.isFavorite && !b.isFavorite) return -1;
          if (!a.isFavorite && b.isFavorite) return 1;
          return b.lastUsed - a.lastUsed;
        }));
      }
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  };

  const saveContact = (contact: SavedContact) => {
    try {
      const updatedContacts = [...savedContacts.filter(c => c.internalId !== contact.internalId), contact];
      setSavedContacts(updatedContacts);
      localStorage.setItem('savedContacts', JSON.stringify(updatedContacts));
    } catch (error) {
      console.error('Error saving contact:', error);
    }
  };

  const updateContactUsage = (internalId: string) => {
    const contact = savedContacts.find(c => c.internalId === internalId);
    if (contact) {
      const updatedContact = { ...contact, lastUsed: Date.now() };
      saveContact(updatedContact);
    }
  };

  const toggleFavorite = (internalId: string) => {
    const contact = savedContacts.find(c => c.internalId === internalId);
    if (contact) {
      const updatedContact = { ...contact, isFavorite: !contact.isFavorite };
      saveContact(updatedContact);
      loadSavedContacts();
    }
  };

  const searchUsers = async () => {
    if (isSearching) return;
    
    setIsSearching(true);
    
    try {
      const user = await userService.findUserByInternalId(searchQuery);
      setSelectedUser(user);
    } catch (error) {
      console.error('Error searching users:', error);
      setSelectedUser(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleContactSelect = (contact: SavedContact) => {
    setSearchQuery(contact.internalId);
    setShowContactBook(false);
    updateContactUsage(contact.internalId);
  };

  const handleAddContact = () => {
    if (!selectedUser || !newContactName.trim()) return;

    const newContact: SavedContact = {
      id: Date.now().toString(),
      internalId: selectedUser.internalId,
      name: newContactName.trim(),
      lastUsed: Date.now(),
      isFavorite: false,
    };

    saveContact(newContact);
    loadSavedContacts();
    setShowAddContact(false);
    setNewContactName('');
    
    Alert.alert('Succès', `Contact "${newContact.name}" ajouté au carnet d'adresses`);
  };

  const handleAssetSelect = (asset: Asset) => {
    setSelectedAsset(asset);
    setShowAssetSelector(false);
    setAmount('');
  };

  const handleAmountChange = (text: string) => {
    const sanitizedText = text.replace(/,/g, '.');
    
    if (sanitizedText === '.') {
      setAmount('0.');
      return;
    }
    
    if (sanitizedText === '') {
      setAmount('');
      return;
    }
    
    const numericRegex = /^[0-9]*\.?[0-9]*$/;
    if (numericRegex.test(sanitizedText)) {
      const dotCount = (sanitizedText.match(/\./g) || []).length;
      if (dotCount <= 1) {
        setAmount(sanitizedText);
      }
    }
  };

  const handleSend = async () => {
    if (!activeWallet || !selectedUser || !currentUser || !selectedAsset) {
      setResultMessage('Informations manquantes pour effectuer le transfert');
      setShowErrorModal(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setResultMessage('Veuillez entrer un montant valide');
      setShowErrorModal(true);
      return;
    }

    const sendAmount = parseFloat(amount);

    if (sendAmount > selectedAsset.balance) {
      setResultMessage(`Solde ${selectedAsset.symbol} insuffisant`);
      setShowErrorModal(true);
      return;
    }

    // Afficher la confirmation
    setShowConfirmation(true);
  };

  const handleConfirmSend = async () => {
    if (!activeWallet || !selectedUser || !currentUser || !selectedAsset) {
      setResultMessage('Informations manquantes pour effectuer le transfert');
      setShowErrorModal(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setResultMessage('Veuillez entrer un montant valide');
      setShowErrorModal(true);
      return;
    }

    const sendAmount = parseFloat(amount);

    if (sendAmount > selectedAsset.balance) {
      setResultMessage(`Solde ${selectedAsset.symbol} insuffisant`);
      setShowErrorModal(true);
      return;
    }

    setIsLoading(true);
    setShowConfirmation(false);

    try {
      const result = await userService.performInternalTransfer(
        currentUser.id,
        selectedUser.internalId,
        sendAmount,
        selectedAsset.symbol,
        comment
      );

      if (result.success) {
        // Mettre à jour les soldes
        await updateBalanceAfterTransaction(selectedAsset.symbol, sendAmount, false);
        await transactionService.refreshTransactions();

        // Mettre à jour l'usage du contact
        updateContactUsage(selectedUser.internalId);

        setResultMessage(`${sendAmount} ${selectedAsset.symbol} envoyé avec succès à ${selectedUser.internalId}!`);
        setShowSuccessModal(true);

        // Reset form
        setAmount('');
        setComment('');
        setSearchQuery('');
        setSelectedUser(null);
      } else {
        setResultMessage(result.error || 'Échec du transfert');
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error('Erreur transfert:', error);
      setResultMessage('Erreur lors du transfert');
      setShowErrorModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  const formatBalance = (balance: number, decimals: number) => {
    if (balance >= 1000000) {
      return `${(balance / 1000000).toFixed(2)}M`;
    } else if (balance >= 1000) {
      return `${(balance / 1000).toFixed(2)}K`;
    } else if (balance < 0.01) {
      return balance.toFixed(decimals);
    } else {
      return balance.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: Math.min(decimals, 6) 
      });
    }
  };

  const formatUsdValue = (amount: number, price: number) => {
    const value = amount * price;
    return `$${value.toFixed(2)}`;
  };

  const renderContact = ({ item }: { item: SavedContact }) => (
    <TouchableOpacity
      style={[styles.contactItem, { backgroundColor: theme.colors.background }]}
      onPress={() => handleContactSelect(item)}
    >
      <View style={styles.contactInfo}>
        <View style={[styles.contactAvatar, { backgroundColor: theme.colors.primary + '20' }]}>
          <User size={16} color={theme.colors.primary} />
        </View>
        <View style={styles.contactDetails}>
          <Text style={[styles.contactName, { color: theme.colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.contactId, { color: theme.colors.textSecondary }]}>
            {item.internalId}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.favoriteButton}
        onPress={() => toggleFavorite(item.internalId)}
      >
        <Star 
          size={16} 
          color={item.isFavorite ? theme.colors.warning : theme.colors.border}
          fill={item.isFavorite ? theme.colors.warning : 'transparent'}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header compact */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Envoi OFF-CHAIN</Text>
        <TouchableOpacity 
          style={[styles.contactBookButton, { backgroundColor: theme.colors.primary + '20' }]}
          onPress={() => setShowContactBook(true)}
        >
          <BookOpen size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info compacte */}
        <View style={[styles.infoBar, { backgroundColor: theme.colors.success + '15' }]}>
          <Zap size={16} color={theme.colors.success} />
          <Text style={[styles.infoText, { color: theme.colors.success }]}>
            Transferts instantanés - Frais: 0.015 TON
          </Text>
        </View>

        {/* Recherche utilisateur */}
        <View style={styles.searchSection}>
          <View style={[
            styles.searchInput,
            {
              backgroundColor: theme.colors.surface,
              borderColor: isValidInternalId === null 
                ? theme.colors.border 
                : isValidInternalId 
                  ? theme.colors.success 
                  : theme.colors.error,
            }
          ]}>
            <Hash size={18} color={theme.colors.primary} />
            <TextInput
              style={[styles.input, { color: theme.colors.text }]}
              placeholder="ID destinataire (ex: A7K9M2)"
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="characters"
              maxLength={6}
            />
            {isSearching && <ActivityIndicator size="small" color={theme.colors.primary} />}
            {searchQuery.length > 0 && !isSearching && (
              <TouchableOpacity onPress={() => {
                setSearchQuery('');
                setSelectedUser(null);
              }}>
                <X size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Utilisateur trouvé */}
          {selectedUser && (
            <View style={[styles.userFound, { backgroundColor: theme.colors.success + '10' }]}>
              <Check size={16} color={theme.colors.success} />
              <Text style={[styles.userFoundText, { color: theme.colors.success }]}>
                Utilisateur trouvé: {selectedUser.internalId}
              </Text>
              <TouchableOpacity
                style={[styles.addContactBtn, { backgroundColor: theme.colors.primary + '20' }]}
                onPress={() => setShowAddContact(true)}
              >
                <Plus size={14} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          )}

          {/* Erreur de format */}
          {searchQuery.length > 0 && isValidInternalId === false && (
            <View style={[styles.errorHint, { backgroundColor: theme.colors.error + '10' }]}>
              <AlertCircle size={14} color={theme.colors.error} />
              <Text style={[styles.errorText, { color: theme.colors.error }]}>
                Format invalide (ex: A7K9M2)
              </Text>
            </View>
          )}

          {/* Utilisateur non trouvé */}
          {searchQuery.length > 0 && isValidInternalId === true && !selectedUser && !isSearching && (
            <View style={[styles.errorHint, { backgroundColor: theme.colors.warning + '10' }]}>
              <AlertCircle size={14} color={theme.colors.warning} />
              <Text style={[styles.errorText, { color: theme.colors.warning }]}>
                Utilisateur introuvable
              </Text>
            </View>
          )}
        </View>

        {/* Sélection asset et montant - compact */}
        {selectedUser && (
          <View style={styles.transferSection}>
            {/* Asset selector compact */}
            <TouchableOpacity
              style={[styles.assetSelectorCompact, { backgroundColor: theme.colors.surface }]}
              onPress={() => setShowAssetSelector(true)}
            >
              {selectedAsset && (
                <>
                  <Image source={{ uri: selectedAsset.iconUrl }} style={styles.assetIconSmall} />
                  <Text style={[styles.assetSymbolSmall, { color: theme.colors.text }]}>
                    {selectedAsset.symbol}
                  </Text>
                  <Text style={[styles.assetBalanceSmall, { color: theme.colors.textSecondary }]}>
                    {formatBalance(selectedAsset.balance, selectedAsset.decimals)}
                  </Text>
                  <ChevronDown size={16} color={theme.colors.textSecondary} />
                </>
              )}
            </TouchableOpacity>

            {/* Montant */}
            <View style={styles.amountSection}>
              <TextInput
                style={[styles.amountInput, { 
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surface 
                }]}
                placeholder="0"
                placeholderTextColor={theme.colors.textSecondary}
                value={amount}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={[styles.maxButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => setAmount(selectedAsset?.balance.toString() || '0')}
              >
                <Text style={styles.maxButtonText}>MAX</Text>
              </TouchableOpacity>
            </View>

            {amount && selectedAsset && (
              <Text style={[styles.usdValue, { color: theme.colors.textSecondary }]}>
                ≈ {formatUsdValue(parseFloat(amount), selectedAsset.usdPrice)}
              </Text>
            )}
          </View>
        )}

        {/* Message optionnel */}
        {selectedUser && selectedAsset && (
          <View style={styles.messageSection}>
            <TextInput
              style={[styles.messageInput, { 
                color: theme.colors.text,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border 
              }]}
              placeholder="Message optionnel..."
              placeholderTextColor={theme.colors.textSecondary}
              value={comment}
              onChangeText={setComment}
              maxLength={100}
            />
          </View>
        )}
      </ScrollView>

      {/* Actions */}
      {selectedUser && selectedAsset && (
        <View style={styles.footer}>
          <PrimaryButton
            title={`Envoyer ${amount || '0'} ${selectedAsset.symbol}`}
            onPress={handleSend}
            loading={isLoading}
            disabled={!amount || parseFloat(amount) <= 0}
            icon={Send}
          />
        </View>
      )}

      {/* Contact Book Modal */}
      <Modal
        visible={showContactBook}
        transparent
        animationType="slide"
        onRequestClose={() => setShowContactBook(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.contactBookModal, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <BookOpen size={20} color={theme.colors.primary} />
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                  Carnet d'adresses
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowContactBook(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Stats et indications */}
            <View style={[styles.contactStats, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
                  {savedContacts.length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Contacts
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: theme.colors.warning }]}>
                  {savedContacts.filter(c => c.isFavorite).length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Favoris
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: theme.colors.success }]}>
                  {savedContacts.filter(c => Date.now() - c.lastUsed < 7 * 24 * 60 * 60 * 1000).length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Récents
                </Text>
              </View>
            </View>

            {savedContacts.length > 0 ? (
              <>
                <View style={[styles.contactsHeader, { backgroundColor: theme.colors.surface }]}>
                  <Text style={[styles.contactsHeaderText, { color: theme.colors.textSecondary }]}>
                    Appuyez sur un contact pour l'utiliser
                  </Text>
                </View>
                <FlatList
                  data={savedContacts}
                  renderItem={renderContact}
                  keyExtractor={(item) => item.id}
                  style={styles.contactsList}
                  showsVerticalScrollIndicator={false}
                />
              </>
            ) : (
              <View style={styles.emptyContacts}>
                <View style={[styles.emptyIcon, { backgroundColor: theme.colors.border }]}>
                  <BookOpen size={32} color={theme.colors.textSecondary} />
                </View>
                <Text style={[styles.emptyContactsText, { color: theme.colors.textSecondary }]}>
                  Aucun contact sauvegardé
                </Text>
                <Text style={[styles.emptyContactsSubtext, { color: theme.colors.textSecondary }]}>
                  Vos contacts apparaîtront ici après vos premiers transferts
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Contact Modal */}
      <Modal
        visible={showAddContact}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddContact(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.addContactModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.addContactHeader, { backgroundColor: theme.colors.primary + '10' }]}>
              <Plus size={20} color={theme.colors.primary} />
              <Text style={[styles.addContactTitle, { color: theme.colors.text }]}>
                Ajouter au carnet
              </Text>
            </View>
            
            <View style={styles.addContactBody}>
              <View style={[styles.contactPreview, { backgroundColor: theme.colors.background }]}>
                <Hash size={16} color={theme.colors.success} />
                <Text style={[styles.contactPreviewId, { color: theme.colors.success }]}>
                  {selectedUser?.internalId}
                </Text>
              </View>
            
              <TextInput
                style={[styles.contactNameInput, { 
                  color: theme.colors.text,
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border 
                }]}
                placeholder="Nom du contact (ex: Alice, Bob...)"
                placeholderTextColor={theme.colors.textSecondary}
                value={newContactName}
                onChangeText={setNewContactName}
                autoFocus
              />
            </View>

            <View style={styles.addContactActions}>
              <SecondaryButton
                title="Annuler"
                onPress={() => {
                  setShowAddContact(false);
                  setNewContactName('');
                }}
              />
              <PrimaryButton
                title="Ajouter"
                onPress={handleAddContact}
                disabled={!newContactName.trim()}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmation}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmationModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.confirmationHeader}>
              <View style={[styles.confirmationIcon, { backgroundColor: theme.colors.primary + '20' }]}>
                <Send size={24} color={theme.colors.primary} />
              </View>
              <Text style={[styles.confirmationTitle, { color: theme.colors.text }]}>
                Confirmer le transfert
              </Text>
            </View>

            <View style={styles.confirmationDetails}>
              <View style={[styles.confirmationCard, { backgroundColor: theme.colors.background }]}>
                <View style={styles.confirmationRow}>
                  <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                    Destinataire
                  </Text>
                  <View style={styles.confirmationValue}>
                    <Hash size={14} color={theme.colors.primary} />
                    <Text style={[styles.confirmationText, { color: theme.colors.text }]}>
                      {selectedUser?.internalId}
                    </Text>
                  </View>
                </View>

                <View style={styles.confirmationRow}>
                  <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                    Montant
                  </Text>
                  <View style={styles.confirmationValue}>
                    {selectedAsset && (
                      <Image source={{ uri: selectedAsset.iconUrl }} style={styles.confirmationAssetIcon} />
                    )}
                    <Text style={[styles.confirmationText, { color: theme.colors.text }]}>
                      {amount} {selectedAsset?.symbol}
                    </Text>
                  </View>
                </View>

                {comment && (
                  <View style={styles.confirmationRow}>
                    <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                      Message
                    </Text>
                    <Text style={[styles.confirmationText, { color: theme.colors.text }]}>
                      "{comment}"
                    </Text>
                  </View>
                )}

                <View style={[styles.confirmationRow, styles.feeRow]}>
                  <Text style={[styles.confirmationLabel, { color: theme.colors.textSecondary }]}>
                    Frais
                  </Text>
                  <View style={[styles.feeBadge, { backgroundColor: theme.colors.warning + '20' }]}>
                    <Text style={[styles.feeBadgeText, { color: theme.colors.warning }]}>
                      0.015 TON
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[styles.instantBadge, { backgroundColor: theme.colors.primary + '10' }]}>
                <Zap size={16} color={theme.colors.primary} />
                <Text style={[styles.instantText, { color: theme.colors.primary }]}>
                  Transfert instantané
                </Text>
              </View>
            </View>

            <View style={styles.confirmationActions}>
              <SecondaryButton
                title="Annuler"
                onPress={() => setShowConfirmation(false)}
              />
              <PrimaryButton
                title="Confirmer l'envoi"
                onPress={handleConfirmSend}
                loading={isLoading}
                icon={Send}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Asset Selector Modal */}
      <Modal
        visible={showAssetSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssetSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.assetModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Choisir la crypto
              </Text>
              <TouchableOpacity onPress={() => setShowAssetSelector(false)}>
                <X size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.assetList}>
              {assets.map((asset) => (
                <TouchableOpacity
                  key={asset.id}
                  style={[
                    styles.assetItem,
                    {
                      backgroundColor: selectedAsset?.id === asset.id 
                        ? theme.colors.primary + '20' 
                        : 'transparent'
                    }
                  ]}
                  onPress={() => handleAssetSelect(asset)}
                >
                  <Image source={{ uri: asset.iconUrl }} style={styles.assetItemIcon} />
                  <View style={styles.assetItemInfo}>
                    <Text style={[styles.assetItemSymbol, { color: theme.colors.text }]}>
                      {asset.symbol}
                    </Text>
                    <Text style={[styles.assetItemName, { color: theme.colors.textSecondary }]}>
                      {asset.name}
                    </Text>
                  </View>
                  <Text style={[styles.assetItemBalance, { color: theme.colors.text }]}>
                    {formatBalance(asset.balance, asset.decimals)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.resultModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.successIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <CircleCheck size={48} color={theme.colors.success} />
            </View>
            <Text style={[styles.resultTitle, { color: theme.colors.text }]}>
              Transfert réussi !
            </Text>
            <Text style={[styles.resultMessage, { color: theme.colors.textSecondary }]}>
              {resultMessage}
            </Text>
            <PrimaryButton
              title="Parfait !"
              onPress={() => {
                setShowSuccessModal(false);
                refreshBalance();
                loadUserBalances();
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={showErrorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowErrorModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.resultModal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.errorIcon, { backgroundColor: theme.colors.error + '20' }]}>
              <AlertCircle size={48} color={theme.colors.error} />
            </View>
            <Text style={[styles.resultTitle, { color: theme.colors.text }]}>
              Erreur
            </Text>
            <Text style={[styles.resultMessage, { color: theme.colors.textSecondary }]}>
              {resultMessage}
            </Text>
            <PrimaryButton
              title="Réessayer"
              onPress={() => setShowErrorModal(false)}
            />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  contactBookButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  infoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
  searchSection: {
    marginBottom: 16,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter-Regular',
  },
  userFound: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    gap: 8,
  },
  userFoundText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
  addContactBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorHint: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
  transferSection: {
    gap: 10,
    marginBottom: 16,
  },
  assetSelectorCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  assetIconSmall: {
    width: 20,
    height: 20,
  },
  assetSymbolSmall: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  assetBalanceSmall: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  amountSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  amountInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    padding: 14,
    borderRadius: 10,
    textAlign: 'center',
  },
  maxButton: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 10,
  },
  maxButtonText: {
    color: 'white',
    fontSize: 13,
    fontFamily: 'Inter-Bold',
  },
  usdValue: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  messageSection: {
    marginBottom: 16,
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    minHeight: 50,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  contactBookModal: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  contactStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
  },
  contactsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  contactsHeaderText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
  },
  contactsList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  contactId: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    letterSpacing: 0.5,
  },
  favoriteButton: {
    padding: 10,
  },
  emptyContacts: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyContactsText: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyContactsSubtext: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 18,
  },
  addContactModal: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  addContactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 8,
  },
  addContactTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  addContactBody: {
    padding: 16,
  },
  contactPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 6,
    marginBottom: 12,
    gap: 8,
  },
  contactPreviewId: {
    fontSize: 15,
    fontFamily: 'Inter-Bold',
    letterSpacing: 1,
  },
  contactNameInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    fontFamily: 'Inter-Regular',
  },
  addContactActions: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 0,
    gap: 10,
  },
  confirmationModal: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  confirmationHeader: {
    alignItems: 'center',
    padding: 20,
    paddingBottom: 12,
  },
  confirmationIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmationTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  confirmationDetails: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  confirmationCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  feeRow: {
    marginBottom: 0,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  confirmationLabel: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  confirmationValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  confirmationText: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
  },
  confirmationAssetIcon: {
    width: 14,
    height: 14,
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  feeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  freeBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter-Bold',
  },
  feeBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter-Bold',
  },
  instantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  instantText: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
  },
  confirmationActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 10,
  },
  assetModal: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '60%',
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },
  assetList: {
    padding: 16,
  },
  assetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    marginBottom: 6,
  },
  assetItemIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  assetItemInfo: {
    flex: 1,
  },
  assetItemSymbol: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  assetItemName: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  assetItemBalance: {
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
  },
  resultModal: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  resultMessage: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
});