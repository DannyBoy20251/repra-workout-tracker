import assert from 'node:assert/strict';
import { buildExportPayload, mergeImportedSettings } from '../src/utils/backup.js';

// Export payload should include metadata and provided keys.
{
  const data = {
    '@workout_plans': [{ id: '1' }],
    '@workout_history': [],
  };
  const payload = buildExportPayload(data, {
    timestamp: '2025-01-01T00:00:00.000Z',
    appVersion: '1.2.3',
    exportVersion: '2.0',
  });

  assert.deepEqual(payload['@workout_plans'], data['@workout_plans']);
  assert.deepEqual(payload['@workout_history'], data['@workout_history']);
  assert.deepEqual(payload._export_info, {
    timestamp: '2025-01-01T00:00:00.000Z',
    app_version: '1.2.3',
    export_version: '2.0',
  });
}

// Merge settings should prefer imported values while keeping existing keys.
{
  const current = { theme: 'dark', workoutReminders: false };
  const imported = { workoutReminders: true };
  const merged = mergeImportedSettings(current, imported);
  assert.deepEqual(merged, { theme: 'dark', workoutReminders: true });
}

console.log('✅ Backup export/import helper tests passed');
