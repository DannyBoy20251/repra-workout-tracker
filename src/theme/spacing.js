// src/theme/spacing.js
// Consistent Spacing System (8px base unit)
// Modern & Minimalist approach with generous whitespace

// Base spacing unit (8px)
const BASE_UNIT = 8;

// Spacing scale
export const spacing = {
  // Extra small - 4px (0.5 * base)
  xs: BASE_UNIT * 0.5,    // 4

  // Small - 8px (1 * base)
  sm: BASE_UNIT,          // 8

  // Medium - 16px (2 * base) - Most common spacing
  md: BASE_UNIT * 2,      // 16

  // Large - 24px (3 * base) - Card padding, generous spacing
  lg: BASE_UNIT * 3,      // 24

  // Extra large - 32px (4 * base) - Section spacing
  xl: BASE_UNIT * 4,      // 32

  // Extra extra large - 48px (6 * base) - Major section breaks
  xxl: BASE_UNIT * 6,     // 48

  // Huge - 64px (8 * base) - Hero spacing
  xxxl: BASE_UNIT * 8,    // 64

  // Tight card padding for denser secondary surfaces
  tightCard: BASE_UNIT * 1.5, // 12
};

// Padding presets for common use cases
export const padding = {
  // Screen/container padding
  screen: spacing.lg,      // 24px

  // Card padding
  card: spacing.lg,        // 24px

  // List item padding
  listItem: spacing.md,    // 16px

  // Button padding (vertical, horizontal)
  button: {
    vertical: spacing.sm + spacing.xs,    // 12px
    horizontal: spacing.lg,               // 24px
  },

  // Input padding
  input: {
    vertical: spacing.sm + spacing.xs,    // 12px
    horizontal: spacing.md,               // 16px
  },

  // Modal/Dialog padding
  modal: spacing.lg,       // 24px

  // Section padding
  section: {
    vertical: spacing.xl,  // 32px
    horizontal: spacing.lg, // 24px
  },
};

// Margin presets for common use cases
export const margin = {
  // Between sections
  section: spacing.xl,     // 32px

  // Between cards/items
  card: spacing.lg,        // 24px

  // Between elements
  element: spacing.md,     // 16px

  // Between inline elements
  inline: spacing.sm,      // 8px

  // Micro spacing (icons, badges)
  micro: spacing.xs,       // 4px
};

// Gap spacing for flexbox/grid layouts
export const gap = {
  xs: spacing.xs,          // 4px
  sm: spacing.sm,          // 8px
  md: spacing.md,          // 16px
  lg: spacing.lg,          // 24px
  xl: spacing.xl,          // 32px
};

// Helper functions
export const getSpacing = (multiplier) => BASE_UNIT * multiplier;

// Commonly used spacing values
export const commonSpacing = {
  none: 0,
  hairline: 1,
  tiny: 2,
  ...spacing,
};

export default spacing;
