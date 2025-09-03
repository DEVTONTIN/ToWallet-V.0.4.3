import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { BlurView } from 'expo-blur';

interface SeedPhraseGridProps {
  words: string[];
  blurred?: boolean;
  onWordPress?: (word: string, index: number) => void;
}

export function SeedPhraseGrid({ words, blurred = false, onWordPress }: SeedPhraseGridProps) {
  const { theme } = useTheme();

  const renderWord = (word: string, index: number) => {
    const WordComponent = onWordPress ? TouchableOpacity : View;
    
    return (
      <WordComponent
        key={index}
        style={[
          styles.wordContainer,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }
        ]}
        onPress={() => onWordPress?.(word, index)}
        activeOpacity={onWordPress ? 0.7 : 1}
      >
        <Text style={[styles.wordNumber, { color: theme.colors.textSecondary }]}>
          {index + 1}
        </Text>
        <Text style={[styles.word, { color: theme.colors.text }]}>
          {word}
        </Text>
      </WordComponent>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {words.map(renderWord)}
      </View>
      
      {blurred && (
        <BlurView
          intensity={20}
          style={styles.blurOverlay}
        >
          <View style={styles.blurContent}>
            <Text style={[styles.blurText, { color: theme.colors.text }]}>
              Tap to reveal
            </Text>
          </View>
        </BlurView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginVertical: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  wordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    width: '48%',
    gap: 8,
  },
  wordNumber: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    minWidth: 20,
  },
  word: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blurContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  blurText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});