// src/contexts/ThemeContext.js
// Theme Management Context - Light/Dark/Auto Mode Support
// Integrates with React Native Paper and provides design tokens

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useColorScheme, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import {
  darkColors,
  lightColors,
  typography,
  spacing,
  padding,
  margin,
  gap,
  shadows,
  radii,
  borderWidths,
  getDepthStyle,
} from '../theme';

const THEME_PREFERENCE_KEY = '@theme_preference';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  // Theme preference: 'light' | 'dark' | 'auto'
  const [themePreference, setThemePreference] = useState('dark'); // Default to dark

  // System color scheme (for auto mode)
  const systemColorScheme = useColorScheme();

  // Actual theme mode (resolved from preference and system)
  const themeMode = useMemo(() => {
    if (themePreference === 'auto') {
      return systemColorScheme || 'dark';
    }
    return themePreference;
  }, [themePreference, systemColorScheme]);

  const isDark = themeMode === 'dark';

  // Load theme preference from AsyncStorage on mount
  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const savedPreference = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);
        if (savedPreference && ['light', 'dark', 'auto'].includes(savedPreference)) {
          setThemePreference(savedPreference);
        }
      } catch (error) {
        console.error('Failed to load theme preference:', error);
      }
    };

    loadThemePreference();
  }, []);

  // Save theme preference when it changes
  const updateThemePreference = async (newPreference) => {
    try {
      await AsyncStorage.setItem(THEME_PREFERENCE_KEY, newPreference);
      setThemePreference(newPreference);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  // Get current colors based on theme mode
  const colors = isDark ? darkColors : lightColors;

  // Create React Native Paper theme
  // Using minimal customization to avoid configuration errors
  const paperTheme = useMemo(() => {
    return isDark ? MD3DarkTheme : MD3LightTheme;
  }, [isDark]);

  // Create Navigation theme
  const navigationTheme = useMemo(() => {
    const fontFamily = Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    });

    return {
      dark: isDark,
      colors: {
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.error,
      },
      fonts: {
        regular: { fontFamily, fontWeight: '400' },
        medium: { fontFamily, fontWeight: '600' },
        bold: { fontFamily, fontWeight: '700' },
        heavy: { fontFamily, fontWeight: '800' },
      },
    };
  }, [colors, isDark]);

  // Complete theme object with all design tokens
  const theme = useMemo(() => {
    return {
      // Colors
      colors,

      // Design tokens
      typography,
      spacing,
      padding,
      margin,
      gap,
      shadows,
      radii,
      borderWidths,

      // Theme state
      isDark,
      isLight: !isDark,
      mode: themeMode,
      preference: themePreference,

      // Paper theme for React Native Paper components
      paperTheme,

      // Navigation theme for React Navigation
      navigationTheme,

      // Helper functions
      getDepthStyle: (level) => getDepthStyle(level, isDark),
    };
  }, [colors, isDark, themeMode, themePreference, paperTheme, navigationTheme]);

  const value = {
    // Theme object
    theme,

    // Quick access to commonly used properties
    colors,
    typography,
    spacing,
    padding,
    margin,
    gap,
    shadows,
    radii,

    // Theme state
    isDark,
    isLight: !isDark,
    themeMode,
    themePreference,

    // Theme management functions
    setTheme: updateThemePreference,
    toggleTheme: () => {
      const newTheme = themeMode === 'dark' ? 'light' : 'dark';
      updateThemePreference(newTheme);
    },

    // Paper theme
    paperTheme,

    // Navigation theme
    navigationTheme,

    // Helper functions
    getDepthStyle: (level) => getDepthStyle(level, isDark),
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

// Convenience hook to get just colors (most common use case)
export const useThemeColors = () => {
  const { colors } = useTheme();
  return colors;
};

// Convenience hook to check if dark mode
export const useIsDark = () => {
  const { isDark } = useTheme();
  return isDark;
};
