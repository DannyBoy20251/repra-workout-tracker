import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  withSpring,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useTheme } from '../../contexts/ThemeContext';

const SPRING_CONFIG = {
  damping: 18,
  stiffness: 320,
  mass: 0.8,
};

export default function Card({
  children,
  variant = 'default',
  accentColor,
  pressable = false,
  onPress,
  style,
  contentStyle,
}) {
  const { colors, radii } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const palette = {
    default: {
      backgroundColor: colors.card,
      borderColor: colors.border,
    },
    elevated: {
      backgroundColor: colors.surface,
      borderColor: colors.borderStrong,
    },
    accent: {
      backgroundColor: colors.card,
      borderColor: colors.border,
    },
  }[variant] || {
    backgroundColor: colors.card,
    borderColor: colors.border,
  };

  const body = (
    <View style={[styles.inner, contentStyle]}>
      {variant === 'accent' ? (
        <View
          style={[
            styles.accent,
            {
              backgroundColor: accentColor || colors.primary,
              borderTopLeftRadius: radii.lg,
              borderBottomLeftRadius: radii.lg,
            },
          ]}
        />
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );

  const wrapperStyle = [
    styles.card,
    {
      backgroundColor: palette.backgroundColor,
      borderColor: palette.borderColor,
      borderRadius: radii.lg,
    },
    style,
  ];

  if (!pressable) {
    return <View style={wrapperStyle}>{body}</View>;
  }

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.97, SPRING_CONFIG); }}
        onPressOut={() => { scale.value = withSpring(1, SPRING_CONFIG); }}
        style={wrapperStyle}
      >
        {body}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  inner: {
    flexDirection: 'row',
  },
  accent: {
    width: 3,
  },
  content: {
    flex: 1,
  },
});
