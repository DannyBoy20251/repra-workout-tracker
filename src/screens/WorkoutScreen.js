// src/screens/WorkoutScreen.js - ENHANCED WITH COORDINATED ANIMATIONS
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Dimensions,
  Animated,
  LayoutAnimation, // Add this
  UIManager,
  Platform,
  Pressable,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useSettings } from "../contexts/SettingsContext";
import { useTimer } from "../contexts/TimerContext";
import colors from "../theme";
import { typography } from "../theme/typography";
import * as Haptics from "expo-haptics";
import * as Animatable from "react-native-animatable";
import RestDayAnimation from "../components/RestDayAnimation";
import { ActivityIndicator } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import SimplePlanModal from '../components/SimplePlanModal';
import { WorkoutScheduleHelper } from "../utils/WorkoutScheduleHelper";
import RestDaySummary from "../components/RestDaySummary";
import { compareSets, getBestSet } from "../utils/progression";
import { buildExerciseHistoryIndex, getExerciseHistoryFromIndex } from "../utils/workoutHistory";
import { buildWorkoutSignature } from "../utils/workoutSignature";
import { LinearGradient } from 'expo-linear-gradient';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const SCREEN_WIDTH = Dimensions.get("window").width;
const STORAGE_KEY = "@workout_plans";
const CURRENT_PLAN_KEY = "@current_plan_id";
const WORKOUT_HISTORY_KEY = "@workout_history";
const WORKOUT_SESSION_KEY = "@current_workout_session";
const SELECTED_WORKOUT_OVERRIDE_KEY = "@selected_workout_override";
// Keep an active session alive for 6 hours unless the user explicitly switches workouts
const SESSION_TIMEOUT = 6 * 60 * 60 * 1000;
// Temporary product override: keep rest timer manual-only until auto-start behavior is revisited.
const AUTO_START_REST_TIMER_TEMP_DISABLED = true;

const LIMITS = {
  MAX_SETS_PER_EXERCISE: 20,
  MAX_REPS: 999,
  MAX_WEIGHT: 9999,
  REST_TIMER_ADJUSTMENT: 30,
};

// Enhanced Empty State Component with Animation
const AnimatedEmptyState = React.memo(({ onSelectDifferent }) => {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const containerScale = useRef(new Animated.Value(0.8)).current;
  const iconRotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Coordinated entrance animation
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(containerOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(containerScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
      ]),
      Animated.timing(iconRotation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const rotateInterpolate = iconRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '5deg'],
  });

  return (
    <Animated.View 
      style={[
        styles.emptyState,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        }
      ]}
    >
      <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
        <LinearGradient
          colors={colors.gradients.neutral}
          style={styles.emptyStateIcon}
        >
          <Ionicons name="calendar-outline" size={60} color="white" />
        </LinearGradient>
      </Animated.View>
      
      <Text style={styles.emptyStateTitle}>No Workout Scheduled</Text>
      <Text style={styles.emptyStateText}>
        No workout is scheduled for today. Tap the swap icon to choose a different workout.
      </Text>
      
      <TouchableOpacity
        style={styles.selectWorkoutButton}
        onPress={onSelectDifferent}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[colors.primary, colors.primary + 'DD']}
          style={styles.selectWorkoutButtonGradient}
        >
          <Ionicons name="swap-horizontal" size={20} color="white" />
          <Text style={styles.selectWorkoutButtonText}>Choose Workout</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
});

// Enhanced No Plan State Component
const AnimatedNoPlanState = React.memo(() => {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const containerScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(containerOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(containerScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View 
      style={[
        styles.emptyState,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        }
      ]}
    >
      <LinearGradient
        colors={colors.gradients.primary}
        style={styles.emptyStateIcon}
      >
        <Ionicons name="fitness-outline" size={60} color="white" />
      </LinearGradient>
      
      <Text style={styles.emptyStateTitle}>No Active Plan</Text>
      <Text style={styles.emptyStateText}>
        Go to Plans to select a workout plan to start tracking your workouts
      </Text>
    </Animated.View>
  );
});

// Enhanced Animated Rest Day Component
const AnimatedRestDayComponent = React.memo(() => {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const containerTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 1,
        duration: 800,
        delay: 100,
        useNativeDriver: true,
      }),
      Animated.timing(containerTranslateY, {
        toValue: 0,
        duration: 800,
        delay: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View 
      style={[
        styles.restDayFullContainer,
        {
          opacity: containerOpacity,
          transform: [{ translateY: containerTranslateY }],
        }
      ]}
    >
      <RestDayAnimation />
      <RestDaySummary />
    </Animated.View>
  );
});

// Updated SwipeableSetRow with proper cleanup (unchanged from original)
const SwipeableSetRow = ({ 
  children, 
  onDelete,
  onCopyPrevious,
  canDelete = true,
  canCopyPrevious = false,
  setIndex,
  exerciseIndex,
  deletionKey,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const heightAnim = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const deleteOpacity = useRef(new Animated.Value(0)).current; // ADD THIS
  const copyOpacity = useRef(new Animated.Value(0)).current;   // ADD THIS

  const maxSwipeLeft = -70;
  const maxSwipeRight = 70;
  const actionThreshold = 50;

  useEffect(() => {
    translateX.setValue(0);
    opacity.setValue(1);
    heightAnim.setValue(1); // Reset height
  }, [deletionKey, setIndex, exerciseIndex]);

  const handleGestureEvent = (event) => {
  const { translationX } = event.nativeEvent;

  const maxRight = canCopyPrevious ? maxSwipeRight : 0;
  const constrainedX = Math.max(
    Math.min(translationX, maxRight), 
    canDelete ? maxSwipeLeft : 0
  );
  
  translateX.setValue(constrainedX);
  
  // Swiping left (negative) - show delete, hide copy
  if (constrainedX < 0 && canDelete) {
    const deleteProgress = Math.max(0, Math.min(1, Math.abs(constrainedX) / actionThreshold));
    deleteOpacity.setValue(deleteProgress);
    copyOpacity.setValue(0); // Hide copy background
  }
  // Swiping right (positive) - show copy, hide delete
  else if (constrainedX > 0 && canCopyPrevious) {
    const copyProgress = Math.max(0, Math.min(1, constrainedX / actionThreshold));
    copyOpacity.setValue(copyProgress);
    deleteOpacity.setValue(0); // Hide delete background
  }
  // At center - hide both
  else {
    deleteOpacity.setValue(0);
    copyOpacity.setValue(0);
  }
};

  const handleStateChange = (event) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX } = event.nativeEvent;
      
      // Swipe left to delete
      if (translationX < -actionThreshold && canDelete) {
        // Animate everything together: slide, fade, AND collapse height
        Animated.parallel([
          Animated.timing(translateX, {
            toValue: -SCREEN_WIDTH,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(heightAnim, {
            toValue: 0,
            duration: 250,
            useNativeDriver: false, // Height can't use native driver
          }),
        ]).start(() => {
          onDelete();
        });
      }
      // Swipe right to copy
      else if (translationX > actionThreshold && canCopyPrevious) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onCopyPrevious();

        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
            tension: 120,
            friction: 10,
          }),
          Animated.timing(copyOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(deleteOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
      // Return to center
      else {
        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }),
          Animated.timing(copyOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(deleteOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  };

  if (!canDelete) {
    return (
      <View style={styles.setRowContainer}>
        <View style={styles.swipeableContent}>
          {children}
        </View>
      </View>
    );
  }

  // Interpolate height and margins to collapse smoothly
  const animatedHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 80], // Approximate height of a set row + margin
  });

  const animatedMargin = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 12], // Match marginBottom from styles
  });

  return (
  <Animated.View 
    style={[
      styles.setRowContainer,
      {
        height: animatedHeight,
        marginBottom: animatedMargin,
        overflow: 'hidden',
      }
    ]}
  >
    {/* Conditionally render EITHER delete OR copy background based on translateX */}
    {canDelete && (
      <Animated.View style={[
        styles.deleteActionContainer, 
        { 
          opacity: deleteOpacity,
        }
      ]}>
        <View style={styles.deleteAction}>
          <Ionicons name="trash-outline" size={20} color="white" />
          <Text style={styles.deleteActionText}>Delete</Text>
        </View>
      </Animated.View>
    )}
    
    {canCopyPrevious && (
      <Animated.View style={[
        styles.copyActionContainer, 
        { 
          opacity: copyOpacity,
        }
      ]}>
        <View style={styles.copyAction}>
          <Ionicons name="copy-outline" size={20} color="white" />
          <Text style={styles.copyActionText}>Last{"\n"}Set</Text>
        </View>
      </Animated.View>
    )}
      
      <PanGestureHandler
        onGestureEvent={handleGestureEvent}
        onHandlerStateChange={handleStateChange}
        activeOffsetX={[-10, 10]}
      >
        <Animated.View
          style={[
            styles.swipeableContent,
            {
              transform: [{ translateX }],
              opacity,
            },
          ]}
        >
          {children}
        </Animated.View>
      </PanGestureHandler>
    </Animated.View>
  );
};


const AnimatedSetNumber = ({ number, exerciseIndex, setIndex }) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const previousNumber = useRef(null); // Initialize to null instead of number
  const [displayNumber, setDisplayNumber] = useState(number);

  useEffect(() => {
    // Only animate if we have a previous number AND it's different
    if (previousNumber.current !== null && previousNumber.current !== number) {
      // Animate out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.7,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Update display number after fade out
        setDisplayNumber(number);
        
        // Animate back in
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }),
        ]).start();
      });
    } else {
      // First render - just set the number without animation
      setDisplayNumber(number);
    }
    
    previousNumber.current = number;
  }, [number]);

  return (
    <Animated.Text 
      style={[
        styles.setNumber,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }
      ]}
    >
      {displayNumber}
    </Animated.Text>
  );
};

// Long Press Exercise Card Component (unchanged from original)
const LongPressExerciseCard = ({ children, onLongPress, exerciseName }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const longPressTimer = useRef(null);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      tension: 150,
      friction: 8,
    }).start();

    longPressTimer.current = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      handleLongPress();
    }, 800);
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 150,
      friction: 8,
    }).start();

    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleLongPress = () => {
    Alert.alert(
      "Delete Exercise",
      `Are you sure you want to remove "${exerciseName}" from this workout?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: onLongPress,
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.exerciseCard,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
};

const HistoryItemButton = React.memo(({ setData, index, weightUnit, onPress }) => (
  <TouchableOpacity
    key={index}
    style={[
      styles.historyItem,
      index === 0 && styles.mostRecentHistory
    ]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={styles.historyDate}>
      {new Date(setData.date + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}
    </Text>
    <Text style={styles.historyWeight} numberOfLines={1}>
      {setData.weight} {weightUnit}
    </Text>
    <Text style={styles.historyReps}>
      {setData.reps} reps
    </Text>
    {index === 0 && (
      <View style={styles.recentBadge}>
        <Text style={styles.recentBadgeText}>Recent</Text>
      </View>
    )}
  </TouchableOpacity>
));

// Enhanced Exercise Card with Staggered Animation
const AnimatedExerciseCard = React.memo(({ 
  exercise, 
  exerciseIndex, 
  children, 
  delay = 0 
}) => {
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslateY = useRef(new Animated.Value(30)).current;
  const cardScale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 600,
        delay: delay + exerciseIndex * 100,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 600,
        delay: delay + exerciseIndex * 100,
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        delay: delay + exerciseIndex * 100,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();
  }, [exerciseIndex, delay]);

  return (
    <Animated.View
      style={{
        opacity: cardOpacity,
        transform: [
          { translateY: cardTranslateY },
          { scale: cardScale }
        ],
      }}
    >
      {children}
    </Animated.View>
  );
});

export default function WorkoutScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    getWeightUnit,
    getDefaultRestTime,
    shouldAutoStartRestTimer,
    shouldVibrate,
    convertWeight,
    shouldTrackWorkoutTime,
  } = useSettings();

  const {
    restTimer,
    isRestTimerActive,
    startRestTimer,
    stopRestTimer,
    adjustRestTimer,
    startWorkout,
    isWorkoutStarted,
    workoutElapsedTime,
    isWorkoutPaused,
    pauseWorkout,
    resumeWorkout,
    stopWorkout,
    formatWorkoutTime,
  } = useTimer();

  // Enhanced state for progressive overload
  const [currentPlan, setCurrentPlan] = useState(null);
  const [todaysWorkout, setTodaysWorkout] = useState(null);
  const [workoutSets, setWorkoutSets] = useState({});
  const [completedSets, setCompletedSets] = useState(new Set());
  const [exerciseCompletionOverrides, setExerciseCompletionOverrides] = useState({});
  const [sessionSource, setSessionSource] = useState(null);
  const [exerciseHistories, setExerciseHistories] = useState({});
  const [showWeightHistories, setShowWeightHistories] = useState({});
  const [workoutCompleted, setWorkoutCompleted] = useState(false);
  const [hasDataEntry, setHasDataEntry] = useState(false);
  const [userModifiedSets, setUserModifiedSets] = useState({});
  const [loading, setLoading] = useState(true);
  const [showDaySelector, setShowDaySelector] = useState(false);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [editingExerciseIndex, setEditingExerciseIndex] = useState(null);
  const [selectedCustomDay, setSelectedCustomDay] = useState(null);
  const [isAddingNewExercise, setIsAddingNewExercise] = useState(false);
  const [setDeletionCounter, setSetDeletionCounter] = useState(0);
  // Accordion state
  const [expandedExercises, setExpandedExercises] = useState(new Set());
  const [exerciseFilter, setExerciseFilter] = useState("all");
  const [showExerciseFilters, setShowExerciseFilters] = useState(false);
  const [isExerciseFilterOpen, setIsExerciseFilterOpen] = useState(false);
  const [kebabOpenIndex, setKebabOpenIndex] = useState(null);
  const [kebabPosition, setKebabPosition] = useState({ top: 100, right: 40 });
  const kebabAnchors = useRef(new Map());
  const EXPANDED_EXERCISES_KEY = "@expanded_exercises";

  // Auto-save state
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle'); // 'idle', 'saving', 'saved'
  const autoSaveTimeoutRef = useRef(null);
  const lastSavedDataRef = useRef(null);
  const workoutSignatureRef = useRef('');
  const latestAutoSaveStateRef = useRef({
    todaysWorkout: null,
    workoutSets: {},
    hasDataEntry: false,
    isWorkoutStarted: false,
    workoutElapsedTime: 0,
    completedSets: new Set(),
    exerciseCompletionOverrides: {},
    sessionSource: null,
  });
  const activeHistoryIdRef = useRef(null);
  const handledHistoryLoadRef = useRef(null);

  // Enhanced animation refs
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const restTimerOpacity = useRef(new Animated.Value(0)).current;
  const restTimerTranslateY = useRef(new Animated.Value(20)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(30)).current;
  const completionOpacity = useRef(new Animated.Value(0)).current;
  const exerciseFilterAnim = useRef(new Animated.Value(0)).current;
  // Chevron animation refs for each exercise
  const chevronRotations = useRef(new Map()).current;
  const completionScale = useRef(new Animated.Value(0.8)).current;

  // Auto-save toast animations
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(20)).current;
  const toastScale = useRef(new Animated.Value(0.9)).current;

  const hasInitialized = useRef(false);
  const exerciseFilterOptions = [
    { key: "all", label: "All" },
    { key: "completed", label: "Completed" },
    { key: "incomplete", label: "Incomplete" },
  ];
  const filteredExercises = todaysWorkout?.exercises?.reduce((result, exercise, index) => {
    const isCompleted = !!exerciseCompletionOverrides[index];
    const matchesFilter =
      exerciseFilter === "all" ||
      (exerciseFilter === "completed" && isCompleted) ||
      (exerciseFilter === "incomplete" && !isCompleted);

    if (matchesFilter) {
      result.push({ exercise, index });
    }

    return result;
  }, []) || [];

  useEffect(() => {
    latestAutoSaveStateRef.current = {
      todaysWorkout,
      workoutSets,
      hasDataEntry,
      isWorkoutStarted,
      workoutElapsedTime,
      completedSets,
      exerciseCompletionOverrides,
      sessionSource,
    };
  }, [todaysWorkout, workoutSets, hasDataEntry, isWorkoutStarted, workoutElapsedTime, completedSets, exerciseCompletionOverrides, sessionSource]);

  useEffect(() => {
    workoutSignatureRef.current = buildWorkoutSignature(todaysWorkout?.exercises);
    lastSavedDataRef.current = null;
  }, [todaysWorkout]);

  // Auto-save toast animation functions
  const showSaveToast = useCallback((status) => {
    console.log(`📱 Showing toast with status: ${status}`);
    setAutoSaveStatus(status);

    // Reset animations
    toastOpacity.setValue(0);
    toastTranslateY.setValue(20);
    toastScale.setValue(0.9);

    // Animate in
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(toastScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 7,
      }),
    ]).start();
  }, [toastOpacity, toastTranslateY, toastScale]);

  const hideSaveToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        toValue: 20,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(toastScale, {
        toValue: 0.9,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setAutoSaveStatus('idle');
    });
  }, [toastOpacity, toastTranslateY, toastScale]);

  // Coordinated entrance animation sequence
  const startEntranceAnimation = useCallback(() => {
    // Reset all animations
    headerOpacity.setValue(0);
    restTimerOpacity.setValue(0);
    restTimerTranslateY.setValue(20);
    contentOpacity.setValue(0);
    contentTranslateY.setValue(30);

    const sequence = Animated.sequence([
      // Header appears first
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      // Rest timer slides in
      Animated.parallel([
        Animated.timing(restTimerOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(restTimerTranslateY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
      // Content appears
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateY, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]);

    sequence.start();
  }, [headerOpacity, restTimerOpacity, restTimerTranslateY, contentOpacity, contentTranslateY]);

  // Completion animation
  const startCompletionAnimation = useCallback(() => {
    completionOpacity.setValue(0);
    completionScale.setValue(0.8);

    Animated.parallel([
      Animated.timing(completionOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(completionScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }),
    ]).start();
  }, []);

  // Trigger animations when loading completes
  useEffect(() => {
    if (!loading) {
      startEntranceAnimation();
    }
  }, [loading, startEntranceAnimation]);

  // Trigger completion animation
  useEffect(() => {
    if (workoutCompleted) {
      startCompletionAnimation();
    }
  }, [workoutCompleted, startCompletionAnimation]);

  // Don't reset expanded exercises when workout changes - preserve user's state
  // useEffect(() => {
  //   if (todaysWorkout?.exercises) {
  //     setExpandedExercises(new Set()); // Start with empty set (all collapsed)
  //   }
  // }, [todaysWorkout]);

  // Manage chevron animations for all exercises
  useEffect(() => {
    if (todaysWorkout?.exercises) {
      todaysWorkout.exercises.forEach((_, idx) => {
        if (!chevronRotations.has(idx)) {
          chevronRotations.set(idx, new Animated.Value(0)); // Start collapsed
        }
        const isExpanded = expandedExercises.has(idx);
        Animated.timing(chevronRotations.get(idx), {
          toValue: isExpanded ? 1 : 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [expandedExercises, todaysWorkout]);

  // Helper function to get increment based on weight unit
  const getWeightIncrement = () => {
    return getWeightUnit() === "kg" ? 2.5 : 5;
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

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
      default:
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Load current plan and today's workout
  useFocusEffect(
useCallback(() => {
    const load = async () => {
      const loadRequestId = route.params?.loadRequestId;
      const isHistoryLoadRequest =
        route.params?.action === "loadFromHistory" &&
        !!route.params?.workoutData &&
        !!loadRequestId &&
        handledHistoryLoadRef.current !== loadRequestId;

      // Only show loading animation on first mount
      if (!hasInitialized.current || isHistoryLoadRequest) {
        setLoading(true);
      }

      // Restore expanded exercises state
      try {
        const savedExpanded = await AsyncStorage.getItem(EXPANDED_EXERCISES_KEY);
        if (savedExpanded) {
          const expandedArray = JSON.parse(savedExpanded);
          setExpandedExercises(new Set(expandedArray));
          console.log('✅ Restored expanded exercises:', expandedArray);
        }
      } catch (err) {
        console.error('Failed to restore expanded exercises:', err);
      }

      if (isHistoryLoadRequest) {
        handledHistoryLoadRef.current = loadRequestId;
        await loadWorkoutFromHistoryEntry(route.params.workoutData);
        navigation.setParams({
          action: undefined,
          workoutData: undefined,
          loadRequestId: undefined,
        });
      } else {
      await loadTodaysWorkout();
      }

      // Only delay on first mount
      if (!hasInitialized.current || isHistoryLoadRequest) {
        setTimeout(() => {
          setLoading(false);
          if (!hasInitialized.current) {
            hasInitialized.current = true;
          }
        }, isHistoryLoadRequest ? 260 : 200);
      }
    };
    load();
  }, [navigation, route.params?.action, route.params?.loadRequestId, route.params?.workoutData])
);

 const adjustReps = (exerciseIndex, setIndex, increment) => {
    triggerVibration("light");
    setHasDataEntry(true);

    const setKey = `${exerciseIndex}-${setIndex}`;
    setUserModifiedSets(prev => ({
      ...prev,
      [setKey]: {
        ...prev[setKey],
        reps: true
      }
    }));

    setWorkoutSets((prev) => {
      const currentReps = parseInt(prev[exerciseIndex][setIndex].reps) || 0;
      const newReps = Math.max(
        0,
        Math.min(currentReps + increment, LIMITS.MAX_REPS)
      );

      const newSets = {
        ...prev,
        [exerciseIndex]: prev[exerciseIndex].map((set, idx) =>
          idx === setIndex ? { ...set, reps: newReps.toString() } : set
        ),
      };

      return newSets;
    });

    // Trigger auto-save after reps adjustment
    triggerAutoSave();
  };

  const handleSetComplete = (exerciseIndex, setIndex) => {
    const set = workoutSets[exerciseIndex]?.[setIndex];
    if (!set) return;

    const setKey = `${exerciseIndex}-${setIndex}`;
    const userModifications = userModifiedSets[setKey] || {};

    const hasValidReps = set.reps &&
      set.reps.trim() !== "" &&
      parseInt(set.reps.trim()) > 0 &&
      userModifications.reps;

    const hasValidWeight = set.weight &&
      set.weight.trim() !== "" &&
      parseFloat(set.weight.trim()) > 0 &&
      userModifications.weight;

    if (!hasValidReps && !hasValidWeight) return;

    setCompletedSets((prev) => {
      const newCompletedSets = new Set([...prev, setKey]);
      return newCompletedSets;
    });

    // Trigger auto-save after set completion
    triggerAutoSave();

    if (AUTO_START_REST_TIMER_TEMP_DISABLED) {
      return;
    }

    if (
      shouldAutoStartRestTimer() &&
      (!completedSets.has(setKey) || !isRestTimerActive) &&
      (hasValidReps || hasValidWeight)
    ) {
      const defaultRestSeconds = getDefaultRestTime();
      const defaultRestMinutes = defaultRestSeconds / 60;
      startRestTimer(defaultRestMinutes);
    }
  };

  const isExerciseCompleted = (exerciseIndex) => !!exerciseCompletionOverrides[exerciseIndex];

  const getFilledSetCount = (exerciseIndex, sets = workoutSets[exerciseIndex] || []) =>
    sets.filter((set) => {
      const repsValue = typeof set?.reps === "string" ? set.reps.trim() : `${set?.reps ?? ""}`.trim();
      const weightValue = typeof set?.weight === "string" ? set.weight.trim() : `${set?.weight ?? ""}`.trim();
      return repsValue !== "" && weightValue !== "";
    }).length;

  const toggleExerciseCompletion = (exerciseIndex) => {
    const currentlyCompleted = isExerciseCompleted(exerciseIndex);

    triggerVibration(currentlyCompleted ? "light" : "success");

    setExerciseCompletionOverrides((prev) => ({
      ...prev,
      [exerciseIndex]: !currentlyCompleted,
    }));

    if (!currentlyCompleted && expandedExercises.has(exerciseIndex)) {
      toggleExerciseExpansion(exerciseIndex);
    }

    triggerAutoSave();
  };

  const animateExerciseFilters = (toValue, onComplete) => {
    Animated.timing(exerciseFilterAnim, {
      toValue,
      duration: 220,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        onComplete?.();
      }
    });
  };

  const toggleExerciseFilters = () => {
    if (isExerciseFilterOpen) {
      setIsExerciseFilterOpen(false);
      animateExerciseFilters(0, () => setShowExerciseFilters(false));
      return;
    }

    setShowExerciseFilters(true);
    setIsExerciseFilterOpen(true);
    exerciseFilterAnim.setValue(0);
    animateExerciseFilters(1);
  };

  const handleExerciseFilterSelect = (filterKey) => {
    setExerciseFilter(filterKey);
    setIsExerciseFilterOpen(false);
    animateExerciseFilters(0, () => setShowExerciseFilters(false));
  };

  const handleWeightAdjustment = (exerciseIndex, setIndex, adjustment) => {
    const current = parseFloat(workoutSets[exerciseIndex][setIndex].weight) || 0;
    const increment = getWeightIncrement();
    const newWeight = Math.max(0, current + (adjustment * increment));
    
    const setKey = `${exerciseIndex}-${setIndex}`;
    setUserModifiedSets(prev => ({
      ...prev,
      [setKey]: {
        ...prev[setKey],
        weight: true
      }
    }));
    
    handleSetChange(exerciseIndex, setIndex, "weight", newWeight.toString());
  };

  const copyPreviousSet = (exerciseIndex, setIndex) => {
  if (setIndex === 0) return;

  const previousSet = workoutSets[exerciseIndex][setIndex - 1];

  setWorkoutSets((prev) => {
    const newSets = {
      ...prev,
      [exerciseIndex]: prev[exerciseIndex].map((set, idx) =>
        idx === setIndex ? { ...previousSet } : set
      ),
    };

    return newSets;
  });

  // Trigger auto-save after copying previous set
  triggerAutoSave();

  const setKey = `${exerciseIndex}-${setIndex}`;
  setUserModifiedSets(prev => ({
    ...prev,
    [setKey]: {
      weight: true,
      reps: true,
    }
  }));
  
  setHasDataEntry(true);
};

  const fillBestSetFromHistory = (exerciseIndex, historyIndex) => {
  const history = exerciseHistories[exerciseIndex];
  if (!history || !history[historyIndex]) return;
  
  const bestSet = history[historyIndex];
  const sets = workoutSets[exerciseIndex] || [];
  
  // Look for the first set that doesn't have user-entered data
  // Priority: completely empty sets first, then sets with only default reps
  let targetSetIndex = -1;
  
  // First, try to find a completely empty set
  targetSetIndex = sets.findIndex((set, index) => {
    const setKey = `${exerciseIndex}-${index}`;
    const userModifications = userModifiedSets[setKey] || {};
    
    return (!set.weight || set.weight === "") &&
           (!set.reps || set.reps === "") &&
           !userModifications.weight &&
           !userModifications.reps;
  });
  
  // If no completely empty sets, find one that only has default reps (not user-modified)
  if (targetSetIndex === -1) {
    targetSetIndex = sets.findIndex((set, index) => {
      const setKey = `${exerciseIndex}-${index}`;
      const userModifications = userModifiedSets[setKey] || {};
      
      return (!set.weight || set.weight === "") &&
             !userModifications.weight &&
             !userModifications.reps; // Allow sets with default reps but no user modifications
    });
  }
  
  // If still no suitable set found, show the alert
  if (targetSetIndex === -1) {
    Alert.alert("All sets have data", "Clear a set first to fill from history");
    return;
  }
  
  // Fill both weight and reps
  handleSetChange(exerciseIndex, targetSetIndex, "weight", bestSet.weight);
  handleSetChange(exerciseIndex, targetSetIndex, "reps", bestSet.reps);
  triggerVibration("light");
};

  const addSet = (exerciseIndex) => {
    const currentSets = workoutSets[exerciseIndex]?.length || 0;
    if (currentSets >= LIMITS.MAX_SETS_PER_EXERCISE) {
      Alert.alert(
        "Limit Reached",
        "You've reached the maximum number of sets for this exercise."
      );
      return;
    }

    triggerVibration("light");

    setWorkoutSets((prev) => {
      const newSets = {
        ...prev,
        [exerciseIndex]: [...prev[exerciseIndex], { weight: "", reps: "" }],
      };

      return newSets;
    });

    // Trigger auto-save after adding set
    triggerAutoSave();
  };

  // Updated removeSet function
const removeSet = (exerciseIndex, setIndex) => {
  const currentSets = workoutSets[exerciseIndex]?.length || 0;
  if (currentSets <= 1) {
    Alert.alert(
      "Cannot Remove",
      "You must have at least one set per exercise."
    );
    return;
  }

  triggerVibration("medium");

  // Just update state - the SwipeableSetRow handles its own animation now
  setCompletedSets((prev) => {
    const newCompletedSets = new Set();
    prev.forEach((key) => {
      const [exIdx, sIdx] = key.split('-').map(Number);
      if (exIdx === exerciseIndex) {
        if (sIdx < setIndex) {
          newCompletedSets.add(key);
        } else if (sIdx > setIndex) {
          newCompletedSets.add(`${exIdx}-${sIdx - 1}`);
        }
      } else {
        newCompletedSets.add(key);
      }
    });
    return newCompletedSets;
  });

  setUserModifiedSets(prev => {
    const newUserModifiedSets = {};
    Object.entries(prev).forEach(([key, val]) => {
      const [exIdx, sIdx] = key.split("-").map(Number);
      if (exIdx === exerciseIndex) {
        if (sIdx < setIndex) {
          newUserModifiedSets[key] = val;
        } else if (sIdx > setIndex) {
          newUserModifiedSets[`${exIdx}-${sIdx - 1}`] = val;
        }
      } else {
        newUserModifiedSets[key] = val;
      }
    });
    return newUserModifiedSets;
  });

  setWorkoutSets((prev) => {
    const updatedSets = prev[exerciseIndex].filter((_, idx) => idx !== setIndex);
    const newSets = {
      ...prev,
      [exerciseIndex]: updatedSets,
    };

    return newSets;
  });

  // Trigger auto-save after removing set
  triggerAutoSave();

  setSetDeletionCounter(prev => prev + 1);
};

  // NEW: Remove entire exercise function
  const removeExercise = (exerciseIndex) => {
    triggerVibration("success");

    // Remove from workout
    const updatedWorkout = {
      ...todaysWorkout,
      exercises: todaysWorkout.exercises.filter((_, idx) => idx !== exerciseIndex),
    };
    setTodaysWorkout(updatedWorkout);

    // Clean up related state
    setWorkoutSets((prev) => {
      const newSets = { ...prev };
      delete newSets[exerciseIndex];

      // Reindex remaining exercises
      const reindexedSets = {};
      Object.keys(newSets).forEach((key) => {
        const idx = parseInt(key);
        if (idx > exerciseIndex) {
          reindexedSets[idx - 1] = newSets[key];
        } else {
          reindexedSets[key] = newSets[key];
        }
      });

      return reindexedSets;
    });

    // Clean up exercise histories
    setExerciseHistories((prev) => {
      const newHistories = { ...prev };
      delete newHistories[exerciseIndex];
      
      // Reindex remaining histories
      const reindexedHistories = {};
      Object.keys(newHistories).forEach((key) => {
        const idx = parseInt(key);
        if (idx > exerciseIndex) {
          reindexedHistories[idx - 1] = newHistories[key];
        } else {
          reindexedHistories[key] = newHistories[key];
        }
      });
      
      return reindexedHistories;
    });

    // Clean up completed sets
    setCompletedSets((prev) => {
      const newCompletedSets = new Set();
      prev.forEach((key) => {
        const [exIdx, sIdx] = key.split('-').map(Number);
        if (exIdx > exerciseIndex) {
          // Adjust exercise index down by 1
          newCompletedSets.add(`${exIdx - 1}-${sIdx}`);
        } else if (exIdx < exerciseIndex) {
          // Keep unchanged
          newCompletedSets.add(key);
        }
        // Skip sets from deleted exercise
      });
      return newCompletedSets;
    });

    // Trigger auto-save after exercise deletion
    triggerAutoSave();

    // Clean up other state
    setExerciseCompletionOverrides((prev) => {
      const reindexedOverrides = {};
      Object.entries(prev).forEach(([key, value]) => {
        const idx = parseInt(key, 10);
        if (idx < exerciseIndex) {
          reindexedOverrides[idx] = value;
        } else if (idx > exerciseIndex) {
          reindexedOverrides[idx - 1] = value;
        }
      });
      return reindexedOverrides;
    });

    setShowWeightHistories((prev) => {
      const newState = { ...prev };
      delete newState[exerciseIndex];

      // Reindex remaining state
      const reindexedState = {};
      Object.keys(newState).forEach((key) => {
        const idx = parseInt(key);
        if (idx > exerciseIndex) {
          reindexedState[idx - 1] = newState[key];
        } else {
          reindexedState[key] = newState[key];
        }
      });
      
      return reindexedState;
    });
  };


  const restoreSessionState = async (session, customDay = null) => {
    setTodaysWorkout(session.workout);
    setWorkoutSets(session.workoutSets || {});
    setCompletedSets(new Set(session.completedSets || []));
    setExerciseCompletionOverrides(session.exerciseCompletionOverrides || {});
    setHasDataEntry(!!session.hasDataEntry);
    setWorkoutCompleted(!!session.workoutCompleted);
    setUserModifiedSets(session.userModifiedSets || {});
    setSessionSource(session.sessionSource || null);
    setSelectedCustomDay(session.sessionSource === "historyLoad" ? session.workout : customDay);

    activeHistoryIdRef.current = session.historyEntryId || null;
    const historyIndex = await loadHistoryIndex(activeHistoryIdRef.current);
    const histories = {};
    for (let i = 0; i < (session.workout?.exercises?.length || 0); i++) {
      const exercise = session.workout.exercises[i];
      histories[i] = await getExerciseHistory(
        exercise.name,
        activeHistoryIdRef.current,
        historyIndex
      );
    }
    setExerciseHistories(histories);
  };

  const loadWorkoutFromHistoryEntry = async (historyWorkout) => {
    if (!historyWorkout) return;

    const currentPlanId = await AsyncStorage.getItem(CURRENT_PLAN_KEY);
    const hydratedWorkout = buildWorkoutFromHistoryEntry(historyWorkout, currentPlanId);
    const hydratedSets = buildWorkoutSetsFromHistoryEntry(historyWorkout);
    const hasHydratedData = Object.values(hydratedSets).some((sets) =>
      sets.some((set) => {
        const repsValue = typeof set?.reps === "string" ? set.reps.trim() : `${set?.reps ?? ""}`.trim();
        const weightValue = typeof set?.weight === "string" ? set.weight.trim() : `${set?.weight ?? ""}`.trim();
        return repsValue !== "" || weightValue !== "";
      })
    );

    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = null;
    }

    stopWorkout();
    await clearWorkoutSession();

    setWorkoutCompleted(false);
    setHasDataEntry(hasHydratedData);
    setCompletedSets(new Set());
    setExerciseCompletionOverrides({});
    setUserModifiedSets({});
    setShowWeightHistories({});
    setSelectedCustomDay(hydratedWorkout);
    setSessionSource("historyLoad");
    setTodaysWorkout(hydratedWorkout);
    setWorkoutSets(hydratedSets);
    lastSavedDataRef.current = null;
    activeHistoryIdRef.current = null;

    const historyIndex = await loadHistoryIndex(null);
    const histories = {};
    for (let i = 0; i < (hydratedWorkout.exercises?.length || 0); i++) {
      const exercise = hydratedWorkout.exercises[i];
      histories[i] = await getExerciseHistory(exercise.name, null, historyIndex);
    }
    setExerciseHistories(histories);

    await saveWorkoutSession(
      hydratedWorkout,
      hydratedSets,
      new Set(),
      hasHydratedData,
      false,
      {},
      "historyLoad"
    );
  };

  const loadTodaysWorkout = async () => {
  try {
    const todayLocal = new Date();
    todayLocal.setHours(0, 0, 0, 0);
    const todayKey = formatDate(todayLocal);
    const sessionData = await AsyncStorage.getItem(WORKOUT_SESSION_KEY);
    const currentPlanId = await AsyncStorage.getItem(CURRENT_PLAN_KEY);
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const plans = stored ? JSON.parse(stored) : [];
    const plan = currentPlanId
      ? plans.find((p) => p.id === currentPlanId) || null
      : null;

    setCurrentPlan(plan);

    if (sessionData) {
      const session = JSON.parse(sessionData);
      const now = Date.now();
      const planIdsMatch =
        !session.planId ||
        !currentPlanId ||
        session.planId?.toString() === currentPlanId?.toString();

      const isValidSession =
        now - session.timestamp <= SESSION_TIMEOUT &&
        session.workout &&
        session.date === todayKey &&
        planIdsMatch;

      if (isValidSession && session.sessionSource === "historyLoad") {
        await restoreSessionState(session);
        return;
      }
    }

    if (!currentPlanId || !plan) {
      setTodaysWorkout(null);
      setSelectedCustomDay(null);
      setExerciseCompletionOverrides({});
      setSessionSource(null);
      activeHistoryIdRef.current = null;
      return;
    }

    const scheduledWorkout = WorkoutScheduleHelper.getScheduledWorkoutForDate(todayLocal, plan);
    const selectedWorkoutOverride = await loadSelectedWorkoutOverride(
      currentPlanId,
      todayKey,
      plan
    );
    const effectiveWorkout = selectedWorkoutOverride || scheduledWorkout;

    setSelectedCustomDay(selectedWorkoutOverride);

    if (sessionData) {
      const session = JSON.parse(sessionData);
      const now = Date.now();
      const planIdsMatch =
        !session.planId ||
        !currentPlanId ||
        session.planId?.toString() === currentPlanId?.toString();
      
      if (now - session.timestamp <= SESSION_TIMEOUT && 
          planIdsMatch && 
          session.workout &&
          session.date === todayKey) {
        const sessionMatchesSchedule =
          effectiveWorkout && areSameWorkoutDay(session.workout, effectiveWorkout);

        if (!sessionMatchesSchedule) {
          await AsyncStorage.removeItem(WORKOUT_SESSION_KEY);
          activeHistoryIdRef.current = null;
        } else {
        
        if (session.workoutCompleted) {
          const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
          if (historyData) {
            const history = JSON.parse(historyData);
            const workoutExists = history.some(w => w.date === todayKey);
            
            if (!workoutExists) {
              await AsyncStorage.removeItem(WORKOUT_SESSION_KEY);
              setWorkoutCompleted(false);
              setHasDataEntry(false);
              setCompletedSets(new Set());
              setExerciseCompletionOverrides({});
              setSessionSource(null);
              activeHistoryIdRef.current = null;
            } else {
              await restoreSessionState(session, selectedWorkoutOverride);
              return;
            }
          } else {
            await AsyncStorage.removeItem(WORKOUT_SESSION_KEY);
            setSessionSource(null);
            activeHistoryIdRef.current = null;
          }
        } else {
          await restoreSessionState(session, selectedWorkoutOverride);
          return;
        }
        }
      } else {
        await AsyncStorage.removeItem(WORKOUT_SESSION_KEY);
        setSessionSource(null);
        activeHistoryIdRef.current = null;
      }
    } else {
      setSessionSource(null);
      activeHistoryIdRef.current = null;
    }

    // Load scheduled workout or the user's saved override for today
    if (effectiveWorkout) {
      setTodaysWorkout(effectiveWorkout);
      activeHistoryIdRef.current = null;
      setExerciseCompletionOverrides({});
      setSessionSource(null);
      initializeWorkoutSets(effectiveWorkout);
    } else {
      setTodaysWorkout(null);
      setSelectedCustomDay(null);
      setExerciseCompletionOverrides({});
      setSessionSource(null);
      activeHistoryIdRef.current = null;
    }
  } catch (err) {
    console.error("Failed to load today's workout", err);
  }
};


const loadHistoryIndex = async (excludeHistoryId = null) => {
  const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
  const history = historyData ? JSON.parse(historyData) : [];
  return buildExerciseHistoryIndex(history, {
    excludeHistoryId,
    currentWeightUnit: getWeightUnit(),
    convertWeight,
  });
};

const getExerciseHistory = async (exerciseName, excludeHistoryId = null, historyIndex = null) => {
  try {
    const index = historyIndex || (await loadHistoryIndex(excludeHistoryId));
    return getExerciseHistoryFromIndex(index, exerciseName);
  } catch (err) {
    console.error("Failed to load exercise history", err);
    return [];
  }
};

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const areSameWorkoutDay = (left, right) => {
  if (!left || !right) return false;

  if (left.workoutIndex != null && right.workoutIndex != null) {
    return left.workoutIndex === right.workoutIndex;
  }

  return left.dayName === right.dayName;
};

const resolveWorkoutOverride = (plan, override) => {
  if (!plan?.days || !override) return null;

  if (override.workoutIndex != null && plan.days[override.workoutIndex]) {
    return {
      ...plan.days[override.workoutIndex],
      workoutIndex: override.workoutIndex,
    };
  }

  if (!override.dayName) return null;

  const fallbackIndex = plan.days.findIndex((day) => day?.dayName === override.dayName);
  if (fallbackIndex === -1) return null;

  return {
    ...plan.days[fallbackIndex],
    workoutIndex: fallbackIndex,
  };
};

const loadSelectedWorkoutOverride = async (planId, dateKey, plan) => {
  const rawOverride = await AsyncStorage.getItem(SELECTED_WORKOUT_OVERRIDE_KEY);
  if (!rawOverride) return null;

  const parsedOverride = JSON.parse(rawOverride);
  if (
    !parsedOverride ||
    parsedOverride.planId !== planId?.toString() ||
    parsedOverride.date !== dateKey
  ) {
    await AsyncStorage.removeItem(SELECTED_WORKOUT_OVERRIDE_KEY);
    return null;
  }

  const resolvedWorkout = resolveWorkoutOverride(plan, parsedOverride);
  if (!resolvedWorkout) {
    await AsyncStorage.removeItem(SELECTED_WORKOUT_OVERRIDE_KEY);
    return null;
  }

  return resolvedWorkout;
};

const persistSelectedWorkoutOverride = async (planId, dateKey, workout) => {
  if (!planId || !workout) {
    await AsyncStorage.removeItem(SELECTED_WORKOUT_OVERRIDE_KEY);
    return;
  }

  await AsyncStorage.setItem(
    SELECTED_WORKOUT_OVERRIDE_KEY,
    JSON.stringify({
      planId: planId.toString(),
      date: dateKey,
      workoutIndex: workout.workoutIndex ?? null,
      dayName: workout.dayName,
    })
  );
};

const buildWorkoutFromHistoryEntry = (historyWorkout, planId = null) => ({
  dayName: historyWorkout?.workoutName || "Loaded Workout",
  planId: planId != null ? planId.toString() : null,
  workoutIndex: null,
  isLoadedFromHistory: true,
  sourceHistoryId: historyWorkout?.id ?? null,
  exercises: (historyWorkout?.exercises || []).map((exercise) => ({
    name: exercise?.name || "Exercise",
    sets: String(Math.max(exercise?.sets?.length || 1, 1)),
    reps: "",
    weight: "",
  })),
});

const buildWorkoutSetsFromHistoryEntry = (historyWorkout) => {
  const mappedSets = {};

  (historyWorkout?.exercises || []).forEach((exercise, exerciseIndex) => {
    const sourceSets = Array.isArray(exercise?.sets) && exercise.sets.length > 0
      ? exercise.sets
      : [{ weight: "", reps: "" }];

    mappedSets[exerciseIndex] = sourceSets.map((set) => ({
      ...set,
      weight: set?.weight != null ? String(set.weight) : "",
      reps: set?.reps != null ? String(set.reps) : "",
    }));
  });

  return mappedSets;
};

const saveWorkoutSession = async (
  workoutData,
  sets,
  completedSets,
  hasData,
  isCompleted = false,
  completionOverrides = exerciseCompletionOverrides,
  source = sessionSource
) => {
  try {
    const activePlanId =
      currentPlan?.id ??
      workoutData?.planId ??
      workoutData?.planID ??
      null;

    const sessionData = {
      workout: workoutData,
      workoutSets: sets,
      completedSets: Array.from(completedSets),
      exerciseCompletionOverrides: completionOverrides,
      sessionSource: source,
      hasDataEntry: hasData,
      workoutCompleted: isCompleted,
      userModifiedSets: userModifiedSets,
      timestamp: Date.now(),
      date: formatDate(new Date()),
      planId: activePlanId != null ? activePlanId.toString() : null,
      historyEntryId: activeHistoryIdRef.current || null,
    };
    
    await AsyncStorage.setItem(WORKOUT_SESSION_KEY, JSON.stringify(sessionData));
  } catch (error) {
    console.error('Failed to save workout session:', error);
  }
};


const clearWorkoutSession = async () => {
  try {
    await AsyncStorage.removeItem(WORKOUT_SESSION_KEY);
    activeHistoryIdRef.current = null;
  } catch (error) {
    console.error('Failed to clear workout session:', error);
  }
};

const initializeWorkoutSets = async (workout) => {
  if (!workout.exercises || workout.exercises.length === 0) return;

  const initialSets = {};
  const histories = {};

  setUserModifiedSets({});
  setExerciseCompletionOverrides({});
  setSessionSource(null);
  const historyIndex = await loadHistoryIndex(activeHistoryIdRef.current);

  for (let i = 0; i < workout.exercises.length; i++) {
    const exercise = workout.exercises[i];
    const targetSets = parseInt(exercise.sets) || 3;
    const limitedSets = Math.min(targetSets, LIMITS.MAX_SETS_PER_EXERCISE);

    let defaultReps = "";
    if (exercise.reps) {
      const reps = exercise.reps.toString();
      if (reps.includes("-")) {
        defaultReps = reps.split("-")[0].trim();
      } else {
        defaultReps = reps;
      }
    }

    const history = await getExerciseHistory(
      exercise.name,
      activeHistoryIdRef.current,
      historyIndex
    );
    histories[i] = history;

    let prefillWeight = "";
    if (history && history.length > 0 && history[0]?.weight) {
      prefillWeight = history[0].weight;
    }

    initialSets[i] = Array(limitedSets)
      .fill(null)
      .map((_, setIndex) => ({
        weight: "",
        reps: defaultReps || "",
      }));
  }

  setWorkoutSets(initialSets);
  setExerciseHistories(histories);
};

const handleManualStartWorkout = () => {
  if (!isWorkoutStarted) {
    triggerVibration("medium");
    startWorkout();
  }
};

const handleSetChange = (exerciseIndex, setIndex, field, value) => {
  let processedValue = value;

  if (field === "reps") {
    processedValue = value.replace(/[^0-9]/g, "");
    if (parseInt(processedValue) > LIMITS.MAX_REPS) {
      processedValue = LIMITS.MAX_REPS.toString();
    }
  }

  if (field === "weight") {
    processedValue = value.replace(/[^0-9.]/g, "");
    const decimalCount = (processedValue.match(/\./g) || []).length;
    if (decimalCount > 1) {
      return;
    }
    if (parseFloat(processedValue) > LIMITS.MAX_WEIGHT) {
      processedValue = LIMITS.MAX_WEIGHT.toString();
    }
  }

  const isMeaningfulData = processedValue.trim() !== "" &&
    ((field === "reps" && parseInt(processedValue) > 0) ||
     (field === "weight" && parseFloat(processedValue) > 0));

  if (isMeaningfulData) {
    setHasDataEntry(true);
  }

  const setKey = `${exerciseIndex}-${setIndex}`;
  setUserModifiedSets(prev => ({
    ...prev,
    [setKey]: {
      ...prev[setKey],
      [field]: true
    }
  }));

  setWorkoutSets((prev) => {
    const newSets = {
      ...prev,
      [exerciseIndex]: prev[exerciseIndex].map((set, idx) =>
        idx === setIndex ? { ...set, [field]: processedValue } : set
      ),
    };

    return newSets;
  });

  // Trigger auto-save to history (debounced 1s)
  triggerAutoSave();
};


  const toggleWeightHistory = (exerciseIndex) => {
  setShowWeightHistories((prev) => ({
    ...prev,
    [exerciseIndex]: !prev[exerciseIndex],
  }));
};

  // Accordion helper functions
  const toggleExerciseExpansion = async (exerciseIndex) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedExercises((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(exerciseIndex)) {
        newSet.delete(exerciseIndex);
      } else {
        newSet.add(exerciseIndex);
      }

      // Persist the expanded state
      AsyncStorage.setItem(EXPANDED_EXERCISES_KEY, JSON.stringify(Array.from(newSet)))
        .catch(err => console.error('Failed to save expanded exercises:', err));

      return newSet;
    });
  };

  const toggleKebab = (exerciseIndex) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (kebabOpenIndex === exerciseIndex) {
      setKebabOpenIndex(null);
      return;
    }

    const anchor = kebabAnchors.current.get(exerciseIndex);
    if (!anchor) {
      setKebabOpenIndex(exerciseIndex);
      return;
    }

    anchor.measureInWindow((x, y, width, height) => {
      const MENU_GAP = 8;
      const EST_MENU_HEIGHT = 115;
      const screenHeight = Dimensions.get('window').height;

      // Position below button by default
      let top = y + height + MENU_GAP;

      // Align menu's right edge to button's right edge
      let right = SCREEN_WIDTH - (x + width);
      right = Math.max(20, right);

      // Flip above if would go off bottom
      if (top + EST_MENU_HEIGHT > screenHeight - 20) {
        top = Math.max(20, y - EST_MENU_HEIGHT - MENU_GAP);
      }

      setKebabPosition({ top, right });
      setKebabOpenIndex(exerciseIndex);
    });
  };

  const closeKebab = () => {
    setKebabOpenIndex(null);
  };


  const handleEditExerciseName = (exerciseIndex, currentName) => {
  // Immediate haptic feedback
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  
  // Batch state updates
  requestAnimationFrame(() => {
    setEditingExerciseIndex(exerciseIndex);
    setIsAddingNewExercise(false);
    setShowExercisePicker(true);
  });
};

  // NEW: Handle adding a new exercise
  const handleAddNewExercise = () => {
    setIsAddingNewExercise(true);
    setEditingExerciseIndex(null);
    setShowExercisePicker(true);
    triggerVibration("light");
  };

  const handleExerciseSelected = async (exerciseName) => {
    if (exerciseName === null) {
      setShowExercisePicker(false);
      setEditingExerciseIndex(null);
      setIsAddingNewExercise(false);
      return;
    }
    
    if (isAddingNewExercise) {
      // Adding a new exercise to the workout
      const newExercise = {
        name: exerciseName,
        sets: "3",
        reps: "",
        weight: ""
      };
      
      const updatedWorkout = {
        ...todaysWorkout,
        exercises: [...todaysWorkout.exercises, newExercise]
      };
      
      setTodaysWorkout(updatedWorkout);
      
      // Initialize sets for the new exercise
      const newExerciseIndex = updatedWorkout.exercises.length - 1;
      const history = await getExerciseHistory(
        exerciseName,
        activeHistoryIdRef.current
      );
      
      setExerciseHistories(prev => ({
        ...prev,
        [newExerciseIndex]: history
      }));
      
      // Initialize workout sets for the new exercise
      const targetSets = 3; // Default to 3 sets
      const newExerciseSets = Array(targetSets).fill(null).map(() => {
        // Auto-fill with last session's weight if available
        if (history && history.length > 0) {
          const lastSession = history[0];
          if (lastSession.weight) {
            return {
              weight: lastSession.weight,
              reps: "",
            };
          }
        }
        return { weight: "", reps: "" };
      });
      
      setWorkoutSets(prev => ({
        ...prev,
        [newExerciseIndex]: newExerciseSets
      }));

    } else if (editingExerciseIndex !== null) {
      // Editing existing exercise name
      const updatedWorkout = {
        ...todaysWorkout,
        exercises: todaysWorkout.exercises.map((exercise, index) =>
          index === editingExerciseIndex ? { ...exercise, name: exerciseName } : exercise
        ),
      };

      setTodaysWorkout(updatedWorkout);

      const newHistory = await getExerciseHistory(
        exerciseName,
        activeHistoryIdRef.current
      );
      setExerciseHistories((prev) => ({
        ...prev,
        [editingExerciseIndex]: newHistory,
      }));

      setShowWeightHistories((prev) => ({
        ...prev,
        [editingExerciseIndex]: false,
      }));
    }

    // Trigger auto-save after adding/editing exercise
    triggerAutoSave();

    setShowExercisePicker(false);
    setEditingExerciseIndex(null);
    setIsAddingNewExercise(false);
    triggerVibration("success");
  };

  const handleFinishWorkout = async () => {
    if (!todaysWorkout) return;

    const hasValidData = Object.values(workoutSets).some((sets) =>
      sets.some((set) => set.reps || set.weight)
    );

    if (!hasValidData) {
      Alert.alert(
        "No Data",
        "Please enter at least some reps or weight before saving your workout."
      );
      return;
    }

    if (!shouldTrackWorkoutTime() || isWorkoutStarted) {
      saveWorkoutData();
      return;
    }

    if (!isWorkoutStarted && hasDataEntry) {
      Alert.alert(
        "Workout Timer Not Started",
        "You entered workout data but didn't start the timer. Your workout duration will be recorded as 0 minutes. Would you like to save anyway?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Save Anyway", onPress: saveWorkoutData },
        ]
      );
      return;
    }

    saveWorkoutData();
  };

  // Auto-save workout to history with debounce
  const autoSaveToHistory = useCallback(async () => {
    const state = latestAutoSaveStateRef.current;
    if (!state?.todaysWorkout) {
      console.log('ƒ?O No workout to save');
      return;
    }

    // Check if there's any meaningful data entered
    const hasMeaningfulData = Object.values(state.workoutSets || {}).some((sets) =>
      sets.some((set) => set.reps || set.weight)
    );

    if (!hasMeaningfulData) {
      console.log('ƒ?O No meaningful data to save');
      return;
    }

    // Check if data has actually changed
    const currentData = JSON.stringify({
      workoutSets: state.workoutSets,
      workoutSignature: workoutSignatureRef.current,
    });
    if (currentData === lastSavedDataRef.current) {
      console.log('ƒ?-‹,? No changes detected, skipping save');
      return; // No changes, skip save
    }

    try {
      console.log('💾 Auto-saving workout to history...');
      showSaveToast('saving');

      // Minimum display time for "saving" status (400ms)
      const minDisplayTime = new Promise(resolve => setTimeout(resolve, 400));

      const workoutData = {
        id: Date.now().toString(),
        date: formatDate(new Date()),
        workoutName: state.todaysWorkout.dayName,
        exercises: state.todaysWorkout.exercises.map((exercise, exerciseIndex) => ({
          name: exercise.name,
          sets: (state.workoutSets[exerciseIndex] || []).map((set) => ({
            ...set,
            weightUnit: getWeightUnit(),
          })),
        })),
        startTime: new Date(),
        endTime: new Date(),
        duration:
          shouldTrackWorkoutTime() && state.isWorkoutStarted
            ? Math.round(state.workoutElapsedTime / 60)
            : 0,
        weightUnit: getWeightUnit(),
      };

      // Update or create a unique history entry for this in-progress session
      const existingHistory = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      const history = existingHistory ? JSON.parse(existingHistory) : [];

      let historyEntryId = activeHistoryIdRef.current;
      let entryIndex =
        historyEntryId != null
          ? history.findIndex((w) => w.id === historyEntryId)
          : -1;

      if (entryIndex === -1) {
        historyEntryId = historyEntryId ?? workoutData.id;
        history.push({
          ...workoutData,
          id: historyEntryId,
        });
        entryIndex = history.length - 1;
      } else {
        history[entryIndex] = {
          ...history[entryIndex],
          ...workoutData,
          id: historyEntryId,
        };
      }

      activeHistoryIdRef.current = historyEntryId;

      await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(history));
      await saveWorkoutSession(
        state.todaysWorkout,
        state.workoutSets,
        state.completedSets,
        state.hasDataEntry,
        false,
        state.exerciseCompletionOverrides,
        state.sessionSource
      );

      // Wait for minimum display time before showing "saved"
      await minDisplayTime;

      // Update last saved reference
      lastSavedDataRef.current = currentData;

      // Show "Saved!" status
      showSaveToast('saved');

      // Hide toast after delay
      setTimeout(() => {
        hideSaveToast();
      }, 1500);
    } catch (err) {
      console.error("Failed to auto-save workout", err);
      setAutoSaveStatus('idle');
    }
  }, [getWeightUnit, shouldTrackWorkoutTime, showSaveToast, hideSaveToast]);
  // Debounced auto-save trigger
  const triggerAutoSave = useCallback(() => {
    console.log('⏱️ Auto-save triggered, waiting 1 second...');
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      console.log('⏰ 1 second elapsed, calling autoSaveToHistory...');
      autoSaveToHistory();
    }, 1000); // Wait 1 second after last change
  }, [autoSaveToHistory]);

  const saveWorkoutData = async () => {
    triggerVibration("success");

    const workoutData = {
      id: Date.now().toString(),
      date: formatDate(new Date()),
      workoutName: todaysWorkout.dayName,
      exercises: todaysWorkout.exercises.map((exercise, exerciseIndex) => ({
        name: exercise.name,
        sets: (workoutSets[exerciseIndex] || []).map((set) => ({
          ...set,
          weightUnit: getWeightUnit(),
        })),
      })),
      startTime: new Date(),
      endTime: new Date(),
      duration:
        shouldTrackWorkoutTime() && isWorkoutStarted
          ? Math.round(workoutElapsedTime / 60)
          : 0,
      weightUnit: getWeightUnit(),
    };

    try {
      const existingHistory = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      const history = existingHistory ? JSON.parse(existingHistory) : [];

      let historyEntryId = activeHistoryIdRef.current;
      let entryIndex =
        historyEntryId != null
          ? history.findIndex((w) => w.id === historyEntryId)
          : -1;

      if (entryIndex === -1) {
        historyEntryId = workoutData.id;
        history.push({
          ...workoutData,
          id: historyEntryId,
        });
      } else {
        history[entryIndex] = {
          ...history[entryIndex],
          ...workoutData,
          id: historyEntryId,
        };
      }

      activeHistoryIdRef.current = historyEntryId;
      await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(history));

      await saveWorkoutSession(
        todaysWorkout,
        workoutSets,
        completedSets,
        hasDataEntry,
        true,
        exerciseCompletionOverrides,
        sessionSource
      );

      stopWorkout();
      setWorkoutCompleted(true);
    } catch (err) {
      console.error("Failed to save workout", err);
      Alert.alert("Error", "Failed to save workout data");
    }
  };

  const resetWorkout = async () => {
    stopWorkout();
    setWorkoutCompleted(false);
    setHasDataEntry(false);
    setCompletedSets(new Set());
    setExerciseCompletionOverrides({});
    setSessionSource(null);
    
    await clearWorkoutSession();
    
    if (todaysWorkout) {
      console.log('ðŸ”„ Resetting workout, reinitializing sets...');
      await initializeWorkoutSets(todaysWorkout);
    }
  };

  const handleSelectCustomWorkout = async (workout) => {
    await clearWorkoutSession();

    const today = new Date();
    const todayKey = formatDate(today);
    const scheduledWorkout = currentPlan
      ? WorkoutScheduleHelper.getScheduledWorkoutForDate(today, currentPlan)
      : null;
    const isScheduledWorkout = scheduledWorkout && areSameWorkoutDay(workout, scheduledWorkout);

    if (isScheduledWorkout) {
      await AsyncStorage.removeItem(SELECTED_WORKOUT_OVERRIDE_KEY);
      setSelectedCustomDay(null);
    } else {
      await persistSelectedWorkoutOverride(currentPlan?.id, todayKey, workout);
      setSelectedCustomDay(workout);
    }

    setTodaysWorkout(workout);
    setWorkoutCompleted(false);
    setExerciseCompletionOverrides({});
    setSessionSource(null);
    await initializeWorkoutSets(workout);
    setShowDaySelector(false);
  };

  // Don't render anything during initial load to prevent flash
  if (loading) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      {/* Enhanced Header with Coordinated Animation */}
      <Animated.View style={[styles.modernHeader, { opacity: headerOpacity }]}>
        <LinearGradient
          colors={[colors.card, colors.card + 'F0']}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerTextSection}>
              <Text style={styles.headerTitle}>
                {todaysWorkout ? todaysWorkout.dayName : "No Workout Today"}
              </Text>
              <Text style={styles.headerSubtitle}>
                {selectedCustomDay ? "Custom Selection" : "Scheduled for Today"}
              </Text>
            </View>

            <View style={styles.headerActions}>
              {shouldTrackWorkoutTime() &&
                todaysWorkout?.exercises?.length > 0 &&
                !workoutCompleted && 
                !isWorkoutStarted && (
                <TouchableOpacity
                  style={styles.modernStartButton}
                  onPress={handleManualStartWorkout}
                >
                  <LinearGradient
                    colors={[colors.primary, colors.primary + 'DD']}
                    style={styles.startButtonGradient}
                  >
                    <Ionicons name="play" size={14} color="white" />
                    <Text style={styles.startButtonText}>Start</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.modernSwapButton}
                onPress={() => setShowDaySelector(true)}
              >
                <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {todaysWorkout ? (
        <KeyboardAwareScrollView
          style={styles.scrollView}
          enableOnAndroid={true}
          extraScrollHeight={50}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          resetScrollToCoords={null}
          enableAutomaticScroll={true}
          keyboardOpeningTime={0}
          enableResetScrollToCoords={false}
        >
          {workoutCompleted ? (
            <Animated.View 
              style={[
                styles.completionContainer,
                {
                  opacity: completionOpacity,
                  transform: [{ scale: completionScale }],
                }
              ]}
            >
              <Ionicons name="checkmark-circle" size={80} color={colors.primary} />
              <Text style={styles.completionTitle}>Congratulations!</Text>
              <Text style={styles.completionMessage}>
                You crushed your workout today! Time to rest and recover, you've earned it!
              </Text>
              <View style={styles.completionActions}>
                <TouchableOpacity style={styles.startAgainButton} onPress={resetWorkout}>
                  <Text style={styles.startAgainText}>Start Over</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.selectDifferentButton}
                  onPress={() => setShowDaySelector(true)}
                >
                  <Text style={styles.selectDifferentText}>Choose Different Workout</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          ) : todaysWorkout.exercises && todaysWorkout.exercises.length > 0 ? (
            <>
              {/* Enhanced Rest Timer with Animation */}
              <Animated.View 
                style={[
                  styles.modernRestTimerCard,
                  {
                    opacity: restTimerOpacity,
                    transform: [{ translateY: restTimerTranslateY }],
                  }
                ]}
              >
                <LinearGradient
                  colors={[colors.card, colors.surface]}
                  style={styles.restTimerGradient}
                >
                  <Text style={styles.restTimerTitle}>Rest Timer</Text>
                  <View style={styles.restTimerControls}>
                    <TouchableOpacity
                      style={styles.timerAdjustButton}
                      onPress={() => adjustRestTimer(-LIMITS.REST_TIMER_ADJUSTMENT)}
                    >
                      <Text style={styles.timerAdjustText}>-30s</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.modernRestTimerDisplay,
                        isRestTimerActive && styles.activeRestTimer,
                      ]}
                      onPress={() => {
                        if (isRestTimerActive) {
                          stopRestTimer();
                        } else {
                          const minutesToStart = restTimer / 60;
                          startRestTimer(minutesToStart);
                        }
                      }}
                    >
                      <LinearGradient
                        colors={
                          isRestTimerActive
                            ? [colors.error, colors.errorDark]
                            : [colors.primary, colors.primary + 'DD']
                        }
                        style={styles.restTimerCircle}
                      >
                        <Ionicons 
                          name={isRestTimerActive ? "stop" : "hourglass-outline"} 
                          size={18} 
                          color="white" 
                        />
                        <Text style={styles.restTimerDisplayText}>
                          {formatTime(restTimer)}
                        </Text>
                        <Text style={styles.restTimerAction}>
                          {isRestTimerActive ? "Stop" : "Start"}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.timerAdjustButton}
                      onPress={() => adjustRestTimer(LIMITS.REST_TIMER_ADJUSTMENT)}
                    >
                      <Text style={styles.timerAdjustText}>+30s</Text>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </Animated.View>

              {/* Enhanced Exercises with Staggered Animation */}
              <Animated.View 
                style={[
                  {
                    opacity: contentOpacity,
                    transform: [{ translateY: contentTranslateY }],
                  }
                ]}
              >
                <View style={styles.exerciseFilterSection}>
                  <View style={styles.exerciseFilterHeader}>
                    <View>
                      <Text style={styles.exerciseFilterTitle}>Exercises</Text>
                      <Text style={styles.exerciseFilterSubtitle}>
                        {filteredExercises.length} of {todaysWorkout.exercises.length} shown
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.exerciseFilterButton,
                        isExerciseFilterOpen && styles.exerciseFilterButtonActive,
                      ]}
                      onPress={toggleExerciseFilters}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="filter-outline"
                        size={16}
                        color={isExerciseFilterOpen ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.exerciseFilterButtonText,
                          isExerciseFilterOpen && styles.exerciseFilterButtonTextActive,
                        ]}
                      >
                        {exerciseFilterOptions.find((option) => option.key === exerciseFilter)?.label || "All"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {showExerciseFilters && (
                    <Animated.View
                      style={[
                        styles.exerciseFilterAnimatedWrap,
                        {
                          opacity: exerciseFilterAnim,
                          maxHeight: exerciseFilterAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 76],
                          }),
                          transform: [
                            {
                              translateY: exerciseFilterAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-8, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.exerciseFilterChips}>
                        {exerciseFilterOptions.map((option) => {
                          const isActive = option.key === exerciseFilter;

                          return (
                            <TouchableOpacity
                              key={option.key}
                              style={[
                                styles.exerciseFilterChip,
                                isActive && styles.exerciseFilterChipActive,
                              ]}
                              onPress={() => handleExerciseFilterSelect(option.key)}
                              activeOpacity={0.8}
                            >
                              <Text
                                style={[
                                  styles.exerciseFilterChipText,
                                  isActive && styles.exerciseFilterChipTextActive,
                                ]}
                              >
                                {option.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </Animated.View>
                  )}
                </View>

                {filteredExercises.length > 0 ? filteredExercises.map(({ exercise, index }) => (
                  <AnimatedExerciseCard
                    key={index}
                    exercise={exercise}
                    exerciseIndex={index}
                    delay={300} // Start after rest timer
                  >
                    {renderExercise(exercise, index)}
                  </AnimatedExerciseCard>
                )) : (
                  <View style={styles.exerciseFilterEmptyState}>
                    <Ionicons name="layers-outline" size={20} color={colors.textMuted} />
                    <Text style={styles.exerciseFilterEmptyTitle}>No exercises match this filter</Text>
                    <Text style={styles.exerciseFilterEmptyText}>
                      Try switching to a different filter to see the rest of this workout.
                    </Text>
                  </View>
                )}

                {/* Enhanced Add Exercise Button with Animation */}
                <View style={styles.modernAddExerciseContainer}>
                  <TouchableOpacity
                    style={styles.modernAddExerciseButton}
                    onPress={handleAddNewExercise}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={[colors.card, colors.surface]}
                      style={styles.addExerciseGradient}
                    >
                      <View style={styles.addExerciseContent}>
                        <View style={styles.addExerciseIconWrapper}>
                          <LinearGradient
                            colors={[colors.primary, colors.primary + 'DD']}
                            style={styles.addExerciseIconGradient}
                          >
                            <Ionicons name="add" size={20} color="white" />
                          </LinearGradient>
                        </View>
                        <View style={styles.addExerciseTextWrapper}>
                          <Text style={styles.addExerciseTitle}>Add Exercise</Text>
                          <Text style={styles.addExerciseSubtitle}>Customize your workout session</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>

                <View style={styles.bottomPadding} />
              </Animated.View>
            </>
          ) : (
            <AnimatedRestDayComponent />
          )}
        </KeyboardAwareScrollView>
      ) : !currentPlan ? (
        <AnimatedNoPlanState />
      ) : (
        <AnimatedEmptyState onSelectDifferent={() => setShowDaySelector(true)} />
      )}

      {/* Auto-save Toast Notification */}
      {autoSaveStatus !== 'idle' && (
        <Animated.View
          style={[
            styles.autoSaveToast,
            {
              opacity: toastOpacity,
              transform: [
                { translateY: toastTranslateY },
                { scale: toastScale },
              ],
            }
          ]}
        >
          <LinearGradient
            colors={
              autoSaveStatus === 'saved'
                ? colors.gradients.success
                : [colors.card, colors.surface]
            }
            style={styles.toastGradient}
          >
            {autoSaveStatus === 'saving' ? (
              <>
                <ActivityIndicator size="small" color={colors.text} />
                <Text style={styles.toastText}>Saving...</Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="white" />
                <Text style={[styles.toastText, { color: 'white' }]}>Saved!</Text>
              </>
            )}
          </LinearGradient>
        </Animated.View>
      )}

      {/* Global Kebab Menu - Always on top */}
      <Modal
        visible={kebabOpenIndex !== null && todaysWorkout?.exercises?.[kebabOpenIndex] != null}
        animationType="fade"
        transparent
      >
        <TouchableOpacity
          style={styles.kebabBackdrop}
          activeOpacity={1}
          onPress={closeKebab}
        />
        <View style={[styles.kebabMenu, {
          position: 'absolute',
          top: kebabPosition.top,
          right: kebabPosition.right
        }]}>
          <TouchableOpacity
            style={styles.kebabMenuItem}
            onPress={() => {
              const targetIndex = kebabOpenIndex;
              closeKebab();
              toggleExerciseCompletion(targetIndex);
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isExerciseCompleted(kebabOpenIndex)
                ? "close-circle-outline"
                : "checkmark-circle-outline"}
              size={18}
              color={colors.text}
            />
            <Text style={styles.kebabMenuText}>
              {isExerciseCompleted(kebabOpenIndex)
                ? "Mark incomplete"
                : "Mark complete"}
            </Text>
          </TouchableOpacity>

          <View style={styles.kebabMenuDivider} />

          <TouchableOpacity
            style={styles.kebabMenuItem}
            onPress={() => {
              const exerciseName = todaysWorkout.exercises[kebabOpenIndex].name;
              closeKebab();
              handleEditExerciseName(kebabOpenIndex, exerciseName);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="swap-horizontal-outline" size={18} color={colors.text} />
            <Text style={styles.kebabMenuText}>Replace exercise</Text>
          </TouchableOpacity>

          <View style={styles.kebabMenuDivider} />

          <TouchableOpacity
            style={styles.kebabMenuItem}
            onPress={() => {
              const exerciseName = todaysWorkout.exercises[kebabOpenIndex].name;
              closeKebab();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              Alert.alert(
                "Delete Exercise",
                `Remove "${exerciseName}"?`,
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => removeExercise(kebabOpenIndex)
                  },
                ]
              );
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={18} color={colors.error} />
            <Text style={[styles.kebabMenuText, { color: colors.error }]}>Delete exercise</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Bottom Sheet Select Workout Modal */}
      <Modal visible={showDaySelector} animationType="slide" transparent>
        <View style={styles.bottomSheetOverlay}>
          <TouchableOpacity
            style={styles.bottomSheetBackdrop}
            activeOpacity={1}
            onPress={() => setShowDaySelector(false)}
          />
          <View style={styles.bottomSheetContainer}>
            {/* Header */}
            <View style={styles.bottomSheetHeader}>
              <View style={styles.modalHeaderLeft}>
                <Text style={styles.bottomSheetTitle}>Switch Workout</Text>
                {currentPlan?.planName ? (
                  <Text style={styles.bottomSheetSubtitle}>{currentPlan.planName}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.compactCloseButton}
                onPress={() => setShowDaySelector(false)}
              >
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView
              style={styles.bottomSheetScrollView}
              contentContainerStyle={styles.modalContentContainer}
              showsVerticalScrollIndicator={false}
            >
              {currentPlan?.days?.map((day, index) => (
                <View key={index} style={styles.dayOptionCard}>
                  {/* Color stripe — transform on a View so layout is stable on first render */}
                  <View style={[styles.dayColorStripe, { backgroundColor: day.color }]}>
                    <View style={styles.dayStripeLabelContainer}>
                      <Text style={styles.dayStripeLabel}>{'DAY ' + (index + 1)}</Text>
                    </View>
                  </View>

                  {/* Card Content */}
                  <View style={styles.dayCardInner}>
                    {/* Tappable header row — TouchableOpacity only wraps the name/count area */}
                    <TouchableOpacity
                      style={styles.dayCardPressable}
                      onPress={() => handleSelectCustomWorkout(day)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.dayCardTopRow}>
                        <Text style={styles.dayCardName} numberOfLines={1}>
                          {day.dayName}
                        </Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                      </View>

                      {day.exercises && day.exercises.length > 0 ? (
                        <View style={styles.exerciseCountPill}>
                          <Ionicons name="barbell-outline" size={11} color={colors.textSecondary} />
                          <Text style={styles.exerciseCountText}>
                            {day.exercises.length} exercise{day.exercises.length !== 1 ? 's' : ''}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.restDayIndicator}>
                          <Ionicons name="bed-outline" size={14} color={colors.textMuted} />
                          <Text style={styles.restDayText}>Rest Day</Text>
                        </View>
                      )}
                    </TouchableOpacity>

                    {/* Chip scroll lives OUTSIDE the TouchableOpacity — zero responder conflict */}
                    {day.exercises && day.exercises.length > 0 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.exerciseChipScroll}
                        contentContainerStyle={styles.exerciseChipScrollContent}
                        nestedScrollEnabled
                      >
                        {day.exercises.map((exercise, exIdx) => (
                          <View key={exIdx} style={styles.exerciseChip}>
                            <Text style={styles.exerciseChipText} numberOfLines={1}>
                              {exercise.name}
                            </Text>
                          </View>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Exercise Picker Modal */}
      <SimplePlanModal
        visible={showExercisePicker}
        onClose={() => setShowExercisePicker(false)}
        initialScreen="ExerciseSelection"
        initialParams={{
          currentExerciseName: editingExerciseIndex !== null ? todaysWorkout?.exercises[editingExerciseIndex]?.name : '',
          onSelectExercise: handleExerciseSelected,
        }}
      />
    </View>
  );

  // Helper function implementations (you'll need to add these from your original file)
  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Accessibility helper for collapsed preview
  function getPreviewA11y(exerciseIndex) {
    const count = workoutSets[exerciseIndex]?.length || 0;
    const hist = exerciseHistories[exerciseIndex]?.[0];
    if (!hist) return `${count} sets. No history yet.`;
    return `${count} sets. Last best: ${hist.weight} ${getWeightUnit()} for ${hist.reps} reps on ${new Date(hist.date + "T00:00:00").toLocaleDateString()}`;
  }

  function renderExercise(exercise, exerciseIndex) {
  const sets = workoutSets[exerciseIndex] || [];
  const exerciseHistory = exerciseHistories[exerciseIndex] || [];
  const showWeightHistory = showWeightHistories[exerciseIndex] || false;
  const weightUnit = getWeightUnit();
  const isExpanded = expandedExercises.has(exerciseIndex);
  const isKebabOpen = kebabOpenIndex === exerciseIndex;
  const exerciseCompleted = isExerciseCompleted(exerciseIndex);
  const filledSetCount = getFilledSetCount(exerciseIndex, sets);

  // Get chevron rotation from centrally-managed refs
  const chevronRotation = chevronRotations.get(exerciseIndex) || new Animated.Value(isExpanded ? 1 : 0);

  const chevronRotateInterpolate = chevronRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  const handleExerciseHeaderPress = () => {
    toggleExerciseExpansion(exerciseIndex);
  };

  const handleExerciseHeaderLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Delete Exercise",
      `Are you sure you want to remove "${exercise.name}" from this workout?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => removeExercise(exerciseIndex),
        },
      ]
    );
  };

  return (
    <>
      {/* Unified Exercise Header Group */}
      <Pressable
        onPress={handleExerciseHeaderPress}
        onLongPress={handleExerciseHeaderLongPress}
        delayLongPress={800}
        style={({ pressed }) => [
          styles.exerciseHeaderGroup,
          exerciseCompleted && styles.exerciseHeaderGroupCompleted,
          isExpanded ? styles.exerciseHeaderGroupExpanded : styles.exerciseHeaderGroupCollapsed,
          pressed && styles.exerciseHeaderGroupPressed,
        ]}
      >
        {/* Primary Header Row */}
        <View
          style={styles.exerciseNameHeaderRow}
        >
          <Text style={styles.exerciseName}>{exercise.name}</Text>

          <View style={styles.headerRightControls}>
            {/* Kebab Menu Button - separate from main touchable area */}
            <View
              ref={(node) => {
                if (node) {
                  kebabAnchors.current.set(exerciseIndex, node);
                }
              }}
              collapsable={false}
            >
              <TouchableOpacity
                style={styles.kebabButton}
                onPress={(e) => {
                  e.stopPropagation();
                  toggleKebab(exerciseIndex);
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="ellipsis-vertical" size={16} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Chevron at the end */}
            <View style={styles.chevronButton}>
              <Animated.View style={{ transform: [{ rotate: chevronRotateInterpolate }] }}>
                <Ionicons name="chevron-forward" size={18} color={colors.text} />
              </Animated.View>
            </View>
          </View>
        </View>

        {/* Hairline Divider & Subheader Row - Only show when collapsed */}
        {!isExpanded && (
          <>
            <View style={styles.headerHairline} />

            {/* Subheader Row */}
            <View style={styles.exerciseSubheaderRow}>
              <View style={styles.subheaderLeft}>
                <Ionicons name="barbell-outline" size={14} color={colors.primary} />
                <Text style={styles.subheaderSetsText}>
                  {filledSetCount}/{sets.length} {sets.length === 1 ? 'set' : 'sets'}
                </Text>
              </View>

              <View style={styles.subheaderRight}>
                {exerciseHistory.length > 0 && exerciseHistory[0].weight && exerciseHistory[0].reps ? (
                  <Text style={styles.subheaderLastText} numberOfLines={1}>
                    Last: {exerciseHistory[0].weight} {weightUnit} × {exerciseHistory[0].reps}
                  </Text>
                ) : (
                  <Text style={styles.subheaderEmptyText}>No history yet</Text>
                )}
              </View>
            </View>
          </>
        )}
      </Pressable>

      {/* Main Exercise Card - Accordion Body */}
      {isExpanded && (
        <View style={[styles.exerciseCard, exerciseCompleted && styles.exerciseCardCompleted]}>
          {/* Action buttons */}
          <View style={styles.exerciseCardHeader}>
            <TouchableOpacity
              style={[
                styles.modernAddSetButton,
                sets.length >= LIMITS.MAX_SETS_PER_EXERCISE && styles.disabledButton,
              ]}
              onPress={() => addSet(exerciseIndex)}
              disabled={sets.length >= LIMITS.MAX_SETS_PER_EXERCISE}
            >
              <Ionicons name="add" size={16} color="white" />
              <Text style={styles.addSetButtonText}>Add Set</Text>
            </TouchableOpacity>
          </View>

        {/* Enhanced History Section */}
        {exerciseHistory.length > 0 && (
          <View style={styles.modernHistoryContainer}>
            <TouchableOpacity
              style={styles.historyToggleButton}
              onPress={() => toggleWeightHistory(exerciseIndex)}
              activeOpacity={0.7}
            >
              <View style={styles.historyIconContainer}>
                <Ionicons name="time-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.historyTextContainer}>
                <Text style={styles.historyMainText}>
                  Last: {exerciseHistory[0]?.weight} {weightUnit} × {exerciseHistory[0]?.reps}
                </Text>
              </View>
              <Ionicons
                name={showWeightHistory ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {showWeightHistory && (
              <View style={styles.historyList} removeClippedSubviews={true}>
                {exerciseHistory.map((setData, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.historyItem,
                      index === 0 && styles.mostRecentHistory
                    ]}
                    onPress={() => fillBestSetFromHistory(exerciseIndex, index)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.historyDate}>
                      {new Date(setData.date + "T00:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <Text style={styles.historyWeight} numberOfLines={1}>
                      {setData.weight} {weightUnit}
                    </Text>
                    <Text style={styles.historyReps}>
                      {setData.reps} reps
                    </Text>
                    {index === 0 && (
                      <View style={styles.recentBadge}>
                        <Text style={styles.recentBadgeText}>Recent</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Modern Sets Header */}
        <View style={styles.modernSetsHeader}>
          <Text style={styles.setHeaderText}>Set</Text>
          <Text style={styles.repsHeaderText}>Reps</Text>
          <Text style={styles.weightHeaderText}>Weight ({weightUnit})</Text>
        </View>

        {/* Enhanced Set Rows */}
        {sets.map((set, setIndex) => {          
          const setKey = `${exerciseIndex}-${setIndex}`;
          const isCompleted = completedSets.has(setKey);
          
          return (
            <SwipeableSetRow
  key={`${exerciseIndex}-${setIndex}-${setDeletionCounter}`}
  exerciseIndex={exerciseIndex}
  setIndex={setIndex}
  canDelete={sets.length > 1}
  canCopyPrevious={setIndex > 0}
  onDelete={() => removeSet(exerciseIndex, setIndex)}
  onCopyPrevious={() => copyPreviousSet(exerciseIndex, setIndex)}
  deletionKey={setDeletionCounter}
>
              <View style={styles.modernSetRow}>
                <View style={styles.setNumberContainer}>
                  <AnimatedSetNumber 
  number={setIndex + 1}
  exerciseIndex={exerciseIndex}
  setIndex={setIndex}
/>
                </View>

                {/* Enhanced Input Sections */}
                <View style={styles.modernInputSection}>
                  <View style={styles.modernInputContainer}>
                    <TouchableOpacity
                      style={styles.modernAdjustButton}
                      onPress={() => adjustReps(exerciseIndex, setIndex, -1)}
                    >
                      <Ionicons name="remove" size={12} color={colors.textSecondary} />
                    </TouchableOpacity>
                    
                    <TextInput
                      style={[styles.modernInput, styles.repsInput]}
                      value={set.reps}
                      onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, "reps", value)}
                      onBlur={() => handleSetComplete(exerciseIndex, setIndex)}
                      placeholder="0"
                      placeholderTextColor={colors.inputPlaceholder}
                      keyboardType="numeric"
                      maxLength={3}
                    />
                    
                    <TouchableOpacity
                      style={styles.modernAdjustButton}
                      onPress={() => adjustReps(exerciseIndex, setIndex, 1)}
                    >
                      <Ionicons name="add" size={12} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.modernInputSection}>
                  <View style={styles.modernInputContainer}>
                    <TouchableOpacity
                      style={styles.modernAdjustButton}
                      onPress={() => handleWeightAdjustment(exerciseIndex, setIndex, -1)}
                    >
                      <Ionicons name="remove" size={12} color={colors.textSecondary} />
                    </TouchableOpacity>
                    
                    <TextInput
                      style={[styles.modernInput, styles.weightInput]}
                      value={set.weight}
                      onChangeText={(value) => handleSetChange(exerciseIndex, setIndex, "weight", value)}
                      onBlur={() => handleSetComplete(exerciseIndex, setIndex)}
                      placeholder={weightUnit}
                      placeholderTextColor={colors.inputPlaceholder}
                      keyboardType="decimal-pad"
                      maxLength={6}
                    />
                    
                    <TouchableOpacity
                      style={styles.modernAdjustButton}
                      onPress={() => handleWeightAdjustment(exerciseIndex, setIndex, 1)}
                    >
                      <Ionicons name="add" size={12} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </SwipeableSetRow>
          );
        })}
        </View>
      )}
    </>
  );
}

  // Add all other function implementations from your original file here:
  // - loadTodaysWorkout, getExerciseHistory, saveWorkoutSession, etc.
  // - handleSetChange, adjustReps, handleSetComplete, etc.
  // - All other helper functions

}

// Enhanced WorkoutScreen Styles - Complete with Animation Support
const styles = StyleSheet.create({
  // Base Layout
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },

  // Enhanced Header Section with Animation Support
  modernHeader: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    elevation: 4,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerGradient: {
    paddingTop: 8,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTextSection: {
    flex: 1,
    marginRight: 16,
  },
  headerTitle: {
    ...typography.titleLarge,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    ...typography.titleSmall,
    color: colors.textSecondary,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  // Enhanced Start Button with Animation Support
  modernStartButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  startButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  startButtonText: {
    ...typography.labelLarge,
    color: "white",
  },

  // Enhanced Swap Button
  modernSwapButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },

  // Enhanced Rest Timer with Animation Support
  modernRestTimerCard: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  restTimerGradient: {
    padding: 20,
  },
  restTimerTitle: {
    ...typography.titleMedium,
    color: colors.text,
    textAlign: "center",
    marginBottom: 16,
  },
  restTimerControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  timerAdjustButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  timerAdjustText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
  },
  modernRestTimerDisplay: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  restTimerCircle: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  restTimerDisplayText: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: "white",
    marginTop: 2,
  },
  restTimerAction: {
    ...typography.labelSmall,
    color: "white",
    opacity: 0.9,
    marginTop: 1,
  },
  activeRestTimer: {
    shadowColor: colors.error,
  },

  // Enhanced Exercise Cards with Animation Support
  exerciseCard: {
    backgroundColor: colors.card,
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  exerciseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  exerciseNameSection: {
    flex: 1,
    marginRight: 16,
  },
  exerciseNameButton: {
    alignSelf: "flex-start",
    position: "relative",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface + '50',
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseName: {
  ...typography.titleLarge,
  fontWeight: "700",
  color: colors.text,
  letterSpacing: 0.3,
},
  editBadge: {
  width: 32,
  height: 32,
  borderRadius: 16,
  backgroundColor: colors.primary + '15',
  justifyContent: "center",
  alignItems: "center",
  borderWidth: 1,
  borderColor: colors.primary + '30',
},

  // Enhanced Add Set Button
  modernAddSetButton: {
  flex: 1, // Add this - allows it to grow
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center", // Center content
  backgroundColor: colors.surfaceElevated, // Neutral instead of red
  paddingHorizontal: 18,
  paddingVertical: 11,
  borderRadius: 14,
  gap: 7,
  borderWidth: 1,
  borderColor: colors.border, // Subtle border
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 2,
},
  addSetButtonText: {
    ...typography.labelMedium,
    color: colors.text, // Use theme text color instead of white
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: colors.border,
    shadowOpacity: 0,
  },

  // Enhanced History Section
  modernHistoryContainer: {
  backgroundColor: colors.surface,
  borderRadius: 18,
  padding: 18,
  marginBottom: 20,
  borderWidth: 1,
  borderColor: colors.border,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 4,
  elevation: 2,
},
  historyToggleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  historyIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '20',
    justifyContent: "center",
    alignItems: "center",
  },
  historyTextContainer: {
    flex: 1,
  },
  historyMainText: {
    ...typography.titleSmall,
    color: colors.text,
    marginBottom: 2,
  },
  historyList: {
    flexDirection: "row",
    marginTop: 12,
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    overflow: 'hidden',
  },
  historyItem: {
    backgroundColor: colors.card,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
    flex: 1,
    maxWidth: "25%",
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 70,
    justifyContent: "center",
    position: "relative",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  mostRecentHistory: {
    borderColor: colors.primary + '40',
    backgroundColor: colors.primary + '10',
  },
  historyDate: {
    ...typography.labelSmall,
    color: colors.textMuted,
    marginBottom: 2,
  },
  historyWeight: {
    ...typography.labelMedium,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  historyReps: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: "center",
  },
  recentBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  recentBadgeText: {
    fontSize: 8,
    color: "white",
    fontWeight: "600",
  },

  // Enhanced Sets Header
  modernSetsHeader: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 16,
  paddingHorizontal: 12,
  paddingVertical: 10,
  backgroundColor: colors.surface + 'CC',
  borderRadius: 14,
  borderWidth: 1,
  borderColor: colors.border + '80',
},
  setHeaderText: {
  ...typography.labelMedium,
  color: colors.textMuted,
  width: 40,
  textAlign: "center",
  textTransform: "uppercase",
},

repsHeaderText: {
  ...typography.labelMedium,
  color: colors.textMuted,
  flex: 1,
  textAlign: "center",
  textTransform: "uppercase",
},

weightHeaderText: {
  ...typography.labelMedium,
  color: colors.textMuted,
  flex: 1,
  textAlign: "center",
  textTransform: "uppercase",
},

  // Enhanced Swipeable Set Rows
  setRowContainer: {
  position: 'relative',
  marginBottom: 14,
  borderRadius: 14,
  overflow: 'hidden',
},
  deleteActionContainer: {
  position: 'absolute',
  right: 0,
  top: 0,
  height: 78, // Add explicit height matching your content
  width: '100%',
  justifyContent: 'center',
  alignItems: 'flex-end',
  backgroundColor: colors.error,
  zIndex: 0,
  borderRadius: 14,
  paddingRight: 20,
},

deleteAction: {
  justifyContent: 'center',
  alignItems: 'center',
  gap: 4,
},
deleteActionText: {
  ...typography.labelSmall,
  color: 'white',
},
  swipeableContent: {
  backgroundColor: colors.surface,
  borderRadius: 14,
  borderWidth: 1.5,
  borderColor: colors.border + 'BB',
  zIndex: 2,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.12,
  shadowRadius: 5,
  elevation: 3,
},

  // Set Row Design
  modernSetRow: {
  flexDirection: "row",
  alignItems: "center",
  paddingVertical: 14,
  paddingHorizontal: 14,
  borderRadius: 14,
},
  setNumberContainer: {
    width: 40,
    alignItems: "center",
    position: "relative",
  },
  setNumber: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
  },

  // Input Sections
  modernInputSection: {
    flex: 1,
    marginHorizontal: 8,
  },
  modernInputContainer: {
  flexDirection: "row",
  alignItems: "center",
  backgroundColor: colors.inputBackground,
  borderRadius: 14,
  borderWidth: 1.5,
  borderColor: colors.inputBorder,
  overflow: "hidden",
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 3,
  elevation: 2,
},
  modernAdjustButton: {
    width: 28,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  modernInput: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    height: 44,
    lineHeight: 20,
    textAlign: "center",
    color: colors.inputText,
    backgroundColor: colors.inputBackground,
    paddingVertical: 12,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  repsInput: {
    // Specific styling for reps input if needed
  },
  weightInput: {
    // Specific styling for weight input if needed
  },

  // Add Exercise Section
  modernAddExerciseContainer: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 20,
  },
  modernAddExerciseButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: colors.primary + "20",
    borderStyle: "dashed",
  },
  addExerciseGradient: {
    padding: 20,
  },
  addExerciseContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  addExerciseIconWrapper: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  addExerciseIconGradient: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  addExerciseTextWrapper: {
    flex: 1,
  },
  addExerciseTitle: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 4,
  },
  addExerciseSubtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },

  // Auto-save toast notification
  autoSaveToast: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    elevation: 9999,
  },
  toastGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: colors.border + '30',
  },
  toastText: {
    ...typography.titleSmall,
    color: colors.text,
  },

  // Enhanced Completion State with Animation Support
  completionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    minHeight: 400,
  },
  completionTitle: {
    ...typography.headlineMedium,
    color: colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  completionMessage: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  completionActions: {
    gap: 16,
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 20,
  },
  startAgainButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    minWidth: 200,
    alignItems: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  startAgainText: {
    ...typography.titleMedium,
    color: "white",
  },
  selectDifferentButton: {
    backgroundColor: "transparent",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.primary + '40',
    minWidth: 200,
    alignItems: "center",
  },
  selectDifferentText: {
    ...typography.titleMedium,
    color: colors.primary,
  },

  // Enhanced Empty State with Animation Support
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    paddingTop: 100,
  },
  emptyStateIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyStateTitle: {
    ...typography.headlineSmall,
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  emptyStateText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: "center",
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  selectWorkoutButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  selectWorkoutButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 8,
  },
  selectWorkoutButtonText: {
    ...typography.titleMedium,
    color: "white",
  },

  // Rest Day Components
  restDayFullContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 20,
  },

  // Enhanced Modal Styles
  bottomSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  bottomSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomSheetContainer: {
    backgroundColor: colors.backgroundElevated,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '82%',
    overflow: 'hidden',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bottomSheetTitle: {
    ...typography.titleMedium,
    color: colors.text,
    fontWeight: '700',
  },
  bottomSheetSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomSheetScrollView: {
    backgroundColor: 'transparent',
  },
  modalHeaderLeft: {
    flex: 1,
    flexDirection: 'column',
  },
  modalIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalContentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  dayOptionCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  dayColorStripe: {
    width: 34,
    alignSelf: 'stretch',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  dayStripeLabelContainer: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  dayStripeLabel: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  dayCardInner: {
    flex: 1,
    paddingBottom: 10,
  },
  dayCardPressable: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dayCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dayCardName: {
    ...typography.titleSmall,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  exerciseCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exerciseCountText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  exerciseChipScroll: {
    marginTop: 4,
  },
  exerciseChipScrollContent: {
    gap: 6,
    paddingLeft: 14,
    paddingRight: 14,
  },
  exerciseChip: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseChipText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    fontSize: 11,
  },
  restDayIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restDayText: {
    ...typography.labelSmall,
    color: colors.textMuted,
    fontStyle: 'italic',
  },

  // Utility Styles
  bottomPadding: {
    height: 100,
  }, // Add after deleteActionText style:
copyActionContainer: {
  position: 'absolute',
  left: 0,
  top: 0,
  height: 78, // Add explicit height matching your content
  width: '100%',
  justifyContent: 'center',
  alignItems: 'flex-start',
  backgroundColor: colors.info,
  zIndex: 0,
  borderRadius: 14,
  paddingLeft: 28,
},

copyAction: {
  justifyContent: 'center',
  alignItems: 'center',
  gap: 4,
},
copyActionText: {
  ...typography.labelSmall,
  color: 'white',
  textAlign: 'center',
},

exerciseHeaderActions: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
},
deleteExerciseButton: {
  width: 44,
  height: 44,
  borderRadius: 22,
  backgroundColor: colors.surface,
  borderWidth: 1.5,
  borderColor: colors.error + '30',
  justifyContent: "center",
  alignItems: "center",
  shadowColor: colors.error,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.15,
  shadowRadius: 4,
  elevation: 3,
},

// New Unified Exercise Header Group Styles
exerciseHeaderGroup: {
  marginHorizontal: 20,
  marginTop: 16,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.border,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.10,
  shadowRadius: 6,
  elevation: 3,
},

exerciseHeaderGroupCompleted: {
  backgroundColor: colors.surface,
  borderColor: colors.success,
  shadowColor: colors.shadow,
  shadowOpacity: 0.10,
},

exerciseHeaderGroupCollapsed: {
  borderRadius: 22,
  marginBottom: 16,
},

exerciseHeaderGroupExpanded: {
  borderTopLeftRadius: 22,
  borderTopRightRadius: 22,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
  marginBottom: 0,
  borderBottomWidth: 0,
},

exerciseHeaderGroupPressed: {
  opacity: 0.95,
},

exerciseNameHeaderRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingHorizontal: 20,
  paddingVertical: 14,
},

headerHairline: {
  height: 1,
  backgroundColor: colors.border + '66',
  marginHorizontal: 12,
},

exerciseSubheaderRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingHorizontal: 16,
  paddingVertical: 10,
  backgroundColor: colors.surface,
  borderBottomLeftRadius: 22,
  borderBottomRightRadius: 22,
},

subheaderLeft: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  minWidth: 70,
},

subheaderRight: {
  flex: 1,
  alignItems: "flex-end",
},

subheaderSetsText: {
  ...typography.labelMedium,
  color: colors.text,
},

subheaderLastText: {
  ...typography.labelMedium,
  color: colors.textSecondary,
},

subheaderEmptyText: {
  ...typography.labelMedium,
  color: colors.textMuted,
  fontStyle: "italic",
},

// Update exerciseCard to connect with header:
exerciseCard: {
  backgroundColor: colors.card,
  marginHorizontal: 20,
  marginBottom: 20,
  borderBottomLeftRadius: 20,
  borderBottomRightRadius: 20,
  padding: 24,
  paddingTop: 20,
  borderWidth: 1,
  borderTopWidth: 0,
  borderColor: colors.border,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.15,
  shadowRadius: 12,
  elevation: 6,
},

exerciseCardCompleted: {
  borderColor: colors.success,
  borderWidth: 1.5,
  shadowColor: colors.success,
  shadowOpacity: 0.14,
},

exerciseCardHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between", // Change from flex-end
  gap: 10,
  marginBottom: 20,
  paddingBottom: 16,
  borderBottomWidth: 1,
  borderBottomColor: colors.border + '50',
},

exerciseFilterSection: {
  marginHorizontal: 20,
  marginTop: 8,
  marginBottom: 2,
},

exerciseFilterHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
},

exerciseFilterTitle: {
  ...typography.titleMedium,
  color: colors.text,
},

exerciseFilterSubtitle: {
  ...typography.bodySmall,
  color: colors.textSecondary,
  marginTop: 2,
},

exerciseFilterButton: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  paddingHorizontal: 14,
  paddingVertical: 10,
  borderRadius: 14,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.border,
},

exerciseFilterButtonActive: {
  borderColor: colors.primary + '55',
  backgroundColor: colors.primary + '10',
},

exerciseFilterButtonText: {
  ...typography.labelMedium,
  color: colors.textSecondary,
  fontWeight: "700",
},

exerciseFilterButtonTextActive: {
  color: colors.primary,
},

exerciseFilterChips: {
  flexDirection: "row",
  gap: 10,
  marginTop: 12,
  marginBottom: 4,
},

exerciseFilterAnimatedWrap: {
  overflow: "hidden",
},

exerciseFilterChip: {
  paddingHorizontal: 14,
  paddingVertical: 9,
  borderRadius: 999,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.border,
},

exerciseFilterChipActive: {
  backgroundColor: colors.primary,
  borderColor: colors.primary,
},

exerciseFilterChipText: {
  ...typography.labelMedium,
  color: colors.textSecondary,
  fontWeight: "700",
},

exerciseFilterChipTextActive: {
  color: "white",
},

exerciseFilterEmptyState: {
  marginHorizontal: 20,
  marginTop: 10,
  marginBottom: 8,
  paddingHorizontal: 18,
  paddingVertical: 18,
  borderRadius: 18,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.border,
  alignItems: "center",
},

exerciseFilterEmptyTitle: {
  ...typography.labelLarge,
  color: colors.text,
  fontWeight: "700",
  marginTop: 8,
},

exerciseFilterEmptyText: {
  ...typography.bodySmall,
  color: colors.textSecondary,
  marginTop: 4,
  textAlign: "center",
},

// Update these existing styles:
exerciseNameButton: {
  flex: 1,
  paddingVertical: 2,
},

exerciseNameButtonExpanded: {
  flex: 1,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: 2,
  gap: 8,
},

exerciseName: {
  ...typography.titleMedium,
  color: colors.text,
  flex: 1,
},

editBadge: {
  width: 28,
  height: 28,
  borderRadius: 14,
  backgroundColor: colors.primary + '20',
  borderWidth: 2,
  borderColor: colors.card,
  justifyContent: "center",
  alignItems: "center",
},

// Accordion & Kebab Menu Styles
headerRightControls: {
  flexDirection: "row",
  alignItems: "center",
  gap: 12,
},

kebabButton: {
  width: 32,
  height: 32,
  borderRadius: 16,
  backgroundColor: colors.surface,
  justifyContent: "center",
  alignItems: "center",
  borderWidth: 1,
  borderColor: colors.border,
},

chevronButton: {
  width: 32,
  height: 32,
  borderRadius: 16,
  backgroundColor: colors.surface,
  justifyContent: "center",
  alignItems: "center",
  borderWidth: 1,
  borderColor: colors.border,
},

kebabBackdrop: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'transparent',
  zIndex: 999,
},

kebabMenu: {
  position: 'absolute',
  // top and right are set dynamically
  backgroundColor: colors.card,
  borderRadius: 12,
  paddingVertical: 8,
  paddingHorizontal: 4,
  minWidth: 180,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.2,
  shadowRadius: 8,
  elevation: 1000,
  zIndex: 1000,
  borderWidth: 1,
  borderColor: colors.border,
},

kebabMenuItem: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: 12,
  paddingHorizontal: 16,
  gap: 12,
},

kebabMenuText: {
  ...typography.bodyMedium,
  color: colors.text,
},

kebabMenuDivider: {
  height: 1,
  backgroundColor: colors.border + '50',
  marginVertical: 4,
},

});

