// src/theme.js - REPLACE YOUR ENTIRE EXISTING theme.js FILE WITH THIS

const colors = {
  // Clean, modern primary colors
  primary: "#6366F1",        // Elegant indigo - sophisticated and modern
  secondary: "#8B5CF6",      // Clean purple accent
  
  // Elegant dark backgrounds - warm and inviting, not harsh
  background: "#1A1A1A",     // Warm charcoal (not blue-tinted)
  card: "#262626",          // Subtle elevated surface
  surface: "#2D2D2D",       // Higher elevation for modals/overlays
  
  // Refined text hierarchy - perfect contrast without being harsh
  text: "#FAFAFA",          // Soft white, not harsh pure white
  textSecondary: "#D4D4D4",  // Clean light gray
  textMuted: "#A3A3A3",     // Elegant muted gray
  
  // Clean input styling
  inputBackground: "#262626", // Matches card for seamless look
  inputBorder: "#404040",     // Subtle but visible border
  inputText: "#FAFAFA",      // Clean text
  inputPlaceholder: "#737373", // Refined placeholder
  
  // Modal and overlay colors
  modalBackground: "#262626",
  modalOverlay: "rgba(0, 0, 0, 0.6)", // Clean dark overlay
  
  // Modern status colors - vibrant but refined
  success: "#22C55E",       // Clean green
  warning: "#F59E0B",       // Warm amber
  danger: "#EF4444",        // Clean red
  info: "#06B6D4",         // Fresh cyan
  
  // Minimal border system
  border: "#3F3F3F",        // Subtle separation
  divider: "#404040",       // Clean dividers
  
  // Elegant gradients - subtle and sophisticated
  gradients: {
    // Primary indigo gradient - modern and clean
    primary: ["#6366F1", "#4F46E5"],
    
    // Purple gradient - elegant
    secondary: ["#8B5CF6", "#7C3AED"],
    
    // Fresh success gradient
    success: ["#22C55E", "#16A34A"],
    
    // Warm accent gradient
    orange: ["#F97316", "#EA580C"],
    
    // Elegant purple-pink
    purple: ["#A855F7", "#9333EA"],
    
    // Clean teal gradient
    teal: ["#14B8A6", "#0D9488"],
    
    // Sophisticated rose
    rose: ["#F43F5E", "#E11D48"],
    
    // Minimal neutral gradient
    neutral: ["#525252", "#404040"],
  },
  
  // Additional elegant touches
  highlight: "#6366F1",     // Clean highlight color
  shadow: "rgba(0, 0, 0, 0.25)", // Soft shadows
  overlay: "rgba(0, 0, 0, 0.15)", // Subtle overlays
  
  // Status bar - clean and minimal
  statusBar: "light",
  
  // Elegant chart colors
  chartColors: [
    "#6366F1", "#22C55E", "#F59E0B", "#EF4444", 
    "#8B5CF6", "#06B6D4", "#F97316", "#A855F7"
  ],
};

export default colors;