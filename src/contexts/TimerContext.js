// src/contexts/TimerContext.js - COMPLETE FIXED VERSION
import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Vibration, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { NotificationService } from '../services/NotificationService';
import { useSettings } from './SettingsContext';

const TimerContext = createContext();

// Timer limits
const LIMITS = {
  MIN_REST_TIMER: 10,
  MAX_REST_TIMER: 3600, // 1 hour
};

// Timer actions
const TIMER_ACTIONS = {
  START_REST_TIMER: 'START_REST_TIMER',
  STOP_REST_TIMER: 'STOP_REST_TIMER',
  UPDATE_REST_TIMER: 'UPDATE_REST_TIMER',
  ADJUST_REST_TIMER: 'ADJUST_REST_TIMER',
  UPDATE_REST_END_TIME: 'UPDATE_REST_END_TIME',
  START_WORKOUT: 'START_WORKOUT',
  PAUSE_WORKOUT: 'PAUSE_WORKOUT',
  RESUME_WORKOUT: 'RESUME_WORKOUT',
  STOP_WORKOUT: 'STOP_WORKOUT',
  UPDATE_WORKOUT_TIME: 'UPDATE_WORKOUT_TIME',
  SET_APP_STATE: 'SET_APP_STATE',
  SET_DEFAULT_REST_TIME: 'SET_DEFAULT_REST_TIME',
  INITIALIZE_FROM_STORAGE: 'INITIALIZE_FROM_STORAGE',
};

// Initial state
const initialState = {
  // Rest Timer
  restTimer: 120, // Default 2 minutes
  isRestTimerActive: false,
  restTimerEndTime: null,
  defaultRestTime: 120,
  
  // Workout Timer
  isWorkoutStarted: false,
  workoutStartTime: null,
  workoutElapsedTime: 0,
  isWorkoutPaused: false,
  totalPausedTime: 0,
  pauseStartTime: null,
  
  // App state
  appState: AppState.currentState,
};

// Reducer
function timerReducer(state, action) {
  switch (action.type) {
    case TIMER_ACTIONS.START_REST_TIMER:
      return {
        ...state,
        restTimer: action.seconds,
        isRestTimerActive: true,
        restTimerEndTime: action.endTime,
      };
      
    case TIMER_ACTIONS.STOP_REST_TIMER:
      return {
        ...state,
        restTimer: action.defaultTime || state.defaultRestTime,
        isRestTimerActive: false,
        restTimerEndTime: null,
      };
      
    case TIMER_ACTIONS.UPDATE_REST_TIMER:
      return {
        ...state,
        restTimer: action.seconds,
        isRestTimerActive: action.seconds > 0,
        restTimerEndTime: action.seconds <= 0 ? null : state.restTimerEndTime,
      };
      
    case TIMER_ACTIONS.ADJUST_REST_TIMER:
      return {
        ...state,
        restTimer: action.newTime,
      };
      
    case TIMER_ACTIONS.UPDATE_REST_END_TIME:
      return {
        ...state,
        restTimerEndTime: action.endTime,
      };
      
    case TIMER_ACTIONS.SET_DEFAULT_REST_TIME:
      return {
        ...state,
        defaultRestTime: action.seconds,
        restTimer: state.isRestTimerActive ? state.restTimer : action.seconds,
      };
      
    case TIMER_ACTIONS.START_WORKOUT:
      return {
        ...state,
        isWorkoutStarted: true,
        workoutStartTime: action.startTime,
        isWorkoutPaused: false,
        totalPausedTime: 0,
        pauseStartTime: null,
        workoutElapsedTime: 0,
      };
      
    case TIMER_ACTIONS.PAUSE_WORKOUT:
      return {
        ...state,
        isWorkoutPaused: true,
        pauseStartTime: action.pauseTime,
      };
      
    case TIMER_ACTIONS.RESUME_WORKOUT:
      return {
        ...state,
        isWorkoutPaused: false,
        totalPausedTime: state.totalPausedTime + action.pauseDuration,
        pauseStartTime: null,
      };
      
    case TIMER_ACTIONS.STOP_WORKOUT:
      return {
        ...state,
        isWorkoutStarted: false,
        workoutStartTime: null,
        workoutElapsedTime: 0,
        isWorkoutPaused: false,
        totalPausedTime: 0,
        pauseStartTime: null,
      };
      
    case TIMER_ACTIONS.UPDATE_WORKOUT_TIME:
      return {
        ...state,
        workoutElapsedTime: action.elapsed,
      };
      
    case TIMER_ACTIONS.SET_APP_STATE:
      return {
        ...state,
        appState: action.appState,
      };
      
    case TIMER_ACTIONS.INITIALIZE_FROM_STORAGE:
      return {
        ...state,
        ...action.timerState,
      };
      
    default:
      return state;
  }
}

export function TimerProvider({ children }) {
  const [state, dispatch] = useReducer(timerReducer, initialState);
  
  // Get settings - make sure SettingsProvider wraps TimerProvider in App.js
  const { 
    getDefaultRestTime, 
    shouldSendRestTimerNotifications,
    shouldVibrate 
  } = useSettings();

  // Update default rest time when settings change
  useEffect(() => {
    const defaultTime = getDefaultRestTime();
    if (defaultTime !== state.defaultRestTime) {
      dispatch({
        type: TIMER_ACTIONS.SET_DEFAULT_REST_TIME,
        seconds: defaultTime,
      });
    }
  }, [getDefaultRestTime]);

  // Vibration helper
  const triggerVibration = (pattern = "light") => {
    if (!shouldVibrate()) return;
    
    switch (pattern) {
      case "light":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case "medium":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case "success":
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case "strong":
        Vibration.vibrate([0, 300, 100, 300]);
        break;
      default:
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Initialize from background state on app start
  useEffect(() => {
    const initializeFromBackground = async () => {
      try {
        const storedRestTimerEnd = await AsyncStorage.getItem('@rest_timer_end');
        if (storedRestTimerEnd) {
          const endTime = new Date(storedRestTimerEnd);
          const now = new Date();
          const timeLeft = Math.floor((endTime - now) / 1000);

          if (timeLeft > 0) {
            dispatch({
              type: TIMER_ACTIONS.INITIALIZE_FROM_STORAGE,
              timerState: {
                restTimer: timeLeft,
                isRestTimerActive: true,
                restTimerEndTime: endTime,
              }
            });
          } else {
            // Timer finished while app was closed
            await AsyncStorage.removeItem('@rest_timer_end');
            triggerVibration("strong");
            Alert.alert(
              "Rest Complete!",
              "Your rest period finished while the app was closed"
            );
          }
        }
        
        // Initialize workout state if needed
        const workoutBackgroundTime = await AsyncStorage.getItem("@workout_background_time");
        if (workoutBackgroundTime) {
          // Handle workout restoration logic here if needed
          await AsyncStorage.removeItem("@workout_background_time");
        }
        
      } catch (error) {
        console.error('Error loading background timer state:', error);
      }
    };

    initializeFromBackground();
  }, []);

  // Rest timer countdown effect
  useEffect(() => {
    let interval = null;
    if (state.isRestTimerActive && state.restTimer > 0) {
      interval = setInterval(() => {
        const newTime = state.restTimer - 1;
        
        if (newTime <= 0) {
          // Timer completed
          handleRestTimerComplete();
        } else {
          dispatch({
            type: TIMER_ACTIONS.UPDATE_REST_TIMER,
            seconds: newTime,
          });
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [state.isRestTimerActive, state.restTimer]);

  // Disable rest timer notifications when user turns them off.
  useEffect(() => {
    if (!shouldSendRestTimerNotifications()) {
      NotificationService.cancelRestTimerNotification();
    }
  }, [shouldSendRestTimerNotifications]);

  // Workout timer countdown effect
  useEffect(() => {
    let interval = null;
    if (
      state.isWorkoutStarted &&
      state.workoutStartTime &&
      !state.isWorkoutPaused
    ) {
      interval = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now - state.workoutStartTime) / 1000) - state.totalPausedTime;
        dispatch({
          type: TIMER_ACTIONS.UPDATE_WORKOUT_TIME,
          elapsed: Math.max(0, elapsed),
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [
    state.isWorkoutStarted,
    state.workoutStartTime,
    state.isWorkoutPaused,
    state.totalPausedTime,
  ]);

  // App state management for background/foreground
  useEffect(() => {
    const handleAppStateChange = async (nextAppState) => {
      const prevAppState = state.appState;
      
      dispatch({
        type: TIMER_ACTIONS.SET_APP_STATE,
        appState: nextAppState,
      });

      if (prevAppState.match(/inactive|background/) && nextAppState === 'active') {
        // Coming back to foreground
        await handleAppForeground();
      } else if (nextAppState.match(/inactive|background/)) {
        // Going to background
        await handleAppBackground();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [state.appState, state.isRestTimerActive, state.restTimer]);

  const handleRestTimerComplete = async () => {
    try {
      await AsyncStorage.removeItem('@rest_timer_end');
      await NotificationService.cancelRestTimerNotification();
      
      triggerVibration('strong');
      
      dispatch({
        type: TIMER_ACTIONS.STOP_REST_TIMER,
        defaultTime: getDefaultRestTime(),
      });
    } catch (error) {
      console.error('Error completing rest timer:', error);
    }
  };

  const handleAppBackground = async () => {
    try {
      // Store current rest timer state if active
      if (state.isRestTimerActive && state.restTimer > 0) {
        const now = new Date();
        const endTime = new Date(now.getTime() + state.restTimer * 1000);
        await AsyncStorage.setItem("@rest_timer_end", endTime.toISOString());
        
        // Update end time in state
        dispatch({
          type: TIMER_ACTIONS.UPDATE_REST_END_TIME,
          endTime: endTime,
        });
      }

      // Store workout background time if needed
      if (state.isWorkoutStarted && state.workoutStartTime && !state.isWorkoutPaused) {
        await AsyncStorage.setItem("@workout_background_time", new Date().toISOString());
      }
    } catch (error) {
      console.error('Error handling app background:', error);
    }
  };

  const handleAppForeground = async () => {
    try {
      const now = new Date();
      
      // Handle rest timer restoration
      const storedRestTimerEnd = await AsyncStorage.getItem('@rest_timer_end');
      if (storedRestTimerEnd && state.isRestTimerActive) {
        const endTime = new Date(storedRestTimerEnd);
        const timeLeft = Math.floor((endTime - now) / 1000);

        if (timeLeft <= 0) {
          // Timer finished while in background
          await handleRestTimerComplete();
        } else {
          // Timer still running - update with remaining time
          dispatch({
            type: TIMER_ACTIONS.UPDATE_REST_TIMER,
            seconds: timeLeft,
          });
        }
      }

      // Handle workout timer restoration
      // Handle workout timer restoration
const workoutBackgroundTime = await AsyncStorage.getItem("@workout_background_time");
if (workoutBackgroundTime && state.isWorkoutStarted && !state.isWorkoutPaused) {
  // Simply recalculate elapsed time - don't treat background time as paused time
  const now = new Date();
  const elapsed = Math.floor((now - state.workoutStartTime) / 1000) - state.totalPausedTime;
  
  dispatch({
    type: TIMER_ACTIONS.UPDATE_WORKOUT_TIME,
    elapsed: Math.max(0, elapsed),
  });
  
  await AsyncStorage.removeItem("@workout_background_time");
}
    } catch (error) {
      console.error('Error handling app foreground:', error);
    }
  };

  // Timer control functions
  const startRestTimer = async (minutes) => {
    const seconds = Math.max(LIMITS.MIN_REST_TIMER, Math.min(minutes * 60, LIMITS.MAX_REST_TIMER));
    const endTime = new Date(Date.now() + seconds * 1000);
    
    triggerVibration('medium');
    
    dispatch({
      type: TIMER_ACTIONS.START_REST_TIMER,
      seconds,
      endTime,
    });

    try {
      await AsyncStorage.setItem('@rest_timer_end', endTime.toISOString());
      if (shouldSendRestTimerNotifications()) {
        await NotificationService.scheduleRestTimerNotification(seconds);
      }
    } catch (error) {
      console.error('Error starting rest timer:', error);
    }
  };

  const stopRestTimer = async () => {
    triggerVibration("light");
    
    dispatch({
      type: TIMER_ACTIONS.STOP_REST_TIMER,
      defaultTime: getDefaultRestTime(),
    });
    
    // Clean up stored timer values and notifications
    try {
      await AsyncStorage.removeItem("@rest_timer_end");
      await NotificationService.cancelRestTimerNotification();
    } catch (error) {
      console.error('Error stopping rest timer:', error);
    }
  };

  const adjustRestTimer = async (adjustment) => {
    if (!state.isRestTimerActive) {
      // If timer isn't active, just adjust the display value
      const newTime = Math.max(LIMITS.MIN_REST_TIMER, Math.min(state.restTimer + adjustment, LIMITS.MAX_REST_TIMER));
      dispatch({
        type: TIMER_ACTIONS.ADJUST_REST_TIMER,
        newTime: newTime,
      });
      return;
    }

    triggerVibration("light");
    
    // Calculate new time with limits
    const newTime = Math.max(LIMITS.MIN_REST_TIMER, Math.min(state.restTimer + adjustment, LIMITS.MAX_REST_TIMER));
    
    if (newTime === state.restTimer) return; // No change needed
    
    // Update state
    dispatch({
      type: TIMER_ACTIONS.ADJUST_REST_TIMER,
      newTime: newTime,
    });
    
    // CRITICAL FIX: Update the stored end time when adjusting active timer
    try {
      const newEndTime = new Date(Date.now() + newTime * 1000);
      
      // Store the NEW end time in AsyncStorage
      await AsyncStorage.setItem("@rest_timer_end", newEndTime.toISOString());
      
      // Update the end time in state
      dispatch({
        type: TIMER_ACTIONS.UPDATE_REST_END_TIME,
        endTime: newEndTime,
      });
      
      // Cancel and reschedule notification with new time
      await NotificationService.cancelRestTimerNotification();
      if (shouldSendRestTimerNotifications()) {
        await NotificationService.scheduleRestTimerNotification(newTime);
      }
      
    } catch (error) {
      console.error('Error adjusting rest timer:', error);
    }
  };

  const startWorkout = () => {
    const startTime = new Date();
    triggerVibration('medium');
    dispatch({
      type: TIMER_ACTIONS.START_WORKOUT,
      startTime,
    });
  };

  const pauseWorkout = () => {
    const pauseTime = new Date();
    triggerVibration('light');
    dispatch({
      type: TIMER_ACTIONS.PAUSE_WORKOUT,
      pauseTime,
    });
  };

  const resumeWorkout = () => {
    triggerVibration('light');
    if (state.pauseStartTime) {
      const pauseDuration = Math.floor((new Date() - state.pauseStartTime) / 1000);
      dispatch({
        type: TIMER_ACTIONS.RESUME_WORKOUT,
        pauseDuration,
      });
    }
  };

  const stopWorkout = () => {
    triggerVibration('light');
    dispatch({
      type: TIMER_ACTIONS.STOP_WORKOUT,
    });
  };

  const setDefaultRestTime = (seconds) => {
    dispatch({
      type: TIMER_ACTIONS.SET_DEFAULT_REST_TIME,
      seconds,
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatWorkoutTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const value = {
    // State
    ...state,
    
    // Actions
    startRestTimer,
    stopRestTimer,
    adjustRestTimer,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    stopWorkout,
    setDefaultRestTime,
    
    // Utilities
    formatTime,
    formatWorkoutTime,
    triggerVibration,
  };

  return (
    <TimerContext.Provider value={value}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
}
