import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Video as LucideIcon } from 'lucide-react-native';

interface ActionButtonProps {
  icon: LucideIcon;
  title: string;
  onPress: () => void;
  color: string;
}

export function ActionButton({ icon: Icon, title, onPress, color }: ActionButtonProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
      delayPressIn={200}
    >
      <Icon size={22} color={color} />
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 14,
    minWidth: 55,
    minHeight: 55,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 9,
    fontFamily: 'Inter-Medium',
    marginTop: 3,
  },
});