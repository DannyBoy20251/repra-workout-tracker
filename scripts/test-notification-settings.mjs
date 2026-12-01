import assert from 'node:assert/strict';
import { shouldSendRestTimerNotifications } from '../src/utils/notificationSettings.js';

{
  assert.equal(
    shouldSendRestTimerNotifications({ notificationsEnabled: true, restTimerNotifications: true }),
    true
  );
  assert.equal(
    shouldSendRestTimerNotifications({ notificationsEnabled: false, restTimerNotifications: true }),
    false
  );
  assert.equal(
    shouldSendRestTimerNotifications({ notificationsEnabled: true, restTimerNotifications: false }),
    false
  );
  assert.equal(shouldSendRestTimerNotifications(null), false);
}

console.log('✅ Notification settings tests passed');
