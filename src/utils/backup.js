// src/utils/backup.js
// Pure helpers for export/import payloads to keep SettingsScreen logic testable.

export const buildExportPayload = (dataByKey, metadata = {}) => ({
  ...dataByKey,
  _export_info: {
    timestamp: metadata.timestamp || new Date().toISOString(),
    app_version: metadata.appVersion || "1.0.0",
    export_version: metadata.exportVersion || "1.0",
  },
});

export const mergeImportedSettings = (currentSettings, importedSettings) => ({
  ...currentSettings,
  ...importedSettings,
});
