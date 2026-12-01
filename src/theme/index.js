// src/theme/index.js
// Main Theme Export - Modern & Minimalist Design System
// Provides backward compatibility with old theme.js while exposing new design tokens

import { darkColors, lightColors } from './colors';
import typography from './typography';
import spacing, { padding, margin, gap } from './spacing';
import shadows, { getShadow, getDepthStyle, darkModeBorders, glassShadow } from './shadows';
import radii, { borderWidths, componentBorderRadii } from './borders';

// Export all design tokens as named exports
export { darkColors, lightColors };
export { typography };
export { spacing, padding, margin, gap };
export { shadows, getShadow, getDepthStyle, darkModeBorders, glassShadow };
export { radii, borderWidths, componentBorderRadii };

// Default export: dark colors for backward compatibility
// This allows existing code to continue using: import colors from '../theme'
export default darkColors;

// Theme configuration object (for future use with ThemeProvider)
export const theme = {
  dark: {
    colors: darkColors,
    typography,
    spacing,
    padding,
    margin,
    gap,
    shadows,
    radii,
    borderWidths,
    isDark: true,
  },
  light: {
    colors: lightColors,
    typography,
    spacing,
    padding,
    margin,
    gap,
    shadows,
    radii,
    borderWidths,
    isDark: false,
  },
};

// Helper to get complete theme object based on mode
export const getTheme = (mode = 'dark') => {
  return theme[mode] || theme.dark;
};
