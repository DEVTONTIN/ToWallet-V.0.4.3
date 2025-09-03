import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Video as LucideIcon } from 'lucide-react-native';

interface AuthOptionProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
  primary?: boolean;
}

export function AuthOption({ icon: Icon, title, subtitle, onPress, primary = false }: AuthOptionProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: primary ? theme.colors.primary : theme.colors.surface,
          borderColor: primary ? theme.colors.primary : theme.colors.border,
        }
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Icon size={22} color={primary ? 'white' : theme.colors.primary} />
      </View>

      <View style={styles.content}>
        <Text style={[
          styles.title,
          { color: primary ? 'white' : theme.colors.text }
        ]}>
          {title}
        </Text>
        <Text style={[
          styles.subtitle,
          { color: primary ? 'rgba(255, 255, 255, 0.8)' : theme.colors.textSecondary }
        ]}>
          {subtitle}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconContainer: {
    marginRight: 14,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
});