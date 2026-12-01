// src/theme/borders.js
// Border Radii and Width System
// Athletic design: Sharper corners for tactical, performance-focused aesthetic

// Border radius scale - REDUCED for sharper look
export const radii = {
  // No rounding
  none: 0,

  // Small - 2px - Small elements, chips (was 4px)
  sm: 2,

  // Medium - 6px - Buttons, inputs (was 8px)
  md: 6,

  // Large - 8px - Cards (was 12px)
  lg: 8,

  // Extra large - 12px - Modals, dialogs (was 16px)
  xl: 12,

  // Extra extra large - 16px - Special cards (was 24px)
  xxl: 16,

  // Fully rounded - Pills, badges (unchanged)
  full: 9999,
};

// Border width scale
export const borderWidths = {
  none: 0,
  hairline: 0.5,
  thin: 1,
  medium: 2,
  thick: 3,
};

// Common border radius presets for different components
export const componentBorderRadii = {
  button: radii.md,        // 6px (was 8px) - sharper
  input: radii.md,         // 6px (was 8px) - sharper
  card: radii.lg,          // 8px (was 12px) - sharper
  modal: radii.xl,         // 12px (was 16px) - sharper
  chip: radii.md,          // 6px (was 8px) - sharper
  badge: radii.full,       // Fully rounded
  pill: radii.full,        // Fully rounded
  avatar: radii.full,      // Fully rounded
  image: radii.lg,         // 8px (was 12px) - sharper
  bottomSheet: {
    top: radii.xl,         // 12px on top corners (was 16px)
    bottom: 0,             // Square on bottom
  },
};

// Helper function to create border style
export const createBorder = (width = 1, color = '#E5E7EB', radius = 0) => ({
  borderWidth: width,
  borderColor: color,
  borderRadius: radius,
});

// Helper function to create rounded corners (only specific corners)
export const createRoundedCorners = (corners = {}) => {
  const style = {};

  if (corners.topLeft !== undefined) {
    style.borderTopLeftRadius = corners.topLeft;
  }
  if (corners.topRight !== undefined) {
    style.borderTopRightRadius = corners.topRight;
  }
  if (corners.bottomLeft !== undefined) {
    style.borderBottomLeftRadius = corners.bottomLeft;
  }
  if (corners.bottomRight !== undefined) {
    style.borderBottomRightRadius = corners.bottomRight;
  }

  return style;
};

// Preset rounded corner combinations
export const roundedCornerPresets = {
  topOnly: (radius = radii.lg) => createRoundedCorners({
    topLeft: radius,
    topRight: radius,
    bottomLeft: 0,
    bottomRight: 0,
  }),
  bottomOnly: (radius = radii.lg) => createRoundedCorners({
    topLeft: 0,
    topRight: 0,
    bottomLeft: radius,
    bottomRight: radius,
  }),
  leftOnly: (radius = radii.lg) => createRoundedCorners({
    topLeft: radius,
    topRight: 0,
    bottomLeft: radius,
    bottomRight: 0,
  }),
  rightOnly: (radius = radii.lg) => createRoundedCorners({
    topLeft: 0,
    topRight: radius,
    bottomLeft: 0,
    bottomRight: radius,
  }),
};

export default radii;
