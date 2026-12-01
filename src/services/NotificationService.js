// src/services/NotificationService.js - COMPLETE UPDATED VERSION
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WorkoutScheduleHelper } from '../utils/WorkoutScheduleHelper';

const NOTIFICATION_PERMISSION_KEY = '@notification_permission';
const REST_TIMER_NOTIFICATION_ID = 'rest_timer_notification';
const WORKOUT_REMINDER_PREFIX = 'workout_reminder_';
const DEFAULT_ANDROID_CHANNEL_ID = 'default';
const STORAGE_KEYS = {
  WORKOUT_PLANS: '@workout_plans',
  CURRENT_PLAN: '@current_plan_id',
  SETTINGS: '@app_settings',
};

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isRestTimer = notification.request.content.data?.type === 'rest_timer_complete';
    const isWorkoutReminder = notification.request.content.data?.type === 'workout_reminder';
    
    console.log('📱 Notification received:', {
      type: notification.request.content.data?.type,
      title: notification.request.content.title,
      appState: AppState.currentState
    });
    
    // ALWAYS show rest timer and workout reminder notifications
    if (isRestTimer || isWorkoutReminder) {
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      };
    }
    
    return {
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    };
  },
});

export class NotificationService {
  static async ensureAndroidNotificationChannel() {
    if (Platform.OS !== 'android') {
      return;
    }

    try {
      await Notifications.setNotificationChannelAsync(DEFAULT_ANDROID_CHANNEL_ID, {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#ffffff',
        sound: 'default',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    } catch (error) {
      console.error('❌ Error creating Android notification channel:', error);
    }
  }

  static async requestPermissions() {
    console.log('🔐 Requesting notification permissions...');
    
    if (!Device.isDevice) {
      console.log('❌ Must use physical device for notifications');
      return false;
    }

    try {
      await this.ensureAndroidNotificationChannel();
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      console.log('📱 Current permission status:', existingStatus);
      
      if (existingStatus !== 'granted') {
        console.log('📱 Requesting permissions...');
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        console.log('📱 Permission request result:', status);
      }
      
      if (finalStatus !== 'granted') {
        console.log('❌ Notification permissions denied');
        await AsyncStorage.removeItem(NOTIFICATION_PERMISSION_KEY);
        return false;
      }

      await AsyncStorage.setItem(NOTIFICATION_PERMISSION_KEY, 'granted');
      console.log('✅ Notification permissions granted');
      return true;
    } catch (error) {
      console.error('❌ Error requesting permissions:', error);
      return false;
    }
  }

  static async hasPermissions() {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      const hasPermission = status === 'granted';
      console.log('🔍 Permission check result:', hasPermission);
      return hasPermission;
    } catch (error) {
      console.error('❌ Error checking permissions:', error);
      return false;
    }
  }

  // REST TIMER NOTIFICATIONS
  static async scheduleRestTimerNotification(durationSeconds) {
    console.log(`⏱️ Scheduling rest timer for ${durationSeconds} seconds`);
    
    try {
      await this.ensureAndroidNotificationChannel();
      const hasPermission = await this.hasPermissions();
      if (!hasPermission) {
        console.log('❌ No permissions for rest timer');
        return null;
      }

      // Cancel any existing rest timer notification
      await this.cancelRestTimerNotification();

      const scheduledTime = Math.max(1, Math.floor(Number(durationSeconds) || 1));
      
      const notificationContent = {
        title: "Rest Complete!",
        body: "Time to start your next set!",
        data: { 
          type: 'rest_timer_complete',
          scheduledAt: new Date().toISOString(),
          duration: scheduledTime
        },
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        ...(Platform.OS === 'android' ? { channelId: DEFAULT_ANDROID_CHANNEL_ID } : {}),
      };

      if (Platform.OS === 'android') {
        notificationContent.vibrate = [0, 500, 200, 500];
      }

      const notificationRequest = {
        content: notificationContent,
        trigger: {
          type: 'timeInterval',
          seconds: scheduledTime,
          repeats: false
        },
        identifier: REST_TIMER_NOTIFICATION_ID,
      };
      
      const notificationId = await Notifications.scheduleNotificationAsync(notificationRequest);
      await AsyncStorage.setItem('@current_rest_notification', notificationId);
      console.log(`✅ Rest timer scheduled: ${notificationId}`);
      
      return notificationId;
    } catch (error) {
      console.error('❌ Error scheduling rest timer:', error);
      return null;
    }
  }

  static async cancelRestTimerNotification() {
    try {
      const currentNotificationId = await AsyncStorage.getItem('@current_rest_notification');
      if (currentNotificationId) {
        await Notifications.cancelScheduledNotificationAsync(currentNotificationId);
        await AsyncStorage.removeItem('@current_rest_notification');
      }
      await Notifications.cancelScheduledNotificationAsync(REST_TIMER_NOTIFICATION_ID);
      console.log('🗑️ Rest timer notifications cancelled');
    } catch (error) {
      console.log('❌ Error canceling rest timer:', error);
    }
  }

  // WORKOUT REMINDER NOTIFICATIONS
  static async scheduleWorkoutReminder(workoutName, scheduledDate, reminderTime, reminderDays = 0) {
    await this.ensureAndroidNotificationChannel();
    const hasPermission = await this.hasPermissions();
    if (!hasPermission) {
      return null;
    }

    try {
      // Create notification date
      const notificationDate = new Date(scheduledDate);
      notificationDate.setDate(notificationDate.getDate() - reminderDays);
      notificationDate.setHours(reminderTime.hour, reminderTime.minute, 0, 0);

      const now = new Date();
      const timeDiff = notificationDate.getTime() - now.getTime();

      // Skip if notification time is in the past or too soon (less than 1 minute)
      if (timeDiff < 60000) {
        return null;
      }

      // Create notification body text
      let bodyText;
      if (reminderDays === 0) {
        bodyText = `Time to start your ${workoutName} workout!`;
      } else {
        const dayText = reminderDays === 1 ? 'tomorrow' : `in ${reminderDays} days`;
        bodyText = `Your ${workoutName} workout is scheduled for ${dayText}. Get ready!`;
      }

      // Create unique identifier
      const identifier = `${WORKOUT_REMINDER_PREFIX}${scheduledDate.toISOString().split('T')[0]}_${reminderDays}_${Date.now()}`;

      const notificationRequest = {
        content: {
          title: "Workout Reminder",
          body: bodyText,
          data: {
            workoutName,
            scheduledDate: scheduledDate.toISOString(),
            type: 'workout_reminder',
            reminderDays,
            createdAt: new Date().toISOString(),
          },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          ...(Platform.OS === 'android' ? { channelId: DEFAULT_ANDROID_CHANNEL_ID } : {}),
        },
        trigger: {
          type: 'date',
          date: notificationDate,
        },
        identifier: identifier,
      };

      const notificationId = await Notifications.scheduleNotificationAsync(notificationRequest);
      
      return notificationId;
    } catch (error) {
      console.error('❌ Error scheduling workout reminder:', error);
      console.error('❌ Error details:', error.message);
      return null;
    }
  }

  static async cancelAllWorkoutReminders() {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      const workoutReminders = scheduledNotifications.filter(
        notification => 
          notification.request?.content?.data?.type === 'workout_reminder' ||
          notification.identifier?.startsWith(WORKOUT_REMINDER_PREFIX)
      );

      for (const notification of workoutReminders) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    } catch (error) {
      console.error('❌ Error canceling workout reminders:', error);
    }
  }

  // MAIN REMINDER SCHEDULING FUNCTION
  static async rescheduleAllReminders() {
    try {
      await this.ensureAndroidNotificationChannel();
      // Cancel existing reminders first
      await this.cancelAllWorkoutReminders();

      // Check permissions
      const hasPermissions = await this.hasPermissions();
      if (!hasPermissions) {
        console.log('❌ No notification permissions');
        return [];
      }

      // Load settings
      const settingsData = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!settingsData) {
        return [];
      }

      const settings = JSON.parse(settingsData);

      // Check if reminders are enabled
      if (!settings.workoutReminders || !settings.notificationsEnabled) {
        return [];
      }

      // Load current plan
      const currentPlanId = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_PLAN);
      if (!currentPlanId) {
        console.log('❌ No current plan selected');
        return [];
      }

      const plansData = await AsyncStorage.getItem(STORAGE_KEYS.WORKOUT_PLANS);
      if (!plansData) {
        console.log('❌ No workout plans found');
        return [];
      }

      const plans = JSON.parse(plansData);
      const currentPlan = plans.find(plan => plan.id === currentPlanId);

      if (!currentPlan) {
        return [];
      }

      // Validate plan has proper schedule configuration
      if (currentPlan.scheduleType === 'weekly') {
        if (!currentPlan.weeklySchedule || !Array.isArray(currentPlan.weeklySchedule)) {
          return [];
        }
      } else if (currentPlan.scheduleType === 'interval') {
        if (!currentPlan.intervalSchedule || !Array.isArray(currentPlan.intervalSchedule)) {
          return [];
        }
      }

      const scheduledNotifications = [];
      const today = new Date();
      
      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() + i);
        
        const scheduledWorkout = this.getScheduledWorkoutForDate(checkDate, currentPlan);
        
        if (scheduledWorkout && scheduledWorkout.exercises?.length > 0) {
          const notificationId = await this.scheduleWorkoutReminder(
            scheduledWorkout.dayName,
            checkDate,
            settings.reminderTime || { hour: 8, minute: 0 },
            settings.reminderDays || 0
          );
          
          if (notificationId) {
            scheduledNotifications.push({
              id: notificationId,
              workoutName: scheduledWorkout.dayName,
              date: checkDate.toDateString(),
            });
          }
        }
      }
      return scheduledNotifications;
    } catch (error) {
      console.error('❌ Error rescheduling reminders:', error);
      return [];
    }
  }

  // Helper function to determine workout for a given date
static getScheduledWorkoutForDate(date, plan) {
  // Import WorkoutScheduleHelper at the top of the file first
  return WorkoutScheduleHelper.getScheduledWorkoutForDate(date, plan);
}

  // Convenience functions for plan/settings changes
  static async updateRemindersForPlanChange() {
    console.log('📋 Plan changed, updating reminders...');
    return await this.rescheduleAllReminders();
  }

  static async updateRemindersForSettingsChange() {
    console.log('⚙️ Settings changed, updating reminders...');
    return await this.rescheduleAllReminders();
  }

  // Set up notification response listener
  static setupNotificationResponseListener() {
    console.log('🔔 Setting up notification response listener');
    
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const notificationData = response.notification.request.content.data;
      console.log('📱 Notification tapped:', notificationData);
      
      if (notificationData?.type === 'rest_timer_complete') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } else if (notificationData?.type === 'workout_reminder') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    });

    return subscription;
  }

  // ENHANCED DEBUG METHODS
  static async debugWorkoutReminders() {
    console.log('🔍 COMPREHENSIVE WORKOUT REMINDER DEBUG');
    console.log('=======================================');
    
    try {
      // 1. Check permissions
      const hasPermissions = await this.hasPermissions();
      console.log(`📱 Has notification permissions: ${hasPermissions}`);
      
      if (!hasPermissions) {
        console.log('❌ Requesting permissions...');
        const granted = await this.requestPermissions();
        console.log(`📱 Permission request result: ${granted}`);
        if (!granted) {
          return { error: 'No notification permissions granted' };
        }
      }

      // 2. Load and validate settings
      const settingsData = await AsyncStorage.getItem('@app_settings');
      if (!settingsData) {
        return { error: 'No settings found in AsyncStorage' };
      }

      const settings = JSON.parse(settingsData);
      console.log('⚙️ Settings:', {
        workoutReminders: settings.workoutReminders,
        notificationsEnabled: settings.notificationsEnabled,
        reminderTime: settings.reminderTime,
        reminderDays: settings.reminderDays
      });

      if (!settings.workoutReminders) {
        return { error: 'Workout reminders disabled in settings' };
      }

      if (!settings.notificationsEnabled) {
        return { error: 'Notifications disabled in settings' };
      }

      // 3. Load and validate current plan
      const currentPlanId = await AsyncStorage.getItem('@current_plan_id');
      if (!currentPlanId) {
        return { error: 'No current plan selected' };
      }

      const plansData = await AsyncStorage.getItem('@workout_plans');
      if (!plansData) {
        return { error: 'No workout plans in storage' };
      }

      const plans = JSON.parse(plansData);
      const currentPlan = plans.find(p => p.id === currentPlanId);
      
      if (!currentPlan) {
        return { error: 'Current plan not found in plans array' };
      }

      console.log('📋 Current plan:', {
        name: currentPlan.name,
        scheduleType: currentPlan.scheduleType,
        daysCount: currentPlan.days?.length,
        weeklySchedule: currentPlan.weeklySchedule,
        intervalSchedule: currentPlan.intervalSchedule,
        intervalDays: currentPlan.intervalDays,
        startDate: currentPlan.startDate
      });

      // 4. Test workout detection for next 7 days
      console.log('📅 Testing workout detection for next 7 days:');
      const workoutTests = [];
      const today = new Date();
      
      for (let i = 0; i < 7; i++) {
        const testDate = new Date(today);
        testDate.setDate(today.getDate() + i);
        
        const workout = this.getScheduledWorkoutForDate(testDate, currentPlan);
        const hasWorkout = workout && workout.exercises?.length > 0;
        
        console.log(`  ${testDate.toDateString()}: ${hasWorkout ? workout.dayName : 'No workout'}`);
        workoutTests.push({
          date: testDate.toDateString(),
          hasWorkout,
          workoutName: hasWorkout ? workout.dayName : null
        });
      }

      // 5. Test scheduling a notification
      const tomorrowDate = new Date(today);
      tomorrowDate.setDate(today.getDate() + 1);
      const tomorrowWorkout = this.getScheduledWorkoutForDate(tomorrowDate, currentPlan);
      
      if (tomorrowWorkout && tomorrowWorkout.exercises?.length > 0) {
        console.log('🧪 Testing notification scheduling...');
        
        // Schedule test notification for 1 minute from now
        const testTime = new Date();
        testTime.setMinutes(testTime.getMinutes() + 1);
        
        const testReminderTime = {
          hour: testTime.getHours(),
          minute: testTime.getMinutes()
        };
        
        const notificationId = await this.scheduleWorkoutReminder(
          `🧪 TEST: ${tomorrowWorkout.dayName}`,
          tomorrowDate,
          testReminderTime,
          0 // same day
        );
        
        console.log(`🧪 Test notification result: ${notificationId ? 'SUCCESS' : 'FAILED'}`);
      }

      // 6. Show current scheduled notifications
      await this.logScheduledNotifications();

      return {
        success: true,
        hasPermissions,
        settings: {
          workoutReminders: settings.workoutReminders,
          notificationsEnabled: settings.notificationsEnabled,
          reminderTime: settings.reminderTime,
          reminderDays: settings.reminderDays
        },
        currentPlan: {
          name: currentPlan.name,
          scheduleType: currentPlan.scheduleType,
          daysCount: currentPlan.days?.length
        },
        workoutTests
      };
      
    } catch (error) {
      console.error('❌ Debug error:', error);
      return { error: error.message };
    }
  }

  static async testWorkoutReminderSimple() {
    console.log('🧪 SIMPLE WORKOUT REMINDER TEST (30 seconds)');
    
    try {
      const hasPermission = await this.hasPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          throw new Error('No notification permissions');
        }
      }

      // Schedule for 30 seconds from now
      const testTime = new Date(Date.now() + 30000);
      const testReminderTime = {
        hour: testTime.getHours(),
        minute: testTime.getMinutes()
      };

      console.log(`📅 Scheduling test for: ${testTime.toLocaleString()}`);

      const result = await this.scheduleWorkoutReminder(
        "🧪 30-Second Test Workout",
        testTime,
        testReminderTime,
        0
      );

      if (result) {
        console.log(`✅ Test scheduled: ${result}`);
        return result;
      } else {
        console.log(`❌ Test failed to schedule`);
        return null;
      }
    } catch (error) {
      console.error('❌ Simple test failed:', error);
      return null;
    }
  }

  // TEST FUNCTIONS
  static async testBasicNotification(seconds = 10) {
    console.log(`🧪 Testing basic notification in ${seconds} seconds...`);
    
    try {
      const hasPermission = await this.hasPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) return null;
      }

      const notificationRequest = {
        content: {
          title: "🧪 Basic Test",
          body: "This notification should work!",
          data: { type: 'test_notification' },
          sound: 'default',
        },
        trigger: {
          type: 'timeInterval',
          seconds: seconds,
          repeats: false
        },
        identifier: 'basic_test_notification',
      };

      const notificationId = await Notifications.scheduleNotificationAsync(notificationRequest);
      console.log(`✅ Basic test scheduled: ${notificationId}`);
      return notificationId;
    } catch (error) {
      console.error('❌ Basic test failed:', error);
      return null;
    }
  }

  // UTILITY METHODS
  static async getAllScheduledNotifications() {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  static async cancelAllNotifications() {
    console.log('🗑️ Cancelling ALL notifications...');
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  static async logScheduledNotifications() {
  try {
    const notifications = await this.getAllScheduledNotifications();
    console.log(`📱 SCHEDULED NOTIFICATIONS: ${notifications.length} total`);
    
    if (notifications.length === 0) {
      console.log('❌ No notifications currently scheduled');
      return;
    }
    
    let workoutCount = 0;
    let restCount = 0;
    let testCount = 0;
    
    notifications.forEach((n, index) => {
      console.log(`\n${index + 1}. ${n.identifier || 'No ID'}`);
      
      if (n.request?.content) {
        console.log(`   Title: ${n.request.content.title}`);
        console.log(`   Body: ${n.request.content.body}`);
        
        const data = n.request.content.data;
        if (data?.type) {
          console.log(`   Type: ${data.type}`);
          
          // FIXED: Count by type in data AND by identifier pattern
          if (data.type === 'workout_reminder') {
            workoutCount++;
          } else if (data.type === 'rest_timer_complete') {
            restCount++;
          } else if (data.type === 'test_notification') {
            testCount++;
          }
        } else {
          // FIXED: Also check identifier patterns for notifications without data.type
          if (n.identifier?.startsWith('workout_reminder_')) {
            workoutCount++;
          } else if (n.identifier?.includes('rest_timer')) {
            restCount++;
          } else if (n.identifier?.includes('test')) {
            testCount++;
          }
        }
      } else {
        // FIXED: Fallback to identifier-based counting
        if (n.identifier?.startsWith('workout_reminder_')) {
          workoutCount++;
        } else if (n.identifier?.includes('rest_timer')) {
          restCount++;
        } else if (n.identifier?.includes('test')) {
          testCount++;
        }
      }
      
      if (n.request?.trigger) {
        const trigger = n.request.trigger;
        if (trigger.type === 'date' && trigger.date) {
          const scheduleTime = new Date(trigger.date);
          const now = new Date();
          const minutesUntil = Math.round((scheduleTime - now) / (1000 * 60));
          console.log(`   Scheduled: ${scheduleTime.toLocaleString()}`);
          console.log(`   In ${minutesUntil} minutes`);
        } else if (trigger.type === 'timeInterval') {
          console.log(`   Will fire in: ${trigger.seconds} seconds`);
        }
      }
    });
    
    console.log(`\n📊 SUMMARY:`);
    console.log(`💪 Workout Reminders: ${workoutCount}`);
    console.log(`⏱️ Rest Timers: ${restCount}`);
    console.log(`🧪 Test Notifications: ${testCount}`);
    
  } catch (error) {
    console.error('❌ Error logging notifications:', error);
  }
}

// FIXED: Better 30-second test that actually works
static async testWorkoutReminderSimple() {
  console.log('🧪 SIMPLE WORKOUT REMINDER TEST (2 minutes)');
  
  try {
    const hasPermission = await this.hasPermissions();
    if (!hasPermission) {
      const granted = await this.requestPermissions();
      if (!granted) {
        throw new Error('No notification permissions');
      }
    }

    // FIXED: Schedule for 2 minutes from now instead of 30 seconds
    const testTime = new Date(Date.now() + 120000); // 2 minutes = 120,000ms
    const testReminderTime = {
      hour: testTime.getHours(),
      minute: testTime.getMinutes()
    };

    console.log(`📅 Scheduling test for: ${testTime.toLocaleString()}`);

    const result = await this.scheduleWorkoutReminder(
      "🧪 2-Minute Test Workout",
      testTime,
      testReminderTime,
      0
    );

    if (result) {
      console.log(`✅ Test scheduled: ${result}`);
      console.log(`⏰ You should receive a notification in 2 minutes`);
      return result;
    } else {
      console.log(`❌ Test failed to schedule`);
      return null;
    }
  } catch (error) {
    console.error('❌ Simple test failed:', error);
    return null;
  }
}

// NEW: Test that schedules for tomorrow at a specific time
static async testTomorrowReminder() {
  console.log('🧪 TESTING TOMORROW REMINDER');
  
  try {
    const hasPermission = await this.hasPermissions();
    if (!hasPermission) {
      const granted = await this.requestPermissions();
      if (!granted) {
        throw new Error('No notification permissions');
      }
    }

    // Schedule for tomorrow at 9:00 AM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const testReminderTime = {
      hour: 9,
      minute: 0
    };

    console.log(`📅 Scheduling test for tomorrow at 9:00 AM`);

    const result = await this.scheduleWorkoutReminder(
      "🧪 Tomorrow Test Workout",
      tomorrow,
      testReminderTime,
      0 // same day reminder
    );

    if (result) {
      console.log(`✅ Tomorrow test scheduled: ${result}`);
      console.log(`⏰ You should receive a notification tomorrow at 9:00 AM`);
      return result;
    } else {
      console.log(`❌ Tomorrow test failed to schedule`);
      return null;
    }
  } catch (error) {
    console.error('❌ Tomorrow test failed:', error);
    return null;
  }
}
}
