// src/utils/notificationSettings.js
// Pure helpers for notification-related settings checks.

export const shouldSendRestTimerNotifications = (settings) =>
  Boolean(settings?.notificationsEnabled && settings?.restTimerNotifications);
