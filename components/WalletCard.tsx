import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/contexts/ThemeContext';
import { useWallet } from '@/contexts/WalletContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { Copy, Eye, EyeOff, Hash } from 'lucide-react-native';

interface WalletCardProps {
  balance: number;
  address: string;
  internalId?: string;
  onCopyAddress: () => void;
  onCopyInternalId?: () => void;
  showUsdBalance?: boolean;
}

export function WalletCard({ 
  balance, 
  address, 
  internalId,
  onCopyAddress, 
  onCopyInternalId,
  showUsdBalance = false 
}: WalletCardProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { balanceUpdateTrigger } = useWallet(); // Écouter les changements de solde
  const [showBalance, setShowBalance] = React.useState(true);
  const [showAddresses, setShowAddresses] = React.useState(false);

  // Recalculer le solde quand il y a des changements
  React.useEffect(() => {
    // Le balance sera mis à jour par le parent component
  }, [balanceUpdateTrigger]);

  const formatBalance = (amount: number) => {
    if (showUsdBalance) {
      // Format USD avec séparateurs de milliers
      return amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } else {
      // Format FRE original
      return amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      });
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 8)}...${addr.slice(-8)}`;
  };

  const isValidAddress = (addr: string) => {
    // Vérifier si l'adresse est valide et non vide
    return addr && 
           addr.trim() !== '' && 
           addr !== 'N/A' && 
           addr !== '0x0' && 
           addr !== 'undefined' && 
           addr !== 'null' &&
           addr.length > 10; // Une adresse TON valide fait au moins 48 caractères
  };

  const getCurrencySymbol = () => {
    return showUsdBalance ? '$' : '';
  };

  const getCurrencyLabel = () => {
    return showUsdBalance ? 'USD' : t('fre');
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.primary, theme.colors.accent]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.header}>
          <Text style={styles.balanceLabel}>
            {showUsdBalance ? 'Total Portfolio' : t('balance')}
          </Text>
          <TouchableOpacity
            onPress={() => setShowBalance(!showBalance)}
            style={styles.eyeButton}
            delayPressIn={200}
          >
            {showBalance ? (
              <Eye size={18} color="white" />
            ) : (
              <EyeOff size={18} color="white" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.balanceContainer}>
          <Text style={styles.currencySymbol}>
            {showBalance ? getCurrencySymbol() : ''}
          </Text>
          <Text style={styles.balance}>
            {showBalance ? formatBalance(balance) : '••••••'}
          </Text>
          <Text style={styles.currency}>
            {showBalance ? getCurrencyLabel() : ''}
          </Text>
        </View>

        {showUsdBalance && (
          <Text style={styles.portfolioNote}>
            Valeur totale de tous vos assets
          </Text>
        )}

        {/* ID Interne */}
        {internalId && (
          <View style={styles.internalIdContainer}>
            <View style={styles.internalIdContent}>
              <Hash size={12} color="rgba(255, 255, 255, 0.8)" />
              <Text style={styles.internalIdLabel}>ID Interne:</Text>
              <Text style={styles.internalIdValue}>{internalId}</Text>
            </View>
            <TouchableOpacity
              style={styles.copyInternalIdButton}
              onPress={onCopyInternalId}
              activeOpacity={0.7}
              delayPressIn={200}
            >
              <Copy size={12} color="rgba(255, 255, 255, 0.8)" />
            </TouchableOpacity>
          </View>
        )}

      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginBottom: 10,
  },
  gradient: {
    borderRadius: 16,
    padding: 12,
    minHeight: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  balanceLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  eyeButton: {
    padding: 2,
  },
  balanceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  currencySymbol: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginRight: 4,
  },
  balance: {
    color: 'white',
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginRight: 6,
  },
  currency: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
  },
  portfolioNote: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  internalIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    marginBottom: 6,
  },
  internalIdContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  internalIdLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontFamily: 'Inter-Medium',
  },
  internalIdValue: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    letterSpacing: 1,
  },
  copyInternalIdButton: {
    padding: 2,
  },
  addressContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  addressLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontFamily: 'Inter-Medium',
    textTransform: 'uppercase',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  internalId: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    letterSpacing: 2,
  },
  address: {
    color: 'white',
    fontSize: 13,
    fontFamily: 'Inter-Medium',
    flex: 1,
  },
});