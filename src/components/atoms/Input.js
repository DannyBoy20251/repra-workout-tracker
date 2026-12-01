import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

export default function Input({
  label,
  icon,
  error,
  focusColor,
  style,
  inputStyle,
  ...props
}) {
  const { colors, typography, radii } = useTheme();
  const borderColor = error ? colors.error : focusColor || colors.inputBorder;

  return (
    <View style={style}>
      {label ? <Text style={[typography.labelMedium, styles.label, { color: colors.textMuted }]}>{label}</Text> : null}
      <View style={[styles.field, {
        backgroundColor: colors.inputBackground,
        borderColor,
        borderRadius: radii.md,
      }]}>
        {icon ? <Ionicons name={icon} size={16} color={colors.textSecondary} style={styles.icon} /> : null}
        <TextInput
          {...props}
          style={[typography.bodyLarge, styles.input, { color: colors.inputText }, inputStyle]}
          placeholderTextColor={colors.inputPlaceholder}
        />
      </View>
      {error ? <Text style={[typography.bodySmall, styles.error, { color: colors.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  field: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  error: {
    marginTop: 6,
  },
});
