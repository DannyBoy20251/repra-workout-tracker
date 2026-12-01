// src/theme/shadows.js
// Shadow and Elevation System - MINIMAL (3 levels only)
// Athletic design: subtle shadows + visible borders for depth

import { Platform } from 'react-native';

// iOS shadow presets - REDUCED & SUBTLE
const iosShadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },

  // Elevation 1 - Resting cards, subtle depth
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,          // Increased from 0.05 for visibility
    shadowRadius: 3,              // Increased from 2
  },

  // Elevation 2 - Buttons, raised elements
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,          // Increased from 0.1
    shadowRadius: 6,              // Increased from 4
  },

  // Elevation 3 - Modals, major overlays only
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,          // Increased from 0.15
    shadowRadius: 12,             // Increased from 8
  },

  // REMOVED: xl and xxl (excessive elevation)
};

// Android elevation values - REDUCED
const androidElevations = {
  none: 0,
  sm: 2,     // Was 1
  md: 4,     // Was 3
  lg: 8,     // Was 6
  // REMOVED: xl (10) and xxl (16)
};

// Helper to get platform-specific shadow/elevation
export const getShadow = (level = 'none') => {
  if (Platform.OS === 'android') {
    return {
      elevation: androidElevations[level] || 0,
    };
  }

  return iosShadows[level] || iosShadows.none;
};

// Combined shadow object with both iOS and Android properties - ONLY 3 LEVELS
export const shadows = {
  none: {
    ...iosShadows.none,
    elevation: androidElevations.none,
  },
  sm: {
    ...iosShadows.sm,
    elevation: androidElevations.sm,
  },
  md: {
    ...iosShadows.md,
    elevation: androidElevations.md,
  },
  lg: {
    ...iosShadows.lg,
    elevation: androidElevations.lg,
  },
  // REMOVED: xl and xxl
};

// Card shadow presets for different states
export const cardShadows = {
  resting: shadows.sm,      // Cards at rest
  raised: shadows.md,       // Cards on hover/press (use sparingly)
  floating: shadows.lg,     // Modals only
};

// Modal/Dialog shadows - simplified
export const overlayShadows = {
  modal: shadows.lg,        // All modals use lg
  dialog: shadows.lg,       // Dialogs use lg
  bottomSheet: shadows.lg,  // Bottom sheets use lg (was xxl)
};

export const glassShadow = Platform.OS === 'android'
  ? { elevation: 16 }
  : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 20,
    };

// Helper function to create custom shadow
export const createShadow = (
  offsetHeight = 2,
  opacity = 0.1,
  radius = 4,
  color = '#000',
  elevation = 3
) => {
  if (Platform.OS === 'android') {
    return { elevation };
  }

  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: offsetHeight },
    shadowOpacity: opacity,
    shadowRadius: radius,
  };
};

// Dark mode border alternatives to shadows
// Athletic design: visible borders for grounded, tactical feel
export const darkModeBorders = {
  none: {
    borderWidth: 0,
    borderColor: 'transparent',
  },
  sm: {
    borderWidth: 1,
    borderColor: '#2A2A2A',    // Updated from #262626 (more visible)
  },
  md: {
    borderWidth: 1,
    borderColor: '#424242',    // Updated from #404040 (more visible)
  },
  lg: {
    borderWidth: 2,
    borderColor: '#424242',    // Updated from #404040 (more visible)
  },
};

// Helper to get appropriate depth styling based on theme
export const getDepthStyle = (level = 'sm', isDark = false) => {
  if (isDark) {
    return darkModeBorders[level] || darkModeBorders.sm;
  }
  return shadows[level] || shadows.sm;
};

export default shadows;
