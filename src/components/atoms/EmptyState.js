import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

export default function EmptyState({ icon = 'ellipse-outline', title, subtitle, action }) {
  const { colors, typography, radii } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, {
        backgroundColor: colors.surfaceElevated,
        borderColor: colors.border,
        borderRadius: radii.full,
      }]}>
        <Ionicons name={icon} size={28} color={colors.textMuted} />
      </View>
      <Text style={[typography.headlineSmall, styles.title, { color: colors.text }]}>{title}</Text>
      {subtitle ? (
        <Text style={[typography.bodyMedium, styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
});
