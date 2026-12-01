import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import { useTheme } from '../../contexts/ThemeContext';

export default function StatCard({
  icon,
  value,
  label,
  unit,
  trend,
  accentColor,
  subtitle,
  style,
}) {
  const { colors, typography } = useTheme();
  const tone = accentColor || colors.primary;
  const trendUp = typeof trend === 'number' && trend > 0;
  const trendDown = typeof trend === 'number' && trend < 0;

  return (
    <Card variant="elevated" style={[styles.card, style]}>
      <View style={[styles.bar, { backgroundColor: tone }]} />
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={[styles.iconWrap, { backgroundColor: tone + '18', borderColor: tone + '35' }]}>
            <Ionicons name={icon} size={16} color={tone} />
          </View>
          {typeof trend === 'number' ? (
            <View style={styles.trend}>
              <Ionicons
                name={trendUp ? 'arrow-up' : trendDown ? 'arrow-down' : 'remove'}
                size={12}
                color={trendUp ? colors.success : trendDown ? colors.error : colors.textMuted}
              />
              <Text style={[typography.bodySmall, {
                color: trendUp ? colors.success : trendDown ? colors.error : colors.textMuted,
              }]}>
                {Math.abs(trend)}%
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[typography.monoStat, styles.value, { color: colors.text }]}>
          {value}{unit ? <Text style={[typography.labelMedium, { color: colors.textSecondary }]}> {unit}</Text> : null}
        </Text>
        <Text style={[typography.labelLarge, styles.label, { color: colors.text }]}>
          {label}
        </Text>
        {subtitle ? (
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  bar: {
    height: 3,
  },
  content: {
    padding: 16,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontWeight: '700',
  },
});
