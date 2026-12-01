// src/screens/SettingsScreen.js - FULLY UPDATED VERSION
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSettings } from "../contexts/SettingsContext";
import { useTheme } from "../contexts/ThemeContext";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Platform } from "react-native";
import { NotificationService } from "../services/NotificationService";
import * as Notifications from "expo-notifications";
import { TrashService } from "../services/TrashService";
import { useNavigation, useFocusEffect } from "@react-navigation/native"; // FIXED: Added useFocusEffect import
import { buildExportPayload, mergeImportedSettings } from "../utils/backup";

const restTimeOptions = [
  { label: "30 seconds", value: 30 },
  { label: "60 seconds", value: 60 },
  { label: "90 seconds", value: 90 },
  { label: "2 minutes", value: 120 },
  { label: "3 minutes", value: 180 },
  { label: "5 minutes", value: 300 },
];

export default function SettingsScreen() {
  const navigation = useNavigation(); // FIXED: Moved inside component
  const { settings, updateSetting, updateSettings } = useSettings();
  const { colors, typography, themePreference, setTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, typography), [colors, typography]);
  const [showClearDataModal, setShowClearDataModal] = useState(false);
  const [showRestTimeModal, setShowRestTimeModal] = useState(false);

  // NEW NOTIFICATION STATES
  const [showReminderTimeModal, setShowReminderTimeModal] = useState(false);
  const [tempReminderTime, setTempReminderTime] = useState(
    settings.reminderTime
  );
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);

  // New modal states for import functionality
  const [showImportConfirmModal, setShowImportConfirmModal] = useState(false);
  const [showImportSuccessModal, setShowImportSuccessModal] = useState(false);
  const [showImportErrorModal, setShowImportErrorModal] = useState(false);
  const [importErrorMessage, setImportErrorMessage] = useState("");
  const [importedData, setImportedData] = useState(null);
  const [trashCount, setTrashCount] = useState({ plans: 0, workouts: 0, total: 0 });

  
  // Load notification permission status on mount
  useEffect(() => {
    checkNotificationPermissions();
    loadTrashCount();
  }, []);

  // FIXED: Proper useFocusEffect to refresh trash count when returning from Trash screen
  useFocusEffect(
    useCallback(() => {
      loadTrashCount();
    }, [])
  );

  const handleOpenTrash = () => {
    navigation.navigate('Trash');
  };

  const loadTrashCount = async () => {
    const count = await TrashService.getTrashCount();
    setTrashCount(count);
  };

  const checkNotificationPermissions = async () => {
  // Don't automatically change settings based on permissions
  // This function should only be used for checking, not auto-updating
};

const clearStorageForTesting = async () => {
  try {
    await AsyncStorage.removeItem("@app_settings");
    console.log("Settings cleared from storage");
    // Force reload the app or navigate away and back
  } catch (error) {
    console.log("Error clearing settings:", error);
  }
};

// Add this function to see what's actually stored
const debugStoredSettings = async () => {
  try {
    const stored = await AsyncStorage.getItem("@app_settings");
    console.log("Current stored settings:", stored);
    if (stored) {
      console.log("Parsed stored settings:", JSON.parse(stored));
    }
  } catch (error) {
    console.log("Error reading settings:", error);
  }
};

  const showCenteredAlert = (
    title,
    message,
    buttons = [{ text: "OK", style: "default" }]
  ) => {
    Alert.alert(title, message, buttons, {
      cancelable: true,
      userInterfaceStyle: "light",
    });
  };

  const handleClearAllData = () => {
    setShowClearDataModal(true);
  };

  const confirmClearData = async () => {
    try {
      const keysToRemove = [
        "@workout_plans",
        "@current_plan_id",
        "@workout_history",
        "@interaction_count",
        "@body_measurements",
        "@measurement_data",
      ];

      await AsyncStorage.multiRemove(keysToRemove);

      // Also cancel all notifications when clearing data
      await NotificationService.cancelAllNotifications();

      setShowClearDataModal(false);
      showCenteredAlert("Success", "All workout data has been cleared");
    } catch (err) {
      showCenteredAlert("Error", "Failed to clear data");
    }
  };

  // ... [rest of your existing functions - keeping them as they are] ...

  const handleResetToDefaults = () => {
    showCenteredAlert(
      "Reset Settings",
      "Are you sure you want to reset all settings to their default values?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            const defaultSettings = {
              weightUnit: "lb",
              measurementUnit: "in",
              autoStartRestTimer: true,
              keepScreenAwake: true,
              darkMode: false,
              soundNotifications: true,
              vibrationFeedback: true,
              trackWorkoutTime: true,
              defaultRestTime: 90,
              workoutReminders: false,
              reminderTime: { hour: 8, minute: 0 },
              reminderDays: 0,
              notificationsEnabled: false,
              restTimerNotifications: true,
            };

            await NotificationService.cancelAllNotifications();
            await updateSettings(defaultSettings);
          },
        },
      ]
    );
  };

  // NEW NOTIFICATION HANDLERS
  const handleNotificationPermissionToggle = async (enabled) => {
  if (enabled) {
    // User wants to ENABLE notifications
    setIsRequestingPermissions(true);
    const granted = await NotificationService.requestPermissions();
    setIsRequestingPermissions(false);

    if (granted) {
      // Update BOTH settings atomically
      const newSettings = {
        ...settings,
        notificationsEnabled: true,
        // Don't auto-enable workout reminders, let user choose
      };
      await updateSettings(newSettings);

      showCenteredAlert(
        "Notifications Enabled",
        "You can now receive workout reminders and rest timer notifications!"
      );
    } else {
      // Permission denied, keep the setting off
      await updateSetting("notificationsEnabled", false);
      showCenteredAlert(
        "Permission Required",
        "Please enable notifications in your device settings to receive workout reminders."
      );
    }
  } else {
    // User wants to DISABLE notifications - update BOTH settings atomically
    const newSettings = {
      ...settings,
      notificationsEnabled: false,
      workoutReminders: false,
    };
    await updateSettings(newSettings);

    console.log("Notifications disabled, cancelling all reminders...");
    await NotificationService.cancelAllNotifications();
  }
};

  const handleWorkoutRemindersToggle = async (enabled) => {
    if (enabled && !settings.notificationsEnabled) {
      showCenteredAlert(
        "Notifications Required",
        "Please enable notifications first to receive workout reminders."
      );
      return;
    }

    await updateSetting("workoutReminders", enabled);

    if (enabled) {
      console.log("Workout reminders enabled, scheduling notifications...");
      const scheduled = await NotificationService.rescheduleAllReminders();

      if (scheduled.length > 0) {
        showCenteredAlert(
          "Reminders Scheduled",
          `Successfully scheduled ${scheduled.length} workout reminders for the next 30 days.`
        );
      } else {
        showCenteredAlert(
          "No Workouts Found",
          "No scheduled workouts found. Make sure you have an active workout plan with scheduled days."
        );
      }
    } else {
      console.log("Workout reminders disabled, cancelling notifications...");
      await NotificationService.cancelAllWorkoutReminders();
    }
  };

  const handleReminderTimeChange = async (event, selectedTime) => {
    if (Platform.OS === "android") {
      setShowReminderTimeModal(false);
      if (event.type === "set" && selectedTime) {
        const newTime = {
          hour: selectedTime.getHours(),
          minute: selectedTime.getMinutes(),
        };
        await updateSetting("reminderTime", newTime);

        if (settings.workoutReminders && settings.notificationsEnabled) {
          console.log("Reminder time changed, rescheduling notifications...");
          await NotificationService.updateRemindersForSettingsChange();
        }
      }
    } else {
      if (selectedTime) {
        setTempReminderTime({
          hour: selectedTime.getHours(),
          minute: selectedTime.getMinutes(),
        });
      }
    }
  };

  const handleReminderDaysChange = async (newReminderDays) => {
    await updateSetting("reminderDays", newReminderDays);

    if (settings.workoutReminders && settings.notificationsEnabled) {
      console.log("Reminder days changed, rescheduling notifications...");
      await NotificationService.updateRemindersForSettingsChange();
    }
  };

  const confirmReminderTime = async () => {
    await updateSetting("reminderTime", tempReminderTime);
    setShowReminderTimeModal(false);

    if (settings.workoutReminders && settings.notificationsEnabled) {
      console.log("Reminder time changed, rescheduling notifications...");
      await NotificationService.updateRemindersForSettingsChange();
    }
  };

  const formatTime = (timeObj) => {
    const hour =
      timeObj.hour === 0
        ? 12
        : timeObj.hour > 12
        ? timeObj.hour - 12
        : timeObj.hour;
    const minute = timeObj.minute.toString().padStart(2, "0");
    const ampm = timeObj.hour >= 12 ? "PM" : "AM";
    return `${hour}:${minute} ${ampm}`;
  };

  const exportData = async () => {
  try {
    const allData = {};

    const keysToExport = [
      "@workout_plans",
      "@current_plan_id", 
      "@workout_history",
      "@app_settings",
      "@body_measurements",
      "@measurement_data",
    ];

    for (const key of keysToExport) {
      const data = await AsyncStorage.getItem(key);
      if (data) {
        allData[key] = JSON.parse(data);
      }
    }

    const exportPayload = buildExportPayload(allData);

    const exportDataString = JSON.stringify(exportPayload, null, 2);
    const fileName = `workout_backup_${
      new Date().toISOString().split("T")[0]
    }.json`;

    // Write to app document directory and share.
    const fileUri = FileSystem.documentDirectory + fileName;
    
    await FileSystem.writeAsStringAsync(fileUri, exportDataString, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Share the file
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "application/json",
        dialogTitle: "Export Workout Data",
      });
    } else {
      showCenteredAlert("Export Complete", `Data exported to: ${fileName}`);
    }
  } catch (error) {
    console.error("Export error:", error);
    showCenteredAlert(
      "Export Failed", 
      "Failed to export data. Please try again."
    );
  }
};

  const importData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const fileContent = await FileSystem.readAsStringAsync(
        result.assets[0].uri
      );
      const parsedData = JSON.parse(fileContent);

      if (!parsedData._export_info) {
        setImportErrorMessage(
          "This doesn't appear to be a valid workout backup file."
        );
        setShowImportErrorModal(true);
        return;
      }

      setImportedData(parsedData);
      setShowImportConfirmModal(true);
    } catch (error) {
      if (error.message.includes("JSON")) {
        setImportErrorMessage(
          "The selected file is not a valid JSON backup file."
        );
      } else {
        setImportErrorMessage(
          "Failed to read the selected file. Please try again."
        );
      }
      setShowImportErrorModal(true);
    }
  };

  const performImport = async () => {
    try {
      const keysToRemove = [
        "@workout_plans",
        "@current_plan_id",
        "@workout_history",
        "@body_measurements",
        "@measurement_data",
      ];

      await AsyncStorage.multiRemove(keysToRemove);

      for (const [key, value] of Object.entries(importedData)) {
        if (key !== "_export_info" && key !== "@app_settings") {
          await AsyncStorage.setItem(key, JSON.stringify(value));
        }
      }

      if (importedData["@app_settings"]) {
        const currentSettings = settings;
        const importedSettings = importedData["@app_settings"];
        const mergedSettings = mergeImportedSettings(currentSettings, importedSettings);
        updateSettings(mergedSettings);
      }

      await NotificationService.cancelAllNotifications();

      setShowImportConfirmModal(false);
      setShowImportSuccessModal(true);
    } catch (error) {
      setShowImportConfirmModal(false);
      setImportErrorMessage("Failed to import data. Please try again.");
      setShowImportErrorModal(true);
    }
  };

  const formatRestTime = (seconds) => {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (remainingSeconds > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${minutes}m`;
    }
  };

  // FIXED: SettingRow component with proper chevron logic
  const SettingRow = ({
  title,
  subtitle,
  onPress,
  rightComponent,
  icon,
  isLast = false,
}) => (
  <TouchableOpacity
    style={[styles.settingRow, isLast && styles.lastSettingRow]}
    onPress={onPress}
    disabled={!onPress}
  >
    <View style={styles.settingLeft}>
      {icon && (
        <View style={styles.settingIcon}>
          <Ionicons name={icon} size={20} color={colors.textSecondary} />
        </View>
      )}
      <View style={styles.settingTextContainer}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    <View style={styles.settingRight}>
      {rightComponent}
      {/* Show chevron when there's an onPress handler */}
      {onPress && (
        <Ionicons
          name="chevron-forward"
          size={16}
          color="#999"
          style={{ marginLeft: 8 }}
        />
      )}
    </View>
  </TouchableOpacity>
);

  const SettingSection = ({ title, children }) => (
    <View style={styles.settingSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Units & Preferences */}
        <SettingSection title="Units & Preferences">
          <SettingRow
            title="Weight Unit"
            subtitle={`Currently using ${settings.weightUnit}`}
            icon="barbell-outline"
            rightComponent={
              <View style={styles.toggleSwitchContainer}>
                <Text style={styles.toggleLabel}>LBS</Text>
                <TouchableOpacity
                  style={styles.toggleTrack}
                  onPress={() =>
                    updateSetting(
                      "weightUnit",
                      settings.weightUnit === "lbs" ? "kg" : "lbs"
                    )
                  }
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.toggleThumbFixedColor,
                      {
                        transform: [
                          {
                            translateX: settings.weightUnit === "kg" ? 18 : 0,
                          },
                        ],
                      },
                    ]}
                  />
                </TouchableOpacity>
                <Text style={styles.toggleLabel}>KG</Text>
              </View>
            }
          />
          <SettingRow
            title="Measurement Unit"
            subtitle={`Currently using ${settings.measurementUnit}`}
            icon="resize-outline"
            rightComponent={
              <View style={styles.toggleSwitchContainer}>
                <Text style={styles.toggleLabel}>IN</Text>
                <TouchableOpacity
                  style={styles.toggleTrack}
                  onPress={() =>
                    updateSetting(
                      "measurementUnit",
                      settings.measurementUnit === "in" ? "cm" : "in"
                    )
                  }
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.toggleThumbFixedColor,
                      {
                        transform: [
                          {
                            translateX:
                              settings.measurementUnit === "cm" ? 18 : 0,
                          },
                        ],
                      },
                    ]}
                  />
                </TouchableOpacity>
                <Text style={styles.toggleLabel}>CM</Text>
              </View>
            }
          />

          <SettingRow
  title="Distance Unit"
  subtitle={`Track distances in ${settings.distanceUnit === "mi" ? "miles" : "kilometers"}`}
  icon="speedometer-outline"
  rightComponent={
    <View style={styles.toggleSwitchContainer}>
      <Text style={styles.toggleLabel}>MI</Text>
      <TouchableOpacity
        style={styles.toggleTrack}
        onPress={() =>
          updateSetting(
            "distanceUnit",
            settings.distanceUnit === "mi" ? "km" : "mi"
          )
        }
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.toggleThumbFixedColor,
            {
              transform: [
                {
                  translateX: settings.distanceUnit === "km" ? 18 : 0,
                },
              ],
            },
          ]}
        />
      </TouchableOpacity>
      <Text style={styles.toggleLabel}>KM</Text>
    </View>
  }
/>

          <SettingRow
            title="Default Rest Time"
            subtitle={`Rest timer starts at ${formatRestTime(
              settings.defaultRestTime
            )}`}
            icon="timer-outline"
            onPress={() => setShowRestTimeModal(true)}
            rightComponent={
              <Text style={styles.settingValue}>
                {formatRestTime(settings.defaultRestTime)}
              </Text>
            }
            isLast
          />
        </SettingSection>

        <SettingSection title="Appearance">
          <View style={[styles.settingRow, styles.themeRow, styles.lastSettingRow]}>
            <View style={styles.themeHeader}>
              <View style={styles.settingIcon}>
                <Ionicons
                  name="color-palette-outline"
                  size={20}
                  color={colors.textSecondary}
                />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Theme</Text>
                <Text style={styles.settingSubtitle}>
                  Choose how the app should look across the entire app
                </Text>
              </View>
            </View>

            <View style={styles.themeSegmentWrap}>
              <View style={styles.themeSegment}>
                {[
                  { label: "Dark", value: "dark" },
                  { label: "Light", value: "light" },
                  { label: "Auto", value: "auto" },
                ].map((option) => {
                  const active = themePreference === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.themeOption,
                        active && styles.themeOptionActive,
                      ]}
                      onPress={() => setTheme(option.value)}
                      activeOpacity={0.85}
                    >
                      <Text
                        style={[
                          styles.themeOptionText,
                          active && styles.themeOptionTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </SettingSection>

        {/* Workout Settings */}
        <SettingSection title="Workout Settings">
          <SettingRow
            title="Auto-start Rest Timer"
            subtitle="Automatically start rest timer after completing a set"
            icon="play-circle-outline"
            rightComponent={
              <Switch
  value={settings.autoStartRestTimer}
  onValueChange={(value) => updateSetting("autoStartRestTimer", value)}
  trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
  thumbColor="white"
/>
            }
          />
          <SettingRow
            title="Track Workout Time"
            subtitle="Enable or disable workout time tracking"
            icon="time-outline"
            rightComponent={
              <Switch
      value={settings.trackWorkoutTime}
      onValueChange={(value) =>
        updateSetting("trackWorkoutTime", value)
      }
      trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
      thumbColor="white"
    />
            }
          />

          <SettingRow
            title="Keep Screen Awake"
            subtitle="Prevent screen from turning off during workouts"
            icon="phone-portrait-outline"
            rightComponent={
              <Switch
      value={settings.keepScreenAwake}
      onValueChange={(value) =>
        updateSetting("keepScreenAwake", value)
      }
      trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
      thumbColor="white"
    />
            }
          />
          <SettingRow
            title="Sound Notifications"
            subtitle="Play sound when rest timer completes"
            icon="volume-high-outline"
            rightComponent={
              <Switch
      value={settings.soundNotifications}
      onValueChange={(value) =>
        updateSetting("soundNotifications", value)
      }
      trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
      thumbColor="white"
    />
            }
          />
          <SettingRow
            title="Vibration Feedback"
            subtitle="Vibrate on button presses and timer completion"
            icon="phone-portrait-outline"
            rightComponent={
              <Switch
      value={settings.vibrationFeedback}
      onValueChange={(value) =>
        updateSetting("vibrationFeedback", value)
      }
      trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
      thumbColor="white"
    />
            }
            isLast
          />
        </SettingSection>

        {/* NOTIFICATIONS SECTION */}
        <SettingSection title="Notifications">
          <SettingRow
            title="Enable Notifications"
            subtitle={
              settings.notificationsEnabled
                ? "Notifications are enabled"
                : "Tap to enable notifications"
            }
            icon="notifications-outline"
            rightComponent={
              <Switch
      value={settings.notificationsEnabled}
      onValueChange={handleNotificationPermissionToggle}
      trackColor={{ false: colors.borderStrong, true: colors.textSecondary + "40" }}
      thumbColor="white"
      disabled={isRequestingPermissions}
    />
            }
          />

          {settings.notificationsEnabled && (
            <>
              <SettingRow
                title="Workout Reminders"
                subtitle="Get notified about upcoming workouts"
                icon="fitness-outline"
                rightComponent={
                  <Switch
      value={settings.workoutReminders}
      onValueChange={handleWorkoutRemindersToggle}
      trackColor={{
        false: colors.borderStrong,
        true: colors.textSecondary + "40",
      }}
      thumbColor="white"
    />
                }
              />

              {settings.workoutReminders && (
                <>
                  <SettingRow
                    title="Reminder Time"
                    subtitle={`Daily reminder at ${formatTime(
                      settings.reminderTime
                    )}`}
                    icon="time-outline"
                    onPress={() => setShowReminderTimeModal(true)}
                    rightComponent={
                      <Text style={styles.settingValue}>
                        {formatTime(settings.reminderTime)}
                      </Text>
                    }
                  />

                  <SettingRow
                    title="Advance Notice"
                    subtitle="When to send the reminder"
                    icon="calendar-outline"
                    rightComponent={
                      <View style={styles.toggleSwitchContainer}>
                        <Text style={styles.toggleLabel}>Same Day</Text>
                        <TouchableOpacity
                          style={styles.toggleTrack}
                          onPress={() =>
                            handleReminderDaysChange(
                              settings.reminderDays === 0 ? 1 : 0
                            )
                          }
                        >
                          <View
                            style={[
                              styles.toggleThumbFixedColor,
                              {
                                transform: [
                                  {
                                    translateX:
                                      settings.reminderDays === 1 ? 18 : 0,
                                  },
                                ],
                              },
                            ]}
                          />
                        </TouchableOpacity>
                        <Text style={styles.toggleLabel}>Day Before</Text>
                      </View>
                    }
                  />
                </>
              )}

              <SettingRow
                title="Rest Timer Notifications"
                subtitle="Get notified when rest timer completes"
                icon="hourglass-outline"
                rightComponent={
                  <Switch
      value={settings.restTimerNotifications}
      onValueChange={(value) =>
        updateSetting("restTimerNotifications", value)
      }
      trackColor={{
        false: colors.borderStrong,
        true: colors.textSecondary + "40",
      }}
      thumbColor="white"
    />
                }
                isLast
              />
            </>
          )}

          {!settings.notificationsEnabled && (
            <SettingRow
              title="Enable notifications to access all features"
              subtitle="Workout reminders and rest timer alerts"
              icon="information-circle-outline"
              isLast
            />
          )}
        </SettingSection>

        {/* FIXED: Trash Section - Now properly structured as its own section */}
        <SettingSection title="Trash">
          <SettingRow
            title="Deleted Items"
            subtitle={
              trashCount.total === 0
                ? "No deleted items"
                : `${trashCount.plans} plans, ${trashCount.workouts} workouts`
            }
            icon="trash-outline"
            onPress={handleOpenTrash}
            rightComponent={
              trashCount.total > 0 ? (
                <View style={styles.trashBadge}>
                  <Text style={styles.trashBadgeText}>{trashCount.total}</Text>
                </View>
              ) : null
            }
            isLast
          />
        </SettingSection>

        {/* Data Management */}
        <SettingSection title="Data Management">
          <SettingRow
            title="Export Data"
            subtitle="Save all your workouts and plans to a file"
            icon="download-outline"
            onPress={exportData}
            rightComponent={
              <Text style={styles.settingValue}>Export</Text>
            }
          />
          <SettingRow
            title="Import Data"
            subtitle="Restore workouts and plans from a backup file"
            icon="cloud-upload-outline"
            onPress={importData}
            rightComponent={
              <Text style={styles.settingValue}>Import</Text>
            }
          />
          <SettingRow
            title="Clear All Data"
            subtitle="Remove all workouts, plans, and history"
            icon="trash-outline"
            onPress={handleClearAllData}
            rightComponent={
              <Text style={[styles.settingValue, { color: colors.error }]}>
                Clear
              </Text>
            }
          />
          <SettingRow
            title="Reset to Defaults"
            subtitle="Reset all settings to their original values"
            icon="refresh-outline"
            onPress={handleResetToDefaults}
            rightComponent={
              <Text style={styles.settingValue}>Reset</Text>
            }
            isLast
          />
        </SettingSection>

        {/* About */}
        <SettingSection title="About">
          <SettingRow
            title="App Version"
            subtitle="Current version of the app"
            icon="information-circle-outline"
            rightComponent={<Text style={styles.settingValue}>1.0.0</Text>}
          />
          <SettingRow
            title="Rate the App"
            subtitle="Help us improve by leaving a review"
            icon="star-outline"
            onPress={() =>
              showCenteredAlert(
                "Coming Soon",
                "App Store rating will be available in the published version"
              )
            }
          />
          <SettingRow
            title="Contact Support"
            subtitle="Get help or send feedback"
            icon="mail-outline"
            onPress={() =>
              showCenteredAlert(
                "Contact Support",
                "Email: support@workoutapp.com\n\nWe'd love to hear from you!"
              )
            }
            isLast
          />
        </SettingSection>
      </ScrollView>
      

      {/* All your existing modals remain the same */}
      {/* Clear Data Modal */}
      <Modal
        visible={showClearDataModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowClearDataModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="warning" size={24} color={colors.error} />
              <Text style={styles.modalTitle}>Clear All Data</Text>
            </View>
            <Text style={styles.modalText}>
              This will permanently delete all your workout plans, history,
              and progress. This action cannot be undone.
            </Text>
            <Text style={styles.modalSubtext}>
              Your settings will be preserved.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowClearDataModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={confirmClearData}
              >
                <Text style={styles.confirmButtonText}>Clear Data</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Rest Time Modal */}
      <Modal
        visible={showRestTimeModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRestTimeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.restTimeModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Default Rest Time</Text>
              <TouchableOpacity
                onPress={() => setShowRestTimeModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.restTimeOptions}>
              {restTimeOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.restTimeOption,
                    settings.defaultRestTime === option.value &&
                      styles.selectedRestTimeOption,
                  ]}
                  onPress={() => {
                    updateSetting("defaultRestTime", option.value);
                    setShowRestTimeModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.restTimeOptionText,
                      settings.defaultRestTime === option.value &&
                        styles.selectedRestTimeOptionText,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {settings.defaultRestTime === option.value && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={colors.textSecondary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Reminder Time Modal */}
      <Modal
        visible={showReminderTimeModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowReminderTimeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reminderTimeModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reminder Time</Text>
              {Platform.OS === "ios" && (
                <TouchableOpacity
                  onPress={() => setShowReminderTimeModal(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.dateTimePickerContainer}>
              <DateTimePicker
                value={
                  new Date(
                    0,
                    0,
                    0,
                    tempReminderTime.hour,
                    tempReminderTime.minute
                  )
                }
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleReminderTimeChange}
                textColor={colors.text}
              />
            </View>

            {Platform.OS === "ios" && (
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setTempReminderTime(settings.reminderTime);
                    setShowReminderTimeModal(false);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    { backgroundColor: colors.textSecondary },
                  ]}
                  onPress={confirmReminderTime}
                >
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Import Confirmation Modal */}
      <Modal
        visible={showImportConfirmModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImportConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="warning" size={24} color={colors.error} />
              <Text style={styles.modalTitle}>Import Data</Text>
            </View>
            <Text style={styles.modalText}>
              This will replace ALL your current data with the imported data.
              This action cannot be undone.
            </Text>
            <Text style={styles.modalSubtext}>
              Are you sure you want to continue?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowImportConfirmModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={performImport}
              >
                <Text style={styles.confirmButtonText}>Import</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Import Success Modal */}
      <Modal
        visible={showImportSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImportSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.successHeader}>
                <View style={styles.successIconWrap}>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.success}
                  />
                </View>
                <Text style={styles.modalTitle}>Import Complete</Text>
              </View>
            </View>
            <Text style={styles.successModalText}>
              Your data has been successfully imported!
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.successButton]}
                onPress={() => setShowImportSuccessModal(false)}
              >
                <Text style={styles.successButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Import Error Modal */}
      <Modal
        visible={showImportErrorModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImportErrorModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="alert-circle" size={24} color={colors.error} />
              <Text style={styles.modalTitle}>Import Failed</Text>
            </View>
            <Text style={styles.modalText}>{importErrorMessage}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowImportErrorModal(false)}
              >
                <Text style={styles.cancelButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors, typography) => StyleSheet.create({
  // Base layout - dark mode
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === "ios" ? 144 : 128,
  },

  // Section styling - dark mode
  settingSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    ...typography.labelLarge,
    fontWeight: "600",
    color: colors.textMuted,
    textTransform: "uppercase",
    marginBottom: 12,
    marginHorizontal: 20,
  },
  sectionContent: {
    backgroundColor: colors.card,
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Setting rows - dark mode
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 17,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  lastSettingRow: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    ...typography.labelLarge,
    color: colors.textSecondary,
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  themeRow: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 16,
  },
  themeHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  themeSegmentWrap: {
    paddingLeft: 46,
  },
  settingValue: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
  },
  themeSegment: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderRadius: 999,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeOption: {
    minWidth: 72,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: "center",
  },
  themeOptionActive: {
    backgroundColor: colors.primary,
  },
  themeOptionText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
    fontWeight: "700",
  },
  themeOptionTextActive: {
    color: "white",
  },

  // Toggle switches - dark mode
  toggleSwitchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    ...typography.labelMedium,
    color: colors.textMuted,
    minWidth: 24,
    textAlign: "center",
  },
  toggleTrack: {
    width: 40,
    height: 22,
    backgroundColor: colors.border,
    borderRadius: 11,
    padding: 2,
    justifyContent: "center",
  },
  toggleThumbFixedColor: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.textSecondary,
    position: "absolute",
    top: 2,
    left: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },

  // Modal overlays - dark mode
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 32,
    maxWidth: 400,
    width: "100%",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  modalTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
  },
  modalText: {
    ...typography.bodyLarge,
    color: colors.text,
    marginBottom: 8,
  },
  successModalText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  modalSubtext: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  successHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  successIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.success + "1A",
  },

  // Modal buttons - dark mode
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirmButton: {
    backgroundColor: colors.error,
  },
  cancelButtonText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
  },
  confirmButtonText: {
    ...typography.bodyLarge,
    color: colors.text,
  },
  successButton: {
    backgroundColor: colors.success,
  },
  successButtonText: {
    ...typography.bodyLarge,
    color: "white",
    fontWeight: "600",
  },

  // Rest time modal - dark mode
  restTimeModalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    marginHorizontal: 32,
    maxHeight: "60%",
    maxWidth: 400,
    width: "100%",
    paddingTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  restTimeOptions: {
    maxHeight: 300,
  },
  restTimeOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  selectedRestTimeOption: {
    backgroundColor: colors.surface,
  },
  restTimeOptionText: {
    ...typography.bodyLarge,
    color: colors.text,
  },
  selectedRestTimeOptionText: {
    color: colors.textSecondary,
    fontWeight: "500",
  },

  // Reminder time modal - dark mode
  reminderTimeModalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    marginHorizontal: 32,
    maxWidth: 400,
    width: "100%",
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 20 : 0,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateTimePickerContainer: {
    alignItems: "center",
    paddingVertical: 20,
  },
  closeButton: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  
  // FIXED: Trash badge styles - simplified and properly positioned
  trashBadge: {
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
    marginRight: 8, // Space for the chevron that SettingRow will add automatically
  },
  trashBadgeText: {
    color: 'white',
    ...typography.labelMedium,
    fontWeight: '600',
  }, 
});
