import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

export default function SectionHeader({ title, action }) {
  const { colors, typography } = useTheme();

  return (
    <View style={styles.row}>
      <Text style={[typography.overline, styles.title, { color: colors.textMuted }]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontWeight: '700',
  },
});
