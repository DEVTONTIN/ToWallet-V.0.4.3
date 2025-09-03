import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '@/contexts/ThemeContext';

interface DurationSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  minimumValue: number;
  maximumValue: number;
  step: number;
  formatLabel: (value: number) => string;
}

export function DurationSlider({
  value,
  onValueChange,
  minimumValue,
  maximumValue,
  step,
  formatLabel,
}: DurationSliderProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <Text style={[styles.label, { color: theme.colors.text }]}>
          {formatLabel(value)}
        </Text>
      </View>
      
      <View style={styles.sliderContainer}>
        <Slider
          style={styles.slider}
          minimumValue={minimumValue}
          maximumValue={maximumValue}
          value={value}
          onValueChange={onValueChange}
          step={step}
          minimumTrackTintColor={theme.colors.primary}
          maximumTrackTintColor={theme.colors.border}
          thumbStyle={[styles.thumb, { backgroundColor: theme.colors.primary }]}
        />
      </View>
      
      <View style={styles.rangeLabels}>
        <Text style={[styles.rangeLabel, { color: theme.colors.textSecondary }]}>
          {formatLabel(minimumValue)}
        </Text>
        <Text style={[styles.rangeLabel, { color: theme.colors.textSecondary }]}>
          {formatLabel(maximumValue)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 20,
  },
  labelContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  label: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  sliderContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  rangeLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
});