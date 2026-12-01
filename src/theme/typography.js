// src/theme/typography.js
// Modern & Minimalist Typography Scale
// Based on Material Design 3 typography system with fitness app optimizations

import { Platform } from 'react-native';

// Typography scale following Material Design 3 principles
export const typography = {
  // Display styles - Large, attention-grabbing headlines
  displayLarge: {
    fontSize: 57,
    lineHeight: 64,
    fontWeight: '400',
    letterSpacing: -0.25,
  },
  displayMedium: {
    fontSize: 45,
    lineHeight: 52,
    fontWeight: '400',
    letterSpacing: 0,
  },
  displaySmall: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '400',
    letterSpacing: 0,
  },

  // Headline styles - Section headers and important titles (BOLD for athletic feel)
  headlineLarge: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',        // Increased from 600 for more aggressive, confident look
    letterSpacing: -0.5,      // Tighter spacing for athletic aesthetic
  },
  headlineMedium: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '700',        // Increased from 600
    letterSpacing: -0.25,     // Tighter spacing
  },
  headlineSmall: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',        // Increased from 600
    letterSpacing: -0.25,     // Tighter spacing
  },

  // Title styles - Card titles, list headers
  titleLarge: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '500',
    letterSpacing: 0,
  },
  titleMedium: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    letterSpacing: 0.15,
  },
  titleSmall: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    letterSpacing: 0.1,
  },

  // Body text - Main content
  bodyLarge: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    letterSpacing: 0.5,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    letterSpacing: 0.25,
  },
  bodySmall: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    letterSpacing: 0.4,
  },

  // Label styles - Buttons, tabs, form labels
  labelLarge: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  labelMedium: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  labelSmall: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: 0.5,
  },

  // Caption - Small, auxiliary text
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    letterSpacing: 0.4,
  },

  // Overline - Small, uppercase labels
  overline: {
    fontSize: 10,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  // Monospace styles - For numerical displays (weights, reps, timer)
  // Uses system monospace fonts for zero bundle size and native feel
  monoLarge: {
    fontFamily: Platform.select({
      ios: 'Menlo-Regular',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '500',
    letterSpacing: 0,
  },
  monoMedium: {
    fontFamily: Platform.select({
      ios: 'Menlo-Regular',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    letterSpacing: 0,
  },
  monoSmall: {
    fontFamily: Platform.select({
      ios: 'Menlo-Regular',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    letterSpacing: 0,
  },

  // Display monospace - For large timer displays
  monoDisplay: {
    fontFamily: Platform.select({
      ios: 'Menlo-Regular',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '600',
    letterSpacing: -0.5,
  },

  monoStat: {
    fontFamily: Platform.select({
      ios: 'Menlo-Regular',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
};

// Font weights as constants for easy reference
export const fontWeights = {
  light: '300',
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

// Helper function to get typography style with custom color
export const getTypographyStyle = (variant, color) => {
  const baseStyle = typography[variant] || typography.bodyMedium;
  return color ? { ...baseStyle, color } : baseStyle;
};

// Helper function to merge typography with additional styles
export const mergeTypography = (variant, customStyles = {}) => {
  return {
    ...typography[variant],
    ...customStyles,
  };
};

export default typography;
