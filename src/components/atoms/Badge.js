import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

export default function Badge({ children, variant = 'ghost', color, style, textStyle }) {
  const { colors, typography, radii } = useTheme();
  const tone = color || colors.primary;

  const palette = {
    solid: {
      backgroundColor: tone,
      borderColor: tone,
      textColor: 'white',
    },
    outline: {
      backgroundColor: tone + '10',
      borderColor: tone,
      textColor: tone,
    },
    ghost: {
      backgroundColor: tone + '14',
      borderColor: 'transparent',
      textColor: tone,
    },
  }[variant];

  return (
    <View style={[styles.badge, {
      backgroundColor: palette.backgroundColor,
      borderColor: palette.borderColor,
      borderRadius: radii.full,
    }, style]}>
      <Text style={[typography.labelSmall, styles.text, { color: palette.textColor }, textStyle]}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
