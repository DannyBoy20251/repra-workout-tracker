import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

export default function ModalSheetHeader({ title, subtitle, onClose, rightAction }) {
  const { colors, typography, radii } = useTheme();

  return (
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      <View style={styles.textWrap}>
        <Text style={[typography.titleLarge, styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      <View style={styles.actions}>
        {rightAction}
        {onClose ? (
          <TouchableOpacity
            onPress={onClose}
            style={[styles.close, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.full }]}
          >
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  textWrap: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  close: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
