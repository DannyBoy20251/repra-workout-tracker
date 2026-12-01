// src/contexts/SettingsContext.js
import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { shouldSendRestTimerNotifications as shouldSendRestTimerNotificationsHelper } from "../utils/notificationSettings";

const SETTINGS_KEY = "@app_settings";

const DEFAULT_SETTINGS = {
  weightUnit: "lbs", // 'lbs' or 'kg'
  measurementUnit: "in", // or 'cm'
  autoStartRestTimer: true,
  keepScreenAwake: true,
  darkMode: false, // Deprecated: use 'theme' instead
  theme: "dark", // 'light' | 'dark' | 'auto' - NEW: Modern theme preference
  soundNotifications: true,
  vibrationFeedback: true,
  trackWorkoutTime: true,
  defaultRestTime: 90, // seconds
  workoutReminders: false, // CHANGED: Default to false
  reminderTime: { hour: 8, minute: 0 }, // 8:00 AM default
  reminderDays: 1, // how many days ahead to remind (0 = same day, 1 = day before)
  notificationsEnabled: false, // CHANGED: Default to false
  restTimerNotifications: true, // Specific for rest timer notifications
  distanceUnit: "mi",
};

const SettingsContext = createContext();

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadSettings = async () => {
  try {
    const storedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
    if (storedSettings) {
      const parsed = JSON.parse(storedSettings);
      // REMOVED: Don't force override user's actual choices
      setSettings({ ...DEFAULT_SETTINGS, ...parsed });
    } else {
      // New install - use defaults (already false)
      setSettings(DEFAULT_SETTINGS);
    }
  } catch (err) {
    setSettings(DEFAULT_SETTINGS);
  } finally {
    setIsLoaded(true);
  }
};

  const updateSetting = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (err) {
      // Silently handle error - revert state if needed
      setSettings(settings);
    }
  };

  const updateSettings = async (newSettings) => {
    setSettings(newSettings);

    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (err) {
      // Silently handle error - revert state if needed
      setSettings(settings);
    }
  };

  const getDistanceUnit = () => settings.distanceUnit;

const convertDistance = (distance, fromUnit, toUnit) => {
  if (fromUnit === toUnit) return distance;
  
  const numericDistance = parseFloat(distance);
  if (isNaN(numericDistance)) return distance;
  
  if (fromUnit === "mi" && toUnit === "km") {
    return (numericDistance * 1.60934).toFixed(2);
  } else if (fromUnit === "km" && toUnit === "mi") {
    return (numericDistance * 0.621371).toFixed(2);
  }
  
  return distance;
};

  // Helper functions for common settings
  const getWeightUnit = () => settings.weightUnit;
  const getDefaultRestTime = () => settings.defaultRestTime;
  const shouldAutoStartRestTimer = () => settings.autoStartRestTimer;
  const shouldTrackWorkoutTime = () => settings.trackWorkoutTime !== false;
  const shouldKeepScreenAwake = () => settings.keepScreenAwake;
  const shouldPlaySounds = () => settings.soundNotifications;
  const shouldVibrate = () => settings.vibrationFeedback;
  
  // NEW: Rest timer notification setting
  const shouldSendRestTimerNotifications = () =>
    shouldSendRestTimerNotificationsHelper(settings);

  // Weight conversion helpers
  const convertWeight = (weight, fromUnit, toUnit) => {
    if (!weight || fromUnit === toUnit) return weight;

    const numWeight = parseFloat(weight);
    if (isNaN(numWeight)) return weight;

    if (fromUnit === "lbs" && toUnit === "kg") {
      return (numWeight * 0.453592).toFixed(1);
    } else if (fromUnit === "kg" && toUnit === "lbs") {
      return (numWeight * 2.20462).toFixed(1);
    }

    return weight;
  };

  const formatWeight = (weight) => {
    if (!weight) return "";
    return `${weight} ${settings.weightUnit}`;
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // Get theme preference
  const getTheme = () => settings.theme || 'dark';

  const value = {
  settings,
  isLoaded,
  updateSetting,
  updateSettings,
  // Helper functions
  getWeightUnit,
  getDistanceUnit,
  convertDistance,
  getDefaultRestTime,
  getTheme, // NEW: Theme preference getter
  shouldAutoStartRestTimer,
  shouldKeepScreenAwake,
  shouldPlaySounds,
  shouldVibrate,
  convertWeight,
  formatWeight,
  shouldTrackWorkoutTime,
  shouldSendRestTimerNotifications,
};

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};
