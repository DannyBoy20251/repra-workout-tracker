import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  withSpring,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const HEIGHTS = {
  sm: 32,
  md: 44,
  lg: 52,
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
  onPress,
}) {
  const { colors, typography, radii } = useTheme();
  const scale = useSharedValue(1);
  const height = HEIGHTS[size] || HEIGHTS.md;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const isDisabled = disabled || loading;

  const palette = useMemo(() => {
    switch (variant) {
      case 'secondary':
        return {
          container: {
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1,
          },
          text: colors.primary,
          icon: colors.primary,
        };
      case 'ghost':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
            borderWidth: 0,
          },
          text: colors.primary,
          icon: colors.primary,
        };
      case 'destructive':
        return {
          container: {
            backgroundColor: colors.error + '12',
            borderColor: colors.error,
            borderWidth: 1,
          },
          text: colors.error,
          icon: colors.error,
        };
      default:
        return {
          gradient: colors.gradients.primary,
          container: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
            borderWidth: 1,
          },
          text: 'white',
          icon: 'white',
        };
    }
  }, [colors, variant]);

  const animateScale = (toValue) => {
    scale.value = withSpring(toValue, { damping: 18, stiffness: 320, mass: 0.8 });
  };

  const handlePress = async (event) => {
    if (isDisabled) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(event);
  };

  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={16} color={palette.icon} /> : null}
          <Text style={[typography.labelLarge, styles.text, { color: palette.text }, textStyle]}>
            {children}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        onPressIn={() => animateScale(0.97)}
        onPressOut={() => animateScale(1)}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.button,
          {
            height,
            borderRadius: radii.md,
            opacity: isDisabled ? 0.55 : pressed ? 0.95 : 1,
          },
          palette.container,
          style,
        ]}
      >
        {variant === 'primary' ? (
          <LinearGradient
            colors={palette.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: radii.md }]}
          />
        ) : null}
        {content}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 88,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontWeight: '700',
  },
});
