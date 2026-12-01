// src/hooks/useKeepAwake.js
import { useEffect } from "react";
import { activateKeepAwake, deactivateKeepAwake } from "expo-keep-awake";
import { useSettings } from "../contexts/SettingsContext";

export const useKeepAwake = () => {
  const { shouldKeepScreenAwake } = useSettings();

  useEffect(() => {
    if (shouldKeepScreenAwake()) {
      console.log("🔆 Activating global keep awake");
      activateKeepAwake();
    } else {
      console.log("🌙 Deactivating global keep awake");
      deactivateKeepAwake();
    }

    // Cleanup on unmount or when setting changes
    return () => {
      if (!shouldKeepScreenAwake()) {
        deactivateKeepAwake();
      }
    };
  }, [shouldKeepScreenAwake]);
};
