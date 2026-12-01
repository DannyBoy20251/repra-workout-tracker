import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

export default function SegmentedControl({ options, value, onChange, style }) {
  const { colors, typography, radii } = useTheme();

  return (
    <View style={[styles.container, {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.full,
    }, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={[styles.segment, {
              backgroundColor: selected ? colors.primary : 'transparent',
              borderRadius: radii.full,
            }]}
            onPress={() => onChange(option.value)}
          >
            <Text style={[typography.labelLarge, {
              color: selected ? 'white' : colors.textSecondary,
              fontWeight: '700',
            }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});
