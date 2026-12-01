// src/hooks/useNotifications.js - FIXED VERSION
import { useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { NotificationService } from "../services/NotificationService";

export const useNotifications = (settings) => {
  // Reschedule notifications when relevant settings change
  useEffect(() => {
    if (settings.isLoaded) {
      rescheduleWorkoutReminders();
    }
  }, [
    settings.workoutReminders,
    settings.reminderTime,
    settings.reminderDays,
    settings.notificationsEnabled,
    settings.isLoaded,
  ]);

  const rescheduleWorkoutReminders = useCallback(async () => {
    try {
      console.log("🔄 useNotifications: Rescheduling workout reminders...");

      if (!settings.workoutReminders || !settings.notificationsEnabled) {
        console.log("📴 Workout reminders disabled, cancelling all...");
        await NotificationService.cancelAllWorkoutReminders();
        return;
      }

      // Use the updated rescheduleAllReminders method (no parameters needed)
      const scheduled = await NotificationService.rescheduleAllReminders();
      console.log(
        `✅ useNotifications: Scheduled ${scheduled.length} reminders`
      );
    } catch (error) {
      console.error(
        "❌ useNotifications: Failed to reschedule workout reminders:",
        error
      );
    }
  }, [settings]);

  // Also reschedule when the user switches between screens (in case plan changed)
  useFocusEffect(
    useCallback(() => {
      if (
        settings.isLoaded &&
        settings.workoutReminders &&
        settings.notificationsEnabled
      ) {
        console.log("📱 useFocusEffect: Triggering reminder reschedule...");
        rescheduleWorkoutReminders();
      }
    }, [
      rescheduleWorkoutReminders,
      settings.isLoaded,
      settings.workoutReminders,
      settings.notificationsEnabled,
    ])
  );

  return {
    rescheduleWorkoutReminders,
  };
};
