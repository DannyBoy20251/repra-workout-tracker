// src/theme/colors.js
// Athletic Design - Performance-Focused with Subtle Red Accents

export const darkColors = {
  // Primary brand colors - SUBTLE red accent (use sparingly!)
  primary: '#C62828',           // Deep athletic red - ONLY for important CTAs
  primaryLight: '#E53935',      // Hover on red buttons
  primaryDark: '#8E0000',       // Pressed red buttons

  // Neutral interactive colors (use these for most UI)
  interactive: '#E5E5E5',       // Light gray for most interactive elements
  interactiveHover: '#F5F5F5',  // Hover state
  interactiveActive: '#D4D4D4', // Active/pressed state

  secondary: '#9CA3AF',         // Neutral gray for secondary actions
  secondaryLight: '#D1D5DB',    // Lighter gray
  secondaryDark: '#6B7280',     // Darker gray

  // Backgrounds - near black, neutral tones (athletic and grounded)
  background: '#0A0A0A',        // Near black (deepest)
  backgroundElevated: '#151515', // Subtle elevation
  card: '#1C1C1C',              // Card surfaces
  surface: '#212121',           // Modal/overlay surfaces
  surfaceElevated: '#262626',   // Elevated modals

  // Text hierarchy - high contrast for dark mode
  text: '#F5F5F5',              // Primary text (soft white)
  textSecondary: '#A8A8A8',     // Secondary text (medium gray)
  textMuted: '#757575',         // Muted text (darker gray)
  textDisabled: '#4A4A4A',      // Disabled state

  // Input styling
  inputBackground: '#1C1C1C',   // Matches card for seamless look
  inputBorder: '#3A3A3A',       // Subtle but visible border
  inputBorderFocused: '#C62828', // Athletic red when focused
  inputText: '#F5F5F5',         // Clean text
  inputPlaceholder: '#757575',  // Muted placeholder

  // Semantic colors - athletic and clear
  success: '#2E7D32',           // Forest green
  successLight: '#43A047',      // Lighter green
  successDark: '#1B5E20',       // Darker forest green

  warning: '#F57C00',           // Deep orange
  warningLight: '#FB8C00',      // Lighter orange
  warningDark: '#E65100',       // Darker orange

  error: '#C62828',             // Athletic red (matches primary for consistency)
  errorLight: '#E53935',        // Lighter red
  errorDark: '#8E0000',         // Dark maroon

  info: '#0277BD',              // Steel blue
  infoLight: '#039BE5',         // Lighter blue
  infoDark: '#01579B',          // Darker blue

  // Borders & dividers - sharper definition
  border: '#2A2A2A',            // Subtle separation
  borderStrong: '#424242',      // More prominent borders
  divider: '#3A3A3A',           // Clean dividers

  // Overlays - increased opacity (more opaque)
  overlay: 'rgba(0, 0, 0, 0.85)', // Modal overlays
  scrim: 'rgba(0, 0, 0, 0.75)',   // Bottom sheet scrims
  backdrop: 'rgba(0, 0, 0, 0.80)', // Dialog backdrops

  // Shadow color for dark mode
  shadow: 'rgba(0, 0, 0, 0.6)',

  // Additional UI colors - OPAQUE, not translucent
  highlight: '#C62828',         // Athletic red highlight
  selectedBackground: '#2A0F0F', // Opaque dark red tint
  hoverBackground: '#1F1F1F',    // Opaque gray
  activeBackground: '#242424',   // Opaque lighter gray
  focusRing: '#C62828',          // Solid red border for focus

  // Gradients - MINIMAL (only timer banner uses primary gradient)
  gradients: {
    primary: ['#C62828', '#8E0000'],     // Red to maroon (timer banner only)
    success: ['#2E7D32', '#1B5E20'],     // Forest green
    neutral: ['#424242', '#2A2A2A'],     // Neutral gray (rarely used)
  },

  // Chart colors - NO PURPLE, athletic palette
  chartColors: [
    '#C62828',    // Primary red
    '#2E7D32',    // Success green
    '#F57C00',    // Warning orange
    '#0277BD',    // Info blue
    '#D84315',    // Burnt orange
    '#558B2F',    // Light green
    '#EF6C00',    // Deep orange
    '#0288D1',    // Light blue
  ],

  measurementColors: {
    weight: '#0277BD',
    body_fat: '#F57C00',
    chest: '#C62828',
    waist: '#2E7D32',
    shoulders: '#D84315',
    arms: '#EF6C00',
    forearms: '#558B2F',
    thighs: '#0288D1',
    calves: '#F57C00',
    neck: '#A8A8A8',
    hips: '#2E7D32',
  },

  planColors: [
    '#C62828', '#2E7D32', '#0277BD', '#F57C00',
    '#D84315', '#558B2F', '#0288D1', '#EF6C00',
    '#424242', '#616161', '#1565C0', '#6A1520',
  ],

  // Temporary compatibility aliases while screens migrate off legacy tokens.
  danger: '#C62828',
  modalBackground: '#1C1C1C',
  modalOverlay: 'rgba(0, 0, 0, 0.85)',
};

export const lightColors = {
  // Primary brand colors - SUBTLE red accent (use sparingly!)
  primary: '#C62828',           // Deep athletic red - ONLY for important CTAs
  primaryLight: '#EF5350',      // Lighter red for light mode
  primaryDark: '#B71C1C',       // Darker red

  // Neutral interactive colors (use these for most UI)
  interactive: '#404040',       // Dark gray for most interactive elements
  interactiveHover: '#2A2A2A',  // Hover state
  interactiveActive: '#1A1A1A', // Active/pressed state

  secondary: '#6B7280',         // Neutral gray for secondary actions
  secondaryLight: '#9CA3AF',    // Lighter gray
  secondaryDark: '#4B5563',     // Darker gray

  // Backgrounds - clean whites
  background: '#FFFFFF',        // Pure white
  backgroundElevated: '#FAFAFA', // Slightly off-white
  card: '#FFFFFF',              // White cards
  surface: '#F5F5F5',           // Light gray surfaces
  surfaceElevated: '#EEEEEE',   // Elevated surfaces

  // Text hierarchy - high contrast for light mode
  text: '#0F0F0F',              // Near black (primary text)
  textSecondary: '#616161',     // Medium gray (secondary text)
  textMuted: '#9E9E9E',         // Light gray (muted text)
  textDisabled: '#BDBDBD',      // Very light gray (disabled)

  // Input styling
  inputBackground: '#FFFFFF',   // White background
  inputBorder: '#D0D0D0',       // Light gray border
  inputBorderFocused: '#C62828', // Athletic red when focused
  inputText: '#0F0F0F',         // Dark text
  inputPlaceholder: '#9E9E9E',  // Gray placeholder

  // Semantic colors - athletic and clear
  success: '#2E7D32',           // Forest green
  successLight: '#66BB6A',      // Very light green
  successDark: '#1B5E20',       // Darker forest green

  warning: '#F57C00',           // Deep orange
  warningLight: '#FFA726',      // Very light orange
  warningDark: '#E65100',       // Darker orange

  error: '#C62828',             // Athletic red (matches primary)
  errorLight: '#EF5350',        // Lighter red
  errorDark: '#B71C1C',         // Darker red

  info: '#0277BD',              // Steel blue
  infoLight: '#4FC3F7',         // Very light blue
  infoDark: '#01579B',          // Darker blue

  // Borders & dividers
  border: '#E0E0E0',            // Light gray borders
  borderStrong: '#BDBDBD',      // More prominent borders
  divider: '#F0F0F0',           // Very light dividers

  // Overlays - higher opacity
  overlay: 'rgba(0, 0, 0, 0.75)',      // Modal overlays
  scrim: 'rgba(0, 0, 0, 0.55)',        // Bottom sheet scrims
  backdrop: 'rgba(0, 0, 0, 0.65)',     // Dialog backdrops

  // Shadow color for light mode
  shadow: 'rgba(0, 0, 0, 0.15)',

  // Additional UI colors - OPAQUE
  highlight: '#C62828',         // Athletic red highlight
  selectedBackground: '#FFEBEE', // Very light red (opaque)
  hoverBackground: '#F9F9F9',    // Opaque light gray
  activeBackground: '#F0F0F0',   // Opaque gray
  focusRing: '#C62828',          // Solid red border for focus

  // Gradients - MINIMAL (same as dark mode)
  gradients: {
    primary: ['#C62828', '#8E0000'],     // Red to maroon
    success: ['#2E7D32', '#1B5E20'],     // Forest green
    neutral: ['#E0E0E0', '#BDBDBD'],     // Neutral gray
  },

  // Chart colors - NO PURPLE (same as dark mode)
  chartColors: [
    '#C62828',    // Primary red
    '#2E7D32',    // Success green
    '#F57C00',    // Warning orange
    '#0277BD',    // Info blue
    '#D84315',    // Burnt orange
    '#558B2F',    // Light green
    '#EF6C00',    // Deep orange
    '#0288D1',    // Light blue
  ],

  measurementColors: {
    weight: '#0277BD',
    body_fat: '#F57C00',
    chest: '#C62828',
    waist: '#2E7D32',
    shoulders: '#D84315',
    arms: '#EF6C00',
    forearms: '#558B2F',
    thighs: '#0288D1',
    calves: '#F57C00',
    neck: '#616161',
    hips: '#2E7D32',
  },

  planColors: [
    '#C62828', '#2E7D32', '#0277BD', '#F57C00',
    '#D84315', '#558B2F', '#0288D1', '#EF6C00',
    '#616161', '#8A8A8A', '#1565C0', '#8E0000',
  ],

  // Temporary compatibility aliases while screens migrate off legacy tokens.
  danger: '#C62828',
  modalBackground: '#FFFFFF',
  modalOverlay: 'rgba(0, 0, 0, 0.75)',
};

// Export both palettes
export default {
  dark: darkColors,
  light: lightColors,
};
