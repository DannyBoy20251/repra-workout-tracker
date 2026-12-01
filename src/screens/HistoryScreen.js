// src/screens/HistoryScreen.js - ENHANCED WITH COORDINATED ANIMATIONS
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Dimensions,
  SectionList,
  TextInput,
  Animated,
  Share,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSettings } from "../contexts/SettingsContext";
import { WorkoutScheduleHelper, formatDate as formatDateSafe } from "../utils/WorkoutScheduleHelper";
import {
  didPlanScheduleChange,
  getScheduledWorkoutForDateWithHistory,
  loadScheduleHistory,
  recordActivePlanMutation,
} from "../utils/ScheduleHistoryService";
import colors from "../theme";
import { typography } from "../theme/typography";
import * as Haptics from "expo-haptics";
import { TrashService } from "../services/TrashService";
import { NotificationService } from "../services/NotificationService";
import { LinearGradient } from 'expo-linear-gradient';
import { useCustomAlert } from '../components/CustomAlert';
const WORKOUT_HISTORY_KEY = "@workout_history";
const WORKOUT_PLANS_KEY = "@workout_plans";
const CURRENT_PLAN_KEY = "@current_plan_id";
const WORKOUT_SESSION_KEY = "@current_workout_session";

// Ensure helper exposes a formatter even if missing from import cache/hot reload
if (typeof WorkoutScheduleHelper.formatDate !== "function") {
  WorkoutScheduleHelper.formatDate = formatDateSafe;
}

const planHasSchedule = (plan) => {
  if (!plan) return false;

  if (plan.scheduleType === 'weekly') {
    const arr = Array.isArray(plan.weeklySchedule) ? plan.weeklySchedule : [];
    return arr.some((value) => value !== null && value !== undefined);
  }

  if (plan.scheduleType === 'interval') {
    const hasIntervalDays = typeof plan.intervalDays === 'number' && plan.intervalDays > 0;
    const hasStart = !!plan.startDate;
    return hasIntervalDays && hasStart;
  }

  try {
    for (let i = 0; i < 28; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (WorkoutScheduleHelper.getScheduledWorkoutForDate(d, plan)) return true;
    }
  } catch(e) {
    // ignore
  }

  return false;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Clean timeline row for each workout
const HistoryTimelineCard = React.memo(({
  workout,
  index,
  isLastInSection,
  isCurrentSession,
  onPress,
  onDelete,
  shouldTrackWorkoutTime,
  formatDuration,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: Math.min(index * 60, 360),
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 400,
        delay: Math.min(index * 60, 360),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const workoutDate = new Date(workout.date + "T00:00:00");
  const weekday = workoutDate.toLocaleDateString("en-US", { weekday: "long" });
  const day = workoutDate.getDate();
  const month = workoutDate.toLocaleDateString("en-US", { month: "short" });

  const totalExercises = workout.exercises?.length || 0;
  const totalSets =
    workout.exercises?.reduce(
      (total, ex) => total + (ex.sets?.length || 0),
      0
    ) || 0;

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDelete?.();
  };

  const featuredExercises = (workout.exercises || [])
    .map((exercise) => exercise.name)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <Animated.View
      style={[
        styles.timelineRow,
        { opacity: fadeAnim, transform: [{ translateY: translateAnim }] },
      ]}
    >
      <View style={styles.timelineColumn}>
        <View style={styles.timelineDotOuter}>
          <View style={styles.timelineDotInner} />
        </View>
        {!isLastInSection && <View style={styles.timelineLine} />}
      </View>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={[styles.timelineCard, isCurrentSession && styles.timelineCardCurrent]}
      >
        <View style={styles.timelineCardHeader}>
          <View style={styles.timelineTitleBlock}>
            <Text style={styles.timelineDate}>
              {weekday}, {month} {day}
            </Text>
            <Text style={styles.timelineWorkoutName} numberOfLines={1}>
              {workout.workoutName}
            </Text>
            {isCurrentSession && (
              <Text style={styles.currentSessionInlineLabel}>Current session</Text>
            )}
          </View>
          <TouchableOpacity
            onPress={handleDelete}
            style={styles.timelineDeleteButton}
            hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
          >
            <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.timelineMetaRow}>
          {shouldTrackWorkoutTime && workout.duration > 0 && (
            <View style={styles.timelineStat}>
              <View style={styles.timelineStatIcon}>
                <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              </View>
              <Text style={styles.timelineStatValue}>
                {formatDuration(workout.duration)}
              </Text>
              <Text style={styles.timelineStatLabel}>Duration</Text>
            </View>
          )}

          <View style={styles.timelineStat}>
            <View style={styles.timelineStatIcon}>
              <Ionicons name="fitness-outline" size={14} color={colors.textMuted} />
            </View>
            <Text style={styles.timelineStatValue}>{totalExercises}</Text>
            <Text style={styles.timelineStatLabel}>Exercises</Text>
          </View>

          <View style={styles.timelineStat}>
            <View style={styles.timelineStatIcon}>
              <Ionicons name="barbell-outline" size={14} color={colors.textMuted} />
            </View>
            <Text style={styles.timelineStatValue}>{totalSets}</Text>
            <Text style={styles.timelineStatLabel}>Sets</Text>
          </View>
        </View>

        {featuredExercises.length > 0 && (
          <View style={styles.timelineExercisesRow}>
            {featuredExercises.map((exercise, idx) => (
              <View key={`${exercise}-${idx}`} style={styles.timelineExerciseChip}>
                <Ionicons name="barbell-outline" size={11} color={colors.textSecondary} />
                <Text style={styles.timelineExerciseText} numberOfLines={1}>
                  {exercise}
                </Text>
              </View>
            ))}
            {totalExercises > featuredExercises.length && (
              <View style={styles.timelineExerciseChip}>
                <Text style={styles.timelineExerciseTextMuted}>
                  +{totalExercises - featuredExercises.length} more
                </Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
});


export default function HistoryScreen() {
  const navigation = useNavigation();
  const { settings, getWeightUnit, convertWeight, shouldTrackWorkoutTime } =
    useSettings();
  const { showAlert } = useCustomAlert();

  // Core state
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [isEditingWorkout, setIsEditingWorkout] = useState(false);
  const [editedWorkout, setEditedWorkout] = useState(null);
  const [currentSessionHistoryId, setCurrentSessionHistoryId] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [scheduleHistory, setScheduleHistory] = useState([]);
  
  // Tab and search state
  const [activeTab, setActiveTab] = useState("history");
  const [searchQuery, setSearchQuery] = useState("");
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [timeFilter, setTimeFilter] = useState("all");
  const [showOffsetSheet, setShowOffsetSheet] = useState(false);
  const [offsetVisible, setOffsetVisible] = useState(false);
  const [calendarLayout, setCalendarLayout] = useState(null);
  const calendarScrollRef = useRef(null);
  const [isApplyingOffset, setIsApplyingOffset] = useState(false);
  
  // Enhanced animation refs
  const indicatorX = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const searchContainerOpacity = useRef(new Animated.Value(0)).current;
  const searchContainerTranslateY = useRef(new Animated.Value(20)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(30)).current;
  const offsetSheetAnim = useRef(new Animated.Value(0)).current;

  const cloneWorkout = useCallback((workout) => {
    if (!workout) return null;
    return JSON.parse(JSON.stringify(workout));
  }, []);

  const modalWorkout = editedWorkout || selectedWorkout;
  const currentSessionWorkout = useMemo(
    () => workoutHistory.find((workout) => workout.id === currentSessionHistoryId) || null,
    [workoutHistory, currentSessionHistoryId]
  );
  const hasWorkoutEdits = useMemo(() => {
    if (!selectedWorkout || !editedWorkout) return false;
    return JSON.stringify(selectedWorkout) !== JSON.stringify(editedWorkout);
  }, [selectedWorkout, editedWorkout]);

  // Coordinated entrance animation
  useEffect(() => {
    const sequence = Animated.sequence([
      // Header appears first
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      // Then search and content together
      Animated.parallel([
        Animated.timing(searchContainerOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(searchContainerTranslateY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 600,
          delay: 100,
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateY, {
          toValue: 0,
          duration: 600,
          delay: 100,
          useNativeDriver: true,
        }),
      ]),
    ]);

    sequence.start();
  }, []);

  useEffect(() => {
    const index = activeTab === "history" ? 0 : 1;
    Animated.spring(indicatorX, { 
      toValue: (segmentWidth / 2) * index, 
      useNativeDriver: true, 
      tension: 150,
      friction: 8,
    }).start();
  }, [activeTab, segmentWidth]);

  useEffect(() => {
    if (showOffsetSheet) {
      setOffsetVisible(true);
      Animated.timing(offsetSheetAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(offsetSheetAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setOffsetVisible(false);
      });
    }
  }, [showOffsetSheet, offsetSheetAnim]);

  useEffect(() => {
    if (activeTab !== "calendar") {
      setShowOffsetSheet(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedWorkout && showWorkoutModal) {
      setEditedWorkout(cloneWorkout(selectedWorkout));
      setIsEditingWorkout(false);
    } else if (!showWorkoutModal) {
      setEditedWorkout(null);
      setIsEditingWorkout(false);
    }
  }, [selectedWorkout, showWorkoutModal, cloneWorkout]);

  const needsScheduleSetup = useMemo(() => {
    if (!currentPlan) return false;
    return !planHasSchedule(currentPlan);
  }, [currentPlan]);

  const handleGoToPlans = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (currentPlan && needsScheduleSetup) {
      navigation.navigate("Plans", { 
        action: "openSchedule",
        planId: currentPlan.id 
      });
    } else if (!currentPlan) {
      navigation.navigate("Plans", { 
        action: "createPlan" 
      });
    } else {
      navigation.navigate("Plans");
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadWorkoutHistory();
      loadCurrentPlan();
      loadStoredScheduleHistory();
      loadCurrentWorkoutSession();
    }, [])
  );

  const loadWorkoutHistory = async () => {
    try {
      const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      if (historyData) {
        const history = JSON.parse(historyData);
        setWorkoutHistory(history);
      }
    } catch (err) {
      console.error("Failed to load workout history:", err);
    }
  };

  const loadCurrentPlan = async () => {
    try {
      const [plansData, currentPlanId] = await Promise.all([
        AsyncStorage.getItem(WORKOUT_PLANS_KEY),
        AsyncStorage.getItem(CURRENT_PLAN_KEY),
      ]);

      if (!plansData || !currentPlanId) {
        setCurrentPlan(null);
        return;
      }

      const plans = JSON.parse(plansData);
      const activePlan = plans.find((p) => p.id === currentPlanId) || null;
      setCurrentPlan(activePlan);
    } catch (err) {
      console.error("Failed to load current plan:", err);
      setCurrentPlan(null);
    }
  };

  const loadStoredScheduleHistory = async () => {
    const entries = await loadScheduleHistory();
    setScheduleHistory(entries);
  };

  const persistCurrentPlanUpdate = async (updater) => {
    if (!currentPlan) return;
    try {
      const plansData = await AsyncStorage.getItem(WORKOUT_PLANS_KEY);
      if (!plansData) return;
      const plans = JSON.parse(plansData);
      let updatedPlan = null;
      const nextPlans = plans.map((plan) => {
        if (plan.id === currentPlan.id) {
          updatedPlan = updater(plan);
          return updatedPlan;
        }
        return plan;
      });

      if (updatedPlan) {
        await AsyncStorage.setItem(WORKOUT_PLANS_KEY, JSON.stringify(nextPlans));
        if (didPlanScheduleChange(currentPlan, updatedPlan)) {
          const entries = await recordActivePlanMutation(currentPlan, updatedPlan);
          setScheduleHistory(entries);
        }
        setCurrentPlan(updatedPlan);
      }
    } catch (err) {
      console.error("Failed to update plan schedule:", err);
    }
  };

  const changeScheduleOffset = (delta) => {
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const MIN_OFFSET = -14;
    const MAX_OFFSET = 14;

    persistCurrentPlanUpdate((plan) => ({
      ...plan,
      scheduleOffset: clamp((Number(plan.scheduleOffset ?? 0) || 0) + delta, MIN_OFFSET, MAX_OFFSET),
    }));
  };

  const resetScheduleOffset = () => {
    persistCurrentPlanUpdate((plan) => ({
      ...plan,
      scheduleOffset: 0,
    }));
  };

  const alignPlanStartToToday = () => {
    const today = formatDateSafe(new Date());
    persistCurrentPlanUpdate((plan) => ({
      ...plan,
      startDate: today,
      scheduleOffset: 0,
      appliedScheduleOffset: 0,
      lastScheduleShiftAppliedAt: null,
      scheduleShiftHistory: [],
      originalStartDate: today,
    }));
  };

  const rotateWeeklySchedule = (weeklySchedule = [], offset = 0) => {
    if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) {
      return weeklySchedule;
    }

    const normalizedOffset = ((offset % 7) + 7) % 7;
    if (normalizedOffset === 0) {
      return [...weeklySchedule];
    }

    const paddedSchedule = [...weeklySchedule];
    while (paddedSchedule.length < 7) {
      paddedSchedule.push(null);
    }

    return paddedSchedule.map((_, index) => {
      const sourceIndex = (index - normalizedOffset + 7) % 7;
      return paddedSchedule[sourceIndex];
    });
  };

  const applyScheduleOffsetToPlan = async () => {
    if (!currentPlan) return;
    const offsetToApply = Number(currentPlan.scheduleOffset ?? 0) || 0;
    if (offsetToApply === 0) {
      return;
    }

    setIsApplyingOffset(true);
    try {
      await persistCurrentPlanUpdate((plan) => {
        const activeOffset = Number(plan.scheduleOffset ?? 0) || 0;
        if (!activeOffset) return plan;

        // Set timestamp to today at midnight so offset affects current and future dates
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const timestamp = today.toISOString();
        const dateKey = formatDateSafe(today);
        const updatedPlan = { ...plan, lastScheduleShiftAppliedAt: timestamp };
        const shiftHistory = Array.isArray(plan.scheduleShiftHistory)
          ? [...plan.scheduleShiftHistory]
          : [];
        const legacyAppliedOffset = Number(plan.appliedScheduleOffset ?? 0) || 0;
        const legacyAppliedAt = plan.lastScheduleShiftAppliedAt;
        if (shiftHistory.length === 0 && legacyAppliedOffset !== 0 && legacyAppliedAt) {
          const legacyDateKey = formatDateSafe(new Date(legacyAppliedAt));
          shiftHistory.push({ date: legacyDateKey, offset: legacyAppliedOffset });
        }
        const lastEntry = shiftHistory[shiftHistory.length - 1];
        const lastEntryDate = lastEntry?.date ?? lastEntry?.appliedAt ?? lastEntry?.timestamp ?? lastEntry?.at;

        if (lastEntry && lastEntryDate === dateKey) {
          lastEntry.offset = (Number(lastEntry.offset ?? 0) || 0) + activeOffset;
        } else {
          shiftHistory.push({ date: dateKey, offset: activeOffset });
        }

        const totalAppliedOffset = shiftHistory.reduce(
          (sum, entry) => sum + (Number(entry?.offset ?? entry?.delta ?? 0) || 0),
          0
        );
        updatedPlan.scheduleShiftHistory = shiftHistory;
        updatedPlan.appliedScheduleOffset = totalAppliedOffset;

        // Save original schedule if this is the first time applying an offset
        if (plan.scheduleType === 'weekly' && Array.isArray(plan.weeklySchedule)) {
          if (!plan.originalWeeklySchedule) {
            updatedPlan.originalWeeklySchedule = [...plan.weeklySchedule];
          }
        } else if (plan.scheduleType === 'interval' && plan.startDate) {
          if (!plan.originalStartDate) {
            updatedPlan.originalStartDate = plan.startDate;
          }
        }

        // Reset the pending offset to 0 since it's now stored in shift history
        updatedPlan.scheduleOffset = 0;

        return updatedPlan;
      });

      // Keep reminders aligned with the updated schedule offsets.
      await NotificationService.updateRemindersForPlanChange();

      setShowOffsetSheet(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to apply schedule offset:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsApplyingOffset(false);
    }
  };

  const getWorkoutForDate = (dateString) => {
    return workoutHistory.find((workout) => workout.date === dateString);
  };

  const goToPreviousMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentDate(new Date());
  };

  const handleDayPress = (day) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateString = formatDateSafe(date);
    const workout = getWorkoutForDate(dateString);
    if (workout) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedWorkout(workout);
      setShowWorkoutModal(true);
    }
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const convertAndFormatWeight = (weight, storedUnit, workoutData) => {
    if (!weight || weight === "") return "";
    const currentUnit = getWeightUnit();
    const originalUnit = storedUnit || workoutData?.weightUnit || "lbs";
    if (originalUnit === currentUnit) {
      return `${weight} ${currentUnit}`;
    }
    const convertedWeight = convertWeight(weight, originalUnit, currentUnit);
    return `${convertedWeight} ${currentUnit}`;
  };

  const shareWorkout = async (workout) => {
    const message = `${workout.workoutName} – ${workout.date}\n` + 
      (workout.exercises || []).map(e => 
        `• ${e.name}: ${(e.sets || []).map(s => `${s.reps}x${s.weight || '-'}`).join(', ')}`
      ).join('\n');
    
    try {
      await Share.share({ message });
    } catch (error) {
      console.log('Error sharing workout:', error);
    }
  };

  const loadWorkoutAsCurrent = () => {
    setShowWorkoutModal(false);
    navigation.navigate("Workout", { 
      action: "loadFromHistory", 
      workoutData: selectedWorkout,
      loadRequestId: `${selectedWorkout?.id || "history"}-${Date.now()}`,
    });
  };

  const loadCurrentWorkoutSession = async () => {
    try {
      const sessionData = await AsyncStorage.getItem(WORKOUT_SESSION_KEY);
      if (!sessionData) {
        setCurrentSessionHistoryId(null);
        return;
      }

      const session = JSON.parse(sessionData);
      setCurrentSessionHistoryId(session?.historyEntryId || null);
    } catch (err) {
      console.error("Failed to load current workout session:", err);
      setCurrentSessionHistoryId(null);
    }
  };

  const closeWorkoutModal = () => {
    setShowWorkoutModal(false);
    setIsEditingWorkout(false);
    setEditedWorkout(null);
  };

  const saveWorkoutEdits = async ({ closeAfterSave = false } = {}) => {
    if (!selectedWorkout || !editedWorkout) {
      if (closeAfterSave) closeWorkoutModal();
      return;
    }

    try {
      const updatedWorkout = cloneWorkout(editedWorkout);
      const updatedHistory = workoutHistory.map((workout) =>
        workout.id === selectedWorkout.id ? updatedWorkout : workout
      );

      await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(updatedHistory));

      if (currentSessionHistoryId && selectedWorkout.id === currentSessionHistoryId) {
        const sessionData = await AsyncStorage.getItem(WORKOUT_SESSION_KEY);
        if (sessionData) {
          const session = JSON.parse(sessionData);
          const syncedWorkoutSets = {};
          const syncedUserModifiedSets = {};

          (updatedWorkout.exercises || []).forEach((exercise, exerciseIndex) => {
            syncedWorkoutSets[exerciseIndex] = (exercise.sets || []).map((set) => {
              const normalizedSet = {
                ...set,
                weight: set?.weight != null ? String(set.weight) : "",
                reps: set?.reps != null ? String(set.reps) : "",
              };
              return normalizedSet;
            });

            (exercise.sets || []).forEach((set, setIndex) => {
              const setKey = `${exerciseIndex}-${setIndex}`;
              const repsValue = `${set?.reps ?? ""}`.trim();
              const weightValue = `${set?.weight ?? ""}`.trim();
              syncedUserModifiedSets[setKey] = {
                reps: repsValue !== "",
                weight: weightValue !== "",
              };
            });
          });

          const validExerciseIndexes = new Set((updatedWorkout.exercises || []).map((_, index) => index));
          const nextCompletedSets = Array.isArray(session.completedSets)
            ? session.completedSets.filter((key) => {
                const [exerciseIndex, setIndex] = `${key}`.split("-").map(Number);
                return Number.isInteger(exerciseIndex) &&
                  Number.isInteger(setIndex) &&
                  syncedWorkoutSets[exerciseIndex]?.[setIndex];
              })
            : [];
          const nextExerciseCompletionOverrides = Object.fromEntries(
            Object.entries(session.exerciseCompletionOverrides || {}).filter(([key]) =>
              validExerciseIndexes.has(Number(key))
            )
          );

          const nextSessionWorkout = {
            ...session.workout,
            dayName: updatedWorkout.workoutName,
            exercises: (updatedWorkout.exercises || []).map((exercise) => ({
              name: exercise?.name || "Exercise",
              sets: String(Math.max(exercise?.sets?.length || 1, 1)),
              reps: "",
              weight: "",
            })),
          };

          const hasDataEntry = Object.values(syncedWorkoutSets).some((sets) =>
            sets.some((set) => {
              const repsValue = `${set?.reps ?? ""}`.trim();
              const weightValue = `${set?.weight ?? ""}`.trim();
              return repsValue !== "" || weightValue !== "";
            })
          );

          await AsyncStorage.setItem(
            WORKOUT_SESSION_KEY,
            JSON.stringify({
              ...session,
              workout: nextSessionWorkout,
              workoutSets: syncedWorkoutSets,
              userModifiedSets: syncedUserModifiedSets,
              completedSets: nextCompletedSets,
              exerciseCompletionOverrides: nextExerciseCompletionOverrides,
              hasDataEntry,
              timestamp: Date.now(),
            })
          );
        }
      }

      setWorkoutHistory(updatedHistory);
      setSelectedWorkout(updatedWorkout);
      setEditedWorkout(cloneWorkout(updatedWorkout));
      setIsEditingWorkout(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (closeAfterSave) {
        closeWorkoutModal();
      }
    } catch (error) {
      console.error("Failed to save workout edits:", error);
      showAlert("Save Failed", "Could not save workout changes. Please try again.");
    }
  };

  const handleCloseWorkoutModal = () => {
    if (isEditingWorkout && hasWorkoutEdits) {
      showAlert(
        "Save Changes?",
        "You made changes to this workout. Save them before closing?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Discard", style: "destructive", onPress: closeWorkoutModal },
          { text: "Save", onPress: () => saveWorkoutEdits({ closeAfterSave: true }) },
        ]
      );
      return;
    }

    closeWorkoutModal();
  };

  const startWorkoutEdit = () => {
    setEditedWorkout(cloneWorkout(selectedWorkout));
    setIsEditingWorkout(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const updateExerciseSetField = (exerciseIndex, setIndex, field, value) => {
    setEditedWorkout((prev) => {
      if (!prev) return prev;

      const nextWorkout = cloneWorkout(prev);
      const exercise = nextWorkout.exercises?.[exerciseIndex];
      const set = exercise?.sets?.[setIndex];
      if (!set) return prev;

      if (field === "weight" || field === "distance" || field === "duration" || field === "intensity") {
        set[field] = value.replace(/[^0-9.]/g, "");
      } else if (field === "reps") {
        set[field] = value.replace(/[^0-9]/g, "");
      } else {
        set[field] = value;
      }

      return nextWorkout;
    });
  };

  const deleteExerciseSet = (exerciseIndex, setIndex) => {
    setEditedWorkout((prev) => {
      if (!prev) return prev;
      const nextWorkout = cloneWorkout(prev);
      const exercise = nextWorkout.exercises?.[exerciseIndex];
      if (!exercise?.sets) return prev;
      exercise.sets.splice(setIndex, 1);
      return nextWorkout;
    });
  };

  const deleteExerciseFromWorkout = (exerciseIndex) => {
    setEditedWorkout((prev) => {
      if (!prev) return prev;
      const nextWorkout = cloneWorkout(prev);
      nextWorkout.exercises.splice(exerciseIndex, 1);
      return nextWorkout;
    });
  };

  const deleteWorkout = async (workoutId) => {
    const workoutToDelete = workoutHistory.find(w => w.id === workoutId);
    
    if (!workoutToDelete) {
      showAlert("Error", "Workout not found.");
      return;
    }

    showAlert(
      "Delete Workout",
      "Are you sure you want to delete this workout? You can restore it from Trash within 30 days.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Move to Trash",
          style: "destructive",
          onPress: async () => {
            try {
              const success = await TrashService.deleteWorkout(workoutToDelete);

              if (success) {
                const updatedHistory = workoutHistory.filter(w => w.id !== workoutId);
                setWorkoutHistory(updatedHistory);
                setShowWorkoutModal(false);

                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

                showAlert(
                  "Workout Deleted",
                  `Workout moved to trash. You can restore it from Settings > Trash within 30 days.`
                );
              } else {
                showAlert("Error", "Failed to delete workout. Please try again.");
              }
            } catch (err) {
              console.error("Error deleting workout:", err);
              showAlert("Error", "An error occurred while deleting the workout.");
            }
          },
        },
      ]
    );
  };

  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const resolveScheduledWorkout = useCallback((date) => {
    const effectiveCurrentPlan = currentPlan && !needsScheduleSetup ? currentPlan : null;
    return getScheduledWorkoutForDateWithHistory(date, effectiveCurrentPlan, scheduleHistory);
  }, [currentPlan, scheduleHistory, needsScheduleSetup]);

  const renderCalendar = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDayOfMonth = new Date(year, month, 1).getDay();

    const calendarRows = [];
    let currentRow = [];

    const mondayFirstDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

    for (let i = 0; i < mondayFirstDay; i++) {
      currentRow.push(
        <View key={`empty-${i}`} style={styles.dayCell}>
          <View style={styles.emptyDay} />
        </View>
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateString = formatDateSafe(date);
      const completedWorkout = getWorkoutForDate(dateString);
      const scheduledWorkout = resolveScheduledWorkout(date);
      const isToday = formatDateSafe(new Date()) === dateString;

      currentRow.push(
        <TouchableOpacity
          key={`day-${day}`}
          style={styles.dayCell}
          onPress={() => handleDayPress(day)}
          disabled={!completedWorkout}
          activeOpacity={0.7}
          hitSlop={{ top: 6, left: 6, right: 6, bottom: 6 }}
        >
          <View
            style={[
              styles.dayContainer,
              completedWorkout && styles.completedDayContainer,
              scheduledWorkout && !completedWorkout && styles.scheduledDayContainer,
            ]}
          >
            {isToday && <View style={styles.todayMarker} />}
            <Text
              style={[
                styles.dayNumber,
                completedWorkout && styles.completedDayText,
                isToday && styles.todayDayText,
              ]}
            >
              {day}
            </Text>

            {scheduledWorkout && (
              <View
                style={[
                  styles.scheduledDot,
                  { backgroundColor: scheduledWorkout.color || colors.primary },
                ]}
              />
            )}
          </View>
        </TouchableOpacity>
      );

      if (currentRow.length === 7) {
        calendarRows.push(
          <View key={`row-${calendarRows.length}`} style={styles.calendarRow}>
            {currentRow}
          </View>
        );
        currentRow = [];
      }
    }

    if (currentRow.length > 0) {
      while (currentRow.length < 7) {
        currentRow.push(
          <View key={`empty-end-${currentRow.length}`} style={styles.dayCell}>
            <View style={styles.emptyDay} />
          </View>
        );
      }
      calendarRows.push(
        <View key={`row-${calendarRows.length}`} style={styles.calendarRow}>
          {currentRow}
        </View>
      );
    }

    return calendarRows;
  }, [currentDate, workoutHistory, resolveScheduledWorkout]);

  const getMonthStats = (baseDate = currentDate) => {
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const monthWorkouts = workoutHistory.filter((workout) => {
      const workoutDate = new Date(workout.date + "T00:00:00");
      return workoutDate.getFullYear() === year && workoutDate.getMonth() === month;
    });

    const totalWorkouts = monthWorkouts.length;
    const totalDuration = monthWorkouts.reduce((sum, workout) => sum + (workout.duration || 0), 0);
    const totalSets = monthWorkouts.reduce((sum, workout) => 
      sum + (workout.exercises?.reduce((exSum, ex) => exSum + (ex.sets?.length || 0), 0) || 0), 0
    );

    let currentStreak = 0;
    const today = new Date();
    const shouldSkipRestDays = !needsScheduleSetup && (!!currentPlan || scheduleHistory.length > 0);

    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dateString = formatDateSafe(checkDate);
      const completedWorkout = getWorkoutForDate(dateString);

      if (completedWorkout) {
        currentStreak++;
      } else if (shouldSkipRestDays) {
        const scheduledWorkout = resolveScheduledWorkout(checkDate);
        const isRestDay = !scheduledWorkout || (scheduledWorkout.exercises?.length || 0) === 0;
        if (!isRestDay) {
          break;
        }
      } else if (i > 0) {
        break;
      }
    }

    return { totalWorkouts, totalDuration, totalSets, currentStreak };
  };

  const getWorkoutLegend = () => {
    if (!currentPlan || needsScheduleSetup) {
      return [];
    }

    return WorkoutScheduleHelper.getWorkoutLegend(currentPlan, currentDate);
  };

  const filteredAndGroupedWorkouts = useMemo(() => {
  const query = searchQuery.trim().toLowerCase();
  let filtered = workoutHistory;

  // Apply time filter
  if (timeFilter === "month") {
    const now = new Date();
    filtered = filtered.filter(w => {
      const workoutDate = new Date(w.date + "T00:00:00");
      return workoutDate.getMonth() === now.getMonth() && 
             workoutDate.getFullYear() === now.getFullYear();
    });
  } else if (timeFilter === "30days") {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    filtered = filtered.filter(w => {
      const workoutDate = new Date(w.date + "T00:00:00");
      return workoutDate >= thirtyDaysAgo;
    });
  }

  // Apply search query
  if (query) {
    filtered = filtered.filter(w => {
      const nameMatch = (w.workoutName || "").toLowerCase().includes(query);
      const exerciseMatch = (w.exercises || []).some(e => 
        e.name.toLowerCase().includes(query)
      );
      
      const workoutDate = new Date(w.date + "T00:00:00");
      const dateMatch = 
        w.date.includes(query) ||
        workoutDate.toLocaleDateString("en-US", {
          month: "long", day: "numeric"
        }).toLowerCase().includes(query) ||
        workoutDate.toLocaleDateString("en-US", {
          month: "short", day: "numeric"
        }).toLowerCase().includes(query) ||
        workoutDate.toLocaleDateString("en-US", {
          month: "numeric", day: "numeric"
        }).includes(query) ||
        workoutDate.toLocaleDateString("en-US", {
          month: "long"
        }).toLowerCase().includes(query) ||
        workoutDate.toLocaleDateString("en-US", {
          month: "short"
        }).toLowerCase().includes(query) ||
        workoutDate.getFullYear().toString().includes(query);
      
      return nameMatch || exerciseMatch || dateMatch;
    });
  }

  const getWorkoutTimestamp = (workout) => {
    if (workout.endTime) {
      const endTime = new Date(workout.endTime);
      if (!isNaN(endTime)) {
        return endTime.getTime();
      }
    }

    if (workout.startTime) {
      const startTime = new Date(workout.startTime);
      if (!isNaN(startTime)) {
        return startTime.getTime();
      }
    }

    return new Date(workout.date + "T00:00:00").getTime();
  };

  const sorted = [...filtered].sort((a, b) => getWorkoutTimestamp(b) - getWorkoutTimestamp(a));
  const groups = {};

  sorted.forEach((workout) => {
    const date = new Date(workout.date + "T00:00:00");
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    const monthName = `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

    if (!groups[monthKey]) {
      groups[monthKey] = { title: monthName, data: [] };
    }
    groups[monthKey].data.push(workout);
  });

  return Object.values(groups);
}, [workoutHistory, searchQuery, timeFilter]);

  const totalResults = filteredAndGroupedWorkouts.reduce((sum, section) => sum + section.data.length, 0);

  const historyStats = getMonthStats(new Date());
  const calendarStats = getMonthStats(currentDate);
  const workoutLegend = getWorkoutLegend();
  const pendingOffsetValue = Number(currentPlan?.scheduleOffset ?? 0) || 0;
  const appliedOffsetValue = Number(currentPlan?.appliedScheduleOffset ?? 0) || 0;
  const totalOffsetValue = appliedOffsetValue + pendingOffsetValue;
  const scheduleOffsetValue = pendingOffsetValue; // For backward compatibility
  const hasPendingOffset = pendingOffsetValue !== 0;

  const renderWorkoutItem = ({ item: workout, index, section }) => {
    const isLastInSection = index === section.data.length - 1;
    
    return (
      <HistoryTimelineCard 
        workout={workout}
        index={index}
        isLastInSection={isLastInSection}
        isCurrentSession={workout.id === currentSessionHistoryId}
        onPress={() => {
          setSelectedWorkout(workout);
          setShowWorkoutModal(true);
        }}
        onDelete={() => deleteWorkout(workout.id)}
        shouldTrackWorkoutTime={shouldTrackWorkoutTime()}
        formatDuration={formatDuration}
      />
    );
  };

  const renderSectionHeader = ({ section: { title } }) => (
    <Animated.View 
      style={[
        styles.sectionHeader,
        {
          opacity: contentOpacity,
          transform: [{ translateY: contentTranslateY }],
        }
      ]}
    >
      <Text style={styles.sectionHeaderText}>{title}</Text>
      <View style={styles.sectionDivider} />
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      {/* Enhanced Header with Gradient */}
      {activeTab === "calendar" && (
        <Animated.View style={[styles.headerContainer, { opacity: headerOpacity }]}>
          <LinearGradient
            colors={[colors.card, colors.card + 'F0']}
            style={styles.headerGradient}
          >
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.navButton} 
                onPress={goToPreviousMonth}
                hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
              >
                <Ionicons name="chevron-back" size={24} color={colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.monthYearContainer} onPress={goToToday}>
                <Text style={styles.monthYearText}>
                  {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
                </Text>
                <View style={styles.todayIndicator}>
                  <Ionicons name="today-outline" size={12} color={colors.textSecondary} />
                  <Text style={styles.monthYearSubtext}>
                    {(() => {
                      const now = new Date();
                      const isCurrentMonth = currentDate.getFullYear() === now.getFullYear() && 
                                            currentDate.getMonth() === now.getMonth();
                      return isCurrentMonth ? "Today" : "Go to Today";
                    })()}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.navButton} 
                onPress={goToNextMonth}
                hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
              >
                <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </Animated.View>
      )}

      {/* Enhanced Segmented Control */}
      <Animated.View
        style={[
          styles.segmentedHeaderWrap,
          activeTab === "calendar" && styles.segmentedHeaderWrapCalendar,
        ]}
        onLayout={(e) => setSegmentWidth(e.nativeEvent.layout.width)}
      >
        <View style={styles.segmentedContainer}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segmentIndicator,
              { 
                width: (segmentWidth / 2) - 8,
                transform: [{ 
                  translateX: Animated.add(indicatorX, new Animated.Value(4)) 
                }] 
              }
            ]}
          />
          {[
            { key: "history", label: "History", icon: "list-outline" },
            { key: "calendar", label: "Calendar", icon: "calendar-outline" },
          ].map(({ key, label, icon }) => (
            <TouchableOpacity
              key={key}
              onPress={() => {
                setActiveTab(key);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={styles.segment}
              activeOpacity={0.8}
            >
              <Ionicons 
                name={icon} 
                size={16} 
                color={activeTab === key ? colors.text : colors.textSecondary} 
              />
              <Text style={[
                styles.segmentText, 
                activeTab === key && styles.segmentTextActive
              ]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      {activeTab === "history" ? (
        <Animated.ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.historyHeroSection,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentTranslateY }],
              },
            ]}
          >
            <View style={[styles.historyHeroCard, {
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            }]}>
              <View style={styles.historyHeroHeader}>
                <View style={styles.historyHeroTextGroup}>
                  <Text style={[styles.historyHeroEyebrow, { color: colors.textSecondary }]}>History</Text>
                  <Text style={[styles.historyHeroTitle, { color: colors.text }]}>Your workout story</Text>
                </View>
                <View style={styles.historyHeroStreak}>
                  <Ionicons name="flame" size={14} color={colors.primary} />
                  <Text
                    style={styles.historyHeroStreakText}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {historyStats.currentStreak} day streak
                  </Text>
                </View>
              </View>

              <View style={styles.historyHeroStatsRow}>
                <View style={styles.historyHeroStat}>
                  <Text style={styles.historyHeroStatValue}>
                    {historyStats.totalWorkouts}
                  </Text>
                  <Text style={styles.historyHeroStatLabel}>Workouts</Text>
                </View>
                <View style={styles.historyHeroStat}>
                  <Text style={styles.historyHeroStatValue}>
                    {shouldTrackWorkoutTime()
                      ? formatDuration(historyStats.totalDuration)
                      : "--"}
                  </Text>
                  <Text style={styles.historyHeroStatLabel}>Time logged</Text>
                </View>
                <View style={styles.historyHeroStat}>
                  <Text style={styles.historyHeroStatValue}>
                    {historyStats.totalSets}
                  </Text>
                  <Text style={styles.historyHeroStatLabel}>Sets logged</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Refined search + filters */}
          {workoutHistory.length > 0 && (
            <Animated.View
              style={[
                styles.historyFiltersCard,
                {
                  opacity: searchContainerOpacity,
                  transform: [{ translateY: searchContainerTranslateY }],
                }
              ]}
            >
              <View style={styles.historySearchRow}>
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <TextInput
                  placeholder="Search workouts or exercises"
                  placeholderTextColor={colors.textMuted}
                  style={styles.historySearchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  allowFontScaling={false}
                />
                {!!searchQuery && (
                  <TouchableOpacity
                    onPress={() => setSearchQuery("")}
                    hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                  >
                    <Ionicons name="close" size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.historyFilterRow}>
                {[
                    { key: "all", label: "All time", icon: "infinite-outline" },
                    { key: "month", label: "Month", icon: "calendar-outline" },
                  { key: "30days", label: "30 days", icon: "time-outline" },
                ].map((filter) => (
                  <TouchableOpacity
                    key={filter.key}
                    style={[
                      styles.historyFilterChip,
                      timeFilter === filter.key && styles.historyFilterChipActive,
                    ]}
                    onPress={() => {
                      setTimeFilter(filter.key);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={filter.icon}
                      size={14}
                      color={timeFilter === filter.key ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.historyFilterChipText,
                        timeFilter === filter.key && styles.historyFilterChipTextActive,
                      ]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {filter.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.historyFilterMeta}>
                <Text style={styles.historyFilterMetaText}>
                  Showing {totalResults} workout{totalResults !== 1 ? "s" : ""}
                </Text>
                {timeFilter !== "all" && (
                  <TouchableOpacity
                    onPress={() => setTimeFilter("all")}
                    hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                  >
                    <Text style={styles.historyFilterReset}>Reset filter</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          )}

          {/* Workout History List with Coordinated Animation */}
          {filteredAndGroupedWorkouts.length > 0 ? (
            <Animated.View
              style={[
                styles.timelineContainer,
                {
                  opacity: contentOpacity,
                  transform: [{ translateY: contentTranslateY }],
                }
              ]}
            >
              <SectionList
                sections={filteredAndGroupedWorkouts}
                renderItem={renderWorkoutItem}
                renderSectionHeader={renderSectionHeader}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                stickySectionHeadersEnabled={false}
                initialNumToRender={8}
                windowSize={5}
                removeClippedSubviews
                contentContainerStyle={styles.timelineListContent}
              />
            </Animated.View>
          ) : (
            <Animated.View 
              style={[
                styles.emptySearchState,
                {
                  opacity: contentOpacity,
                  transform: [{ translateY: contentTranslateY }],
                }
              ]}
            >
              <View style={styles.emptyIcon}>
                <Ionicons name="sparkles-outline" size={48} color={colors.textMuted} />
              </View>
              <Text style={styles.emptySearchTitle}>No workouts yet</Text>
              <Text style={styles.emptySearchText}>
                {searchQuery 
                  ? "Try a different keyword or clear your filters."
                  : "Log your first workout to start building a beautiful timeline."}
              </Text>
              {searchQuery && (
                <TouchableOpacity 
                  style={styles.clearSearchButton} 
                  onPress={() => setSearchQuery("")}
                >
                  <Ionicons name="close-circle" size={18} color="white" />
                  <Text style={styles.clearSearchButtonText}>Clear search</Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          )}
        </Animated.ScrollView>
      ) : (
        <Animated.ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.calendarScrollContent}
          showsVerticalScrollIndicator={false}
          ref={calendarScrollRef}
        >
          {/* Schedule Setup Prompt */}
          {currentPlan && needsScheduleSetup && (
            <View style={styles.promptContainer}>
              <View style={styles.schedulePromptCard}>
                <LinearGradient
                  colors={[colors.warning + '20', colors.warning + '10']}
                  style={styles.promptGradient}
                >
                  <View style={styles.promptContent}>
                    <View style={styles.promptIcon}>
                      <Ionicons name="calendar-outline" size={32} color={colors.warning} />
                    </View>
                    <View style={styles.promptText}>
                      <Text style={styles.promptTitle}>Set Up Your Schedule</Text>
                      <Text style={styles.promptSubtitle}>
                        You have "{currentPlan.name}" selected but no schedule configured. 
                        Set up a weekly schedule to see your planned workouts.
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.promptButton}
                    onPress={handleGoToPlans}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="calendar" size={18} color="white" />
                    <Text style={styles.promptButtonText}>Set Up Schedule</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            </View>
          )}

          {/* No Plan Selected Prompt */}
          {!currentPlan && (
            <View style={styles.promptContainer}>
              <View style={styles.noPlanPromptCard}>
                <LinearGradient
                  colors={[colors.primary + '20', colors.primary + '10']}
                  style={styles.promptGradient}
                >
                  <View style={styles.promptContent}>
                    <View style={styles.promptIcon}>
                      <Ionicons name="fitness-outline" size={32} color={colors.primary} />
                    </View>
                    <View style={styles.promptText}>
                      <Text style={styles.promptTitle}>Create a Workout Plan</Text>
                      <Text style={styles.promptSubtitle}>
                        To see scheduled workouts on your calendar, create and select an active workout plan.
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.promptButton, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      navigation.navigate("Plans", { action: "createPlan" });
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="add-circle" size={18} color="white" />
                    <Text style={styles.promptButtonText}>Create Plan</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            </View>
          )}

          {/* Enhanced Calendar */}
          <View
            style={styles.calendarContainer}
            onLayout={(e) => {
              const { y, height } = e.nativeEvent.layout;
              setCalendarLayout({ y, height });
            }}
          >
            <View style={styles.calendarHeader}>
              <View>
                <Text style={styles.calendarEyebrow}>Calendar</Text>
                <Text style={styles.calendarTitle}>Monthly Overview</Text>
                <Text style={styles.calendarSubtitle}>
                  {calendarStats.totalWorkouts} workout{calendarStats.totalWorkouts !== 1 ? 's' : ''} this month
                </Text>
              </View>
              <View style={styles.calendarPillRow}>
                <View style={styles.calendarPill}>
                  <Ionicons name="flame" size={14} color={colors.textSecondary} />
                  <Text style={styles.calendarPillText}>{calendarStats.currentStreak} day streak</Text>
                </View>
                <View style={styles.calendarPill}>
                  <Ionicons name="barbell" size={14} color={colors.textSecondary} />
                  <Text style={styles.calendarPillText}>{calendarStats.totalSets} sets</Text>
                </View>
              </View>
            </View>

            {/* Workout Type Legend */}
            {workoutLegend.length > 0 && (
              <View style={styles.workoutTypesSection}>
                <Text style={styles.workoutTypesTitle}>Scheduled Workouts</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.workoutLegendScroll}
                  contentContainerStyle={styles.workoutLegendContent}
                >
                  {workoutLegend.map((workout, index) => (
                    <View key={index} style={styles.workoutTypeChip}>
                      <View
                        style={[
                          styles.workoutTypeColor,
                          { backgroundColor: workout.color || colors.primary },
                        ]}
                      />
                      <Text style={styles.workoutTypeText}>{workout.name}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Day Headers */}
            <View style={styles.dayHeadersRow}>
              {DAYS.map((day) => (
                <View key={day} style={styles.dayHeaderCell}>
                  <Text style={styles.dayHeaderText}>{day}</Text>
                </View>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>{renderCalendar}</View>

            {/* Refined Legend */}
            <View style={styles.legendChips}>
              <View style={styles.legendChip}>
                <View style={[styles.legendDotOutline, { borderColor: colors.success }]} />
                <Text style={styles.legendChipText}>Completed</Text>
              </View>
              {!needsScheduleSetup && (
                <View style={styles.legendChip}>
                  <View style={[styles.legendDotOutline, { borderColor: colors.textMuted + '60' }]} />
                  <Text style={styles.legendChipText}>Scheduled</Text>
                </View>
              )}
              <View style={styles.legendChip}>
                <View style={[styles.legendTodayMarker, { backgroundColor: colors.primary }]} />
                <Text style={styles.legendChipText}>Today</Text>
              </View>
            </View>
          </View>

          {currentPlan && (
            <View style={styles.scheduleAdjustCard}>
              <View style={styles.scheduleAdjustHeader}>
                <Text style={styles.scheduleAdjustTitle}>Adjust offset</Text>
                <Text style={styles.scheduleAdjustSubtitle}>
                  Missed a day or fell off track? Shift future scheduled workouts without touching past logs.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.adjustPrimaryButton, styles.offsetOpenButton]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  if (calendarLayout && calendarScrollRef.current) {
                    const targetY = Math.max(0, calendarLayout.y + 110);
                    calendarScrollRef.current.scrollTo({ y: targetY, animated: true });
                  }
                  setShowOffsetSheet(true);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="options-outline" size={16} color={colors.text} />
                <Text style={styles.adjustPrimaryText}>Adjust offset</Text>
              </TouchableOpacity>
            </View>
          )}
          <View style={{ height: offsetVisible && activeTab === "calendar" ? 196 : 128 }} />
        </Animated.ScrollView>
      )}

      {/* Offset Floating Bar */}
      {offsetVisible && activeTab === "calendar" && (
        <View style={styles.offsetFloatingWrapper} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.offsetFloatingContainer,
              {
                opacity: offsetSheetAnim,
                transform: [
                  {
                    translateY: offsetSheetAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              },
            ]}
            pointerEvents="auto"
          >
            <View style={styles.offsetModalHeader}>
              <Text style={styles.offsetModalTitle}>Adjust Schedule</Text>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowOffsetSheet(false);
                }}
                style={styles.offsetCloseButton}
                hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
              >
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.offsetFloatingRow}>
              <TouchableOpacity
                style={styles.offsetStepper}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  changeScheduleOffset(-1);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.offsetStepper}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  changeScheduleOffset(1);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.offsetActionsRow}>
              <TouchableOpacity
                style={[
                  styles.offsetActionButton,
                  !hasPendingOffset && styles.offsetActionButtonDisabled,
                ]}
                onPress={() => {
                  if (!hasPendingOffset) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  resetScheduleOffset();
                }}
                activeOpacity={0.85}
                disabled={!hasPendingOffset}
              >
                <Text style={styles.offsetActionText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.offsetActionButton,
                  styles.offsetActionButtonPrimary,
                  isApplyingOffset && styles.offsetActionButtonDisabled,
                ]}
                onPress={() => {
                  if (isApplyingOffset) return;
                  if (hasPendingOffset) {
                    applyScheduleOffsetToPlan();
                  } else {
                    setShowOffsetSheet(false);
                  }
                }}
                activeOpacity={0.85}
                disabled={isApplyingOffset}
              >
                <Text style={[styles.offsetActionText, styles.offsetActionTextPrimary]}>
                  {isApplyingOffset ? "Applying..." : hasPendingOffset ? "Apply to plan" : "Done"}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.offsetHelperText}>
              Applying updates the saved plan so Workout and Plans screens stay in sync.
            </Text>
          </Animated.View>
        </View>
      )}

      {/* Enhanced Workout Detail Modal */}
      <Modal
        visible={showWorkoutModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleContainer}>
              <Text style={styles.modalEyebrow}>History Entry</Text>
              <Text style={styles.modalTitle}>Workout Details</Text>
              <Text style={styles.modalDate}>
                {modalWorkout && new Date(
                  modalWorkout.date + "T00:00:00"
                ).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </Text>
            </View>
            <View style={styles.modalHeaderActions}>
              {isEditingWorkout ? (
                <TouchableOpacity
                  onPress={() => saveWorkoutEdits()}
                  style={[styles.modalHeaderButton, styles.modalHeaderButtonPrimary]}
                  hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                >
                  <Text style={styles.modalHeaderButtonPrimaryText}>Save</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={startWorkoutEdit}
                  style={styles.modalHeaderButton}
                  hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                >
                  <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.modalHeaderButtonText}>Edit</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleCloseWorkoutModal}
                style={styles.modalCloseButton}
                hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
              >
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {modalWorkout && (
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Workout Summary */}
              <View style={styles.workoutSummaryCard}>
                <View style={styles.summaryHeader}>
                  <Text style={styles.workoutDetailName}>
                    {modalWorkout.workoutName}
                  </Text>
                  <Text style={styles.summaryCaption}>
                    Logged session overview
                  </Text>
                  <View style={styles.summaryStats}>
                    {shouldTrackWorkoutTime() && modalWorkout.duration > 0 && (
                      <View style={styles.summaryStatItem}>
                        <Ionicons name="time" size={16} color={colors.textSecondary} />
                        <Text style={styles.summaryStatText}>
                          {formatDuration(modalWorkout.duration)}
                        </Text>
                      </View>
                    )}
                    <View style={styles.summaryStatItem}>
                      <Ionicons name="fitness" size={16} color={colors.textSecondary} />
                      <Text style={styles.summaryStatText}>
                        {modalWorkout.exercises?.length || 0} exercises
                      </Text>
                    </View>
                    <View style={styles.summaryStatItem}>
                      <Ionicons name="barbell" size={16} color={colors.textSecondary} />
                      <Text style={styles.summaryStatText}>
                        {modalWorkout.exercises?.reduce((total, ex) => 
                          total + (ex.sets?.length || 0), 0) || 0} sets
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Action Buttons */}
                {!isEditingWorkout && (
                  <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity 
                      style={styles.actionButton} 
                      onPress={() => shareWorkout(modalWorkout)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="share-outline" size={18} color={colors.textSecondary} />
                      <Text style={styles.actionButtonText}>Share</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.primaryActionButton]} 
                      onPress={loadWorkoutAsCurrent}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="play" size={16} color="white" />
                      <Text style={[styles.actionButtonText, styles.primaryActionText]}>Load as Current</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Exercises List */}
              <View style={styles.exercisesList}>
                <Text style={styles.exercisesTitle}>Exercises</Text>
                {modalWorkout.exercises?.map((exercise, index) => {
                  const isCardio = exercise.sets && exercise.sets[0] && 'duration' in exercise.sets[0];
                  const topSet = exercise.sets.some(set => set.weight)
                    ? `${Math.max(...exercise.sets.map(set => parseFloat(convertAndFormatWeight(set.weight, set.weightUnit, modalWorkout).split(' ')[0]) || 0))} ${getWeightUnit()}`
                    : null;
                  const volume = `${exercise.sets.reduce((total, set) => {
                    const weight = parseFloat(convertAndFormatWeight(set.weight, set.weightUnit, modalWorkout).split(' ')[0]) || 0;
                    const reps = parseInt(set.reps) || 0;
                    return total + (weight * reps);
                  }, 0).toFixed(0)} ${getWeightUnit()}`;
                  const workingSets = exercise.sets.filter(set => set.weight && parseFloat(set.weight) > 0).length;
                  const cardioSummary = [
                    exercise.sets[0].duration
                      ? `Time: ${exercise.sets.reduce((total, set) => total + (parseFloat(set.duration) || 0), 0)} min`
                      : null,
                    exercise.sets[0].distance
                      ? `Distance: ${exercise.sets.reduce((total, set) => total + (parseFloat(set.distance) || 0), 0).toFixed(1)} ${settings.distanceUnit}`
                      : null,
                    exercise.sets[0].intensity
                      ? `Avg RPE: ${(exercise.sets.reduce((total, set) => total + (parseFloat(set.intensity) || 0), 0) / exercise.sets.length).toFixed(1)}`
                      : null,
                  ].filter(Boolean).join("  •  ");
                  const strengthSummary = [
                    `Top: ${topSet || `0 ${getWeightUnit()}`}`,
                    `Volume: ${volume}`,
                    `Working sets: ${workingSets}`,
                  ].join("  •  ");
                  
                  return (
                    <View key={index} style={styles.exerciseDetailCard}>
                      <View style={styles.exerciseCardHeader}>
                        <View style={styles.exerciseNameContainer}>
                          <Text style={styles.exerciseDetailName}>
                            {exercise.name}
                          </Text>
                          <View style={styles.exerciseTypeChip}>
                            <Ionicons 
                              name={isCardio ? "pulse" : "barbell"} 
                              size={12} 
                              color={isCardio ? colors.success : colors.primary} 
                            />
                            <Text style={[styles.exerciseTypeText, { 
                              color: isCardio ? colors.success : colors.primary 
                            }]}>
                              {isCardio ? 'Cardio' : 'Strength'}
                            </Text>
                          </View>
                        </View>
                        {isEditingWorkout && (
                          <TouchableOpacity
                            style={styles.inlineDeleteButton}
                            onPress={() => deleteExerciseFromWorkout(index)}
                            hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                          >
                            <Ionicons name="trash-outline" size={16} color={colors.error} />
                          </TouchableOpacity>
                        )}
                      </View>

                      <View style={styles.exercisePerformanceCard}>
                        <Text style={styles.exercisePerformanceLabel}>
                          {isCardio ? "Performance summary" : "Strength summary"}
                        </Text>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          style={styles.exercisePerformanceScroll}
                          contentContainerStyle={styles.exercisePerformanceScrollContent}
                        >
                          <Text style={styles.exercisePerformanceInline}>
                            {isCardio ? cardioSummary || "No performance data" : strengthSummary}
                          </Text>
                        </ScrollView>
                      </View>
                      
                      <View style={styles.exerciseSetsContainer}>
                        {exercise.sets && exercise.sets.length > 0 ? (
                          <>
                            {/* Detailed Sets Table */}
                            <View style={styles.setsTableContainer}>
                              <View style={styles.setsTableHeader}>
                                <Text style={styles.setsTableTitle}>Set Details</Text>
                                <Text style={styles.setsTableMeta}>
                                  {exercise.sets.length} set{exercise.sets.length !== 1 ? "s" : ""}
                                </Text>
                              </View>
                              
                              <View style={styles.setsTable}>
                                {/* Table Headers */}
                                <View style={styles.tableRow}>
                                  <View style={[styles.tableCell, styles.tableHeaderCell, { flex: 0.8 }]}>
                                    <Text style={styles.tableHeaderText}>Set</Text>
                                  </View>
                                  {isCardio ? (
                                    <>
                                      {exercise.sets[0].duration && (
                                        <View style={[styles.tableCell, styles.tableHeaderCell]}>
                                          <Text style={styles.tableHeaderText}>Time</Text>
                                        </View>
                                      )}
                                      {exercise.sets[0].distance && (
                                        <View style={[styles.tableCell, styles.tableHeaderCell]}>
                                          <Text style={styles.tableHeaderText}>Distance</Text>
                                        </View>
                                      )}
                                      {exercise.sets[0].intensity && (
                                        <View style={[styles.tableCell, styles.tableHeaderCell]}>
                                          <Text style={styles.tableHeaderText}>RPE</Text>
                                        </View>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <View style={[styles.tableCell, styles.tableHeaderCell]}>
                                        <Text style={styles.tableHeaderText}>Reps</Text>
                                      </View>
                                      <View style={[styles.tableCell, styles.tableHeaderCell]}>
                                        <Text style={styles.tableHeaderText}>Weight</Text>
                                      </View>
                                    </>
                                  )}
                                  {isEditingWorkout && (
                                    <View style={[styles.tableCell, styles.tableHeaderCell, { flex: 0.7 }]}>
                                      <Text style={styles.tableHeaderText}>Edit</Text>
                                    </View>
                                  )}
                                </View>
                                
                                {/* Table Rows */}
                                {exercise.sets.map((set, setIndex) => (
                                  <View key={setIndex} style={[styles.tableRow, styles.tableDataRow]}>
                                    <View style={[styles.tableCell, { flex: 0.8 }]}>
                                      <View style={styles.setNumberBadge}>
                                        <Text style={styles.setNumberText}>{setIndex + 1}</Text>
                                      </View>
                                    </View>
                                    {isCardio ? (
                                      <>
                                        {set.duration && (
                                          <View style={styles.tableCell}>
                                            {isEditingWorkout ? (
                                              <TextInput
                                                style={styles.tableCellInput}
                                                value={set.duration ?? ""}
                                                onChangeText={(value) => updateExerciseSetField(index, setIndex, "duration", value)}
                                                keyboardType="decimal-pad"
                                                placeholder="0"
                                                placeholderTextColor={colors.textMuted}
                                              />
                                            ) : (
                                              <Text style={styles.tableCellText}>{set.duration}m</Text>
                                            )}
                                          </View>
                                        )}
                                        {set.distance && (
                                          <View style={styles.tableCell}>
                                            {isEditingWorkout ? (
                                              <TextInput
                                                style={styles.tableCellInput}
                                                value={set.distance ?? ""}
                                                onChangeText={(value) => updateExerciseSetField(index, setIndex, "distance", value)}
                                                keyboardType="decimal-pad"
                                                placeholder="0"
                                                placeholderTextColor={colors.textMuted}
                                              />
                                            ) : (
                                              <Text style={styles.tableCellText}>
                                                {set.distance} {settings.distanceUnit}
                                              </Text>
                                            )}
                                          </View>
                                        )}
                                        {set.intensity && (
                                          <View style={styles.tableCell}>
                                            {isEditingWorkout ? (
                                              <TextInput
                                                style={styles.tableCellInput}
                                                value={set.intensity ?? ""}
                                                onChangeText={(value) => updateExerciseSetField(index, setIndex, "intensity", value)}
                                                keyboardType="decimal-pad"
                                                placeholder="0"
                                                placeholderTextColor={colors.textMuted}
                                              />
                                            ) : (
                                              <Text style={styles.tableCellText}>{set.intensity}</Text>
                                            )}
                                          </View>
                                        )}
                                      </>
                                    ) : (
                                      <>
                                        <View style={styles.tableCell}>
                                          {isEditingWorkout ? (
                                            <TextInput
                                              style={styles.tableCellInput}
                                              value={set.reps ?? ""}
                                              onChangeText={(value) => updateExerciseSetField(index, setIndex, "reps", value)}
                                              keyboardType="number-pad"
                                              placeholder="0"
                                              placeholderTextColor={colors.textMuted}
                                            />
                                          ) : (
                                            <Text style={styles.tableCellText}>{set.reps || '-'}</Text>
                                          )}
                                        </View>
                                        <View style={styles.tableCell}>
                                          {isEditingWorkout ? (
                                            <TextInput
                                              style={styles.tableCellInput}
                                              value={set.weight ?? ""}
                                              onChangeText={(value) => updateExerciseSetField(index, setIndex, "weight", value)}
                                              keyboardType="decimal-pad"
                                              placeholder="0"
                                              placeholderTextColor={colors.textMuted}
                                            />
                                          ) : (
                                            <Text style={styles.tableCellText}>
                                              {set.weight ? convertAndFormatWeight(set.weight, set.weightUnit, modalWorkout) : '-'}
                                            </Text>
                                          )}
                                        </View>
                                      </>
                                    )}
                                    {isEditingWorkout && (
                                      <View style={[styles.tableCell, { flex: 0.7 }]}>
                                        <TouchableOpacity
                                          style={styles.inlineDeleteButton}
                                          onPress={() => deleteExerciseSet(index, setIndex)}
                                          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
                                        >
                                          <Ionicons name="trash-outline" size={16} color={colors.error} />
                                        </TouchableOpacity>
                                      </View>
                                    )}
                                  </View>
                                ))}
                              </View>
                            </View>
                          </>
                        ) : (
                          <View style={styles.noSetsContainer}>
                            <Ionicons name="information-circle-outline" size={24} color={colors.textMuted} />
                            <Text style={styles.noSetsText}>No sets recorded</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              <View style={styles.modalBottomPadding} />
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // Base Layout
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  calendarScrollContent: {
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
  },

  // Enhanced Header with Gradient
  headerContainer: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerGradient: {
    paddingTop: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  navButton: {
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
  monthYearContainer: {
    flex: 1,
    alignItems: "center",
  },
  monthYearText: {
    ...typography.titleLarge,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 4,
  },
  todayIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  monthYearSubtext: {
    ...typography.labelSmall,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  // Enhanced Segmented Control
  segmentedHeaderWrap: {
    marginHorizontal: 20,
    marginTop: 16,
  },
  segmentedHeaderWrapCalendar: {
    marginTop: 12,
  },
  segmentedContainer: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
    position: "relative",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentIndicator: {
    position: "absolute",
    top: 6,
    bottom: 6,
    backgroundColor: colors.card,
    borderRadius: 12,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  segmentText: {
    color: colors.textSecondary,
    fontWeight: "600",
    ...typography.bodyLarge,
  },
  segmentTextActive: {
    color: colors.text,
  },

  // Streak Banner Styles
  streakBanner: {
  marginHorizontal: 20,
  marginBottom: 20,
  marginTop: 16,
  borderRadius: 20,
  overflow: 'hidden',
  shadowColor: colors.warning,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.2,
  shadowRadius: 8,
  elevation: 4,
},
streakBannerGradient: {
  // Removed position and overflow properties
},
  streakBannerInner: {
  flexDirection: 'row',
  alignItems: 'center',
  padding: 20,
  gap: 16,
},
  streakBannerContent: {
  flex: 1,
},
  streakNumberRow: {
  flexDirection: 'row',
  alignItems: 'baseline',
  gap: 6,
  marginBottom: 2,
},
  streakBannerNumber: {
  ...typography.displaySmall,
  fontWeight: '800',
  color: 'white',
},
  streakBannerDays: {
  ...typography.labelMedium,
  fontWeight: '700',
  color: 'rgba(255,255,255,0.85)',
},
  streakBannerLabel: {
  ...typography.bodyLarge,
  fontWeight: '600',
  color: 'white',
  opacity: 0.9,
},
  streakMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakBannerSubtext: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
  },
  streakChevron: {
    opacity: 0.8,
  },

  // History hero
  historyHeroSection: {
    paddingHorizontal: 20,
    marginTop: 12,
    marginBottom: 16,
  },
  historyHeroCard: {
    borderRadius: 24,
    padding: 22,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  historyHeroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
    gap: 12,
    flexWrap: 'wrap',
  },
  historyHeroTextGroup: {
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  historyHeroEyebrow: {
    ...typography.labelLarge,
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  historyHeroTitle: {
    ...typography.headlineMedium,
    fontWeight: '800',
    marginTop: 4,
  },
  historyHeroStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.surface,
    borderRadius: 999,
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '45%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyHeroStreakText: {
    fontWeight: '600',
    ...typography.labelMedium,
    flexShrink: 1,
    minWidth: 0,
    color: colors.textSecondary,
  },
  historyHeroStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  historyHeroStat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    minWidth: 0,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyHeroStatValue: {
    color: colors.text,
    ...typography.monoLarge,
    fontWeight: '800',
    marginBottom: 3,
    textAlign: 'center',
    width: '100%',
  },
  historyHeroStatLabel: {
    color: colors.textSecondary,
    ...typography.labelSmall,
    fontWeight: '600',
    textTransform: 'uppercase',
    textAlign: 'center',
    marginTop: 2,
    flexShrink: 1,
  },

  // Filters/search card
  historyFiltersCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
    gap: 16,
  },
  historySearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    height: 48,
  },
  historySearchInput: {
    flex: 1,
    color: colors.text,
    ...typography.bodyLarge,
  },
  historyFilterRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  historyFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'transparent',
    justifyContent: 'center',
    width: '32%',
    minWidth: 0,
  },
  historyFilterChipActive: {
    backgroundColor: colors.card,
    borderColor: colors.primary + '70',
  },
  historyFilterChipText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textSecondary,
    flexShrink: 1,
    textAlign: 'center',
  },
  historyFilterChipTextActive: {
    color: colors.primary,
  },
  historyFilterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyFilterMetaText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textMuted,
  },
  historyFilterReset: {
    ...typography.labelMedium,
    fontWeight: '700',
    color: colors.primary,
  },

  // Enhanced Prompts
  promptContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  schedulePromptCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.warning + '30',
    shadowColor: colors.warning,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  noPlanPromptCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.primary + '30',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  promptGradient: {
    padding: 24,
  },
  promptContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  promptIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promptText: {
    flex: 1,
  },
  promptTitle: {
    ...typography.titleMedium,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  promptSubtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  promptButton: {
    backgroundColor: colors.warning,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    shadowColor: colors.warning,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  promptButtonText: {
    color: 'white',
    ...typography.labelLarge,
    fontWeight: '600',
  },

  // Enhanced Calendar
  calendarContainer: {
    marginHorizontal: 20,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  calendarHeader: {
    marginBottom: 16,
    alignItems: "flex-start",
    gap: 10,
  },
  calendarEyebrow: {
    ...typography.overline,
    color: colors.textSecondary,
    letterSpacing: 0.6,
  },
  calendarTitle: {
    ...typography.titleLarge,
    fontWeight: '800',
    color: colors.text,
  },
  calendarSubtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  calendarPillRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  calendarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarPillText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Schedule adjuster
  scheduleAdjustCard: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    gap: 12,
  },
  scheduleAdjustHeader: {
    flexDirection: 'column',
    gap: 6,
  },
  scheduleAdjustTitle: {
    ...typography.titleMedium,
    fontWeight: '700',
    color: colors.text,
  },
  scheduleAdjustSubtitle: {
    ...typography.labelLarge,
    color: colors.textSecondary,
  },
  scheduleAdjustPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  adjustValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary,
    minWidth: 150,
    alignSelf: 'flex-start',
  },
  adjustValueText: {
    ...typography.labelLarge,
    fontWeight: '700',
    color: colors.text,
  },
  adjustPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adjustPrimaryText: {
    ...typography.labelLarge,
    fontWeight: '700',
    color: colors.text,
  },
  offsetOpenButton: {
    marginTop: 12,
    width: '100%',
    justifyContent: 'center',
  },
  offsetSheetTitle: {
    ...typography.titleMedium,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  offsetSheetSubtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  offsetPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  offsetGhostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  offsetGhostText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  offsetControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginVertical: 12,
  },
  offsetStepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offsetStepperText: {
    ...typography.labelLarge,
    fontWeight: '700',
    color: colors.text,
  },
  offsetValueBubble: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offsetValueText: {
    ...typography.labelLarge,
    fontWeight: '700',
    color: colors.text,
  },
  offsetValueSubtext: {
    ...typography.labelSmall,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
  },
  offsetModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  offsetModalTitle: {
    ...typography.titleMedium,
    fontWeight: '700',
    color: colors.text,
  },
  offsetCloseButton: {
    padding: 4,
  },
  offsetFloatingWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  offsetFloatingContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: Platform.OS === 'ios' ? 104 : 88,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 10,
    gap: 10,
  },
  offsetFloatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offsetActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  offsetActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  offsetActionButtonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  offsetActionButtonDisabled: {
    opacity: 0.45,
  },
  offsetActionText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.text,
  },
  offsetActionTextPrimary: {
    color: 'white',
  },
  offsetHelperText: {
    ...typography.labelMedium,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  offsetDismissOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  // Workout Types
  workoutTypesSection: {
    marginBottom: 20,
  },
  workoutTypesTitle: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 12,
  },
  workoutLegendScroll: {
    marginHorizontal: -20,
  },
  workoutLegendContent: {
    paddingHorizontal: 20,
  },
  workoutTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  workoutTypeColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  workoutTypeText: {
    ...typography.labelLarge,
    color: colors.textSecondary,
  },

  // Calendar Grid
  dayHeadersRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'center',
  },
  dayHeaderText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textMuted,
  },
  calendarGrid: {
    marginBottom: 16,
  },
  calendarRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    padding: 3,
  },
  dayContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    position: 'relative',
    backgroundColor: colors.surface,
  },
  emptyDay: {
    flex: 1,
  },
  todayMarker: {
    position: 'absolute',
    top: 4,
    width: 14,
    height: 3,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  completedDayContainer: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.success,
  },
  scheduledDayContainer: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.textMuted + '60',
  },
  dayNumber: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  completedDayText: {
    color: colors.text,
    fontWeight: '700',
  },
  todayDayText: {
    color: colors.primary,
    fontWeight: '800',
  },
  scheduledDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  // Calendar Legend
  legendChips: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 10,
    flexWrap: 'nowrap',
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 1,
  },
  legendChipText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  legendDotOutline: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  legendTodayMarker: {
    width: 14,
    height: 4,
    borderRadius: 999,
  },

  // Timeline list
  timelineContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  timelineListContent: {
    paddingBottom: 54,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  timelineColumn: {
    width: 28,
    alignItems: 'center',
  },
  timelineDotOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary + '18',
    borderWidth: 1,
    borderColor: colors.primary + '60',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.primary + '22',
    marginTop: 6,
    marginBottom: -14,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  timelineCardCurrent: {
    borderColor: colors.success + '45',
    backgroundColor: colors.success + '08',
  },
  timelineTitleBlock: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  timelineCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  timelineDate: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  timelineWorkoutName: {
    ...typography.titleMedium,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  currentSessionInlineLabel: {
    marginTop: 8,
    alignSelf: 'flex-start',
    ...typography.labelSmall,
    color: colors.success,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  timelineDeleteButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineMetaRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  timelineStat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 9,
  },
  timelineStatIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  timelineStatValue: {
    ...typography.titleSmall,
    fontWeight: '800',
    color: colors.text,
  },
  timelineStatLabel: {
    ...typography.labelSmall,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  timelineExercisesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timelineExerciseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timelineExerciseText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.text,
  },
  timelineExerciseTextMuted: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textMuted,
  },

  // Section Headers
  sectionHeader: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: colors.background,
  },
  sectionHeaderText: {
    ...typography.titleLarge,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  sectionDivider: {
    height: 3,
    backgroundColor: colors.primary + '50',
    borderRadius: 2,
    width: 48,
  },

  // Enhanced Workout Cards
  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  dateContainer: {
    alignItems: 'center',
    marginRight: 16,
  },
  dateCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  dateDay: {
    ...typography.titleMedium,
    fontWeight: '800',
    color: 'white',
  },
  dateMonth: {
    ...typography.overline,
    fontWeight: '600',
    color: 'white',
    opacity: 0.9,
  },
  dayOfWeek: {
    ...typography.labelSmall,
    color: colors.textMuted,
  },
  workoutContent: {
    flex: 1,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  workoutName: {
    ...typography.titleMedium,
    color: colors.text,
    flex: 1,
    marginRight: 12,
  },
  exerciseCount: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  exerciseCountText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.primary,
  },
  workoutStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  // Empty States
  emptySearchState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptySearchTitle: {
    ...typography.titleLarge,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySearchText: {
    ...typography.bodyLarge,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  clearSearchButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  clearSearchButtonText: {
    color: 'white',
    ...typography.labelLarge,
    fontWeight: '600',
  },

  // Enhanced Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  modalTitleContainer: {
    flex: 1,
    marginRight: 16,
  },
  modalEyebrow: {
    ...typography.overline,
    color: colors.textSecondary,
    marginBottom: 4,
    letterSpacing: 0.6,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    ...typography.headlineSmall,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  modalDate: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeaderButtonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalHeaderButtonText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modalHeaderButtonPrimaryText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: 'white',
  },
  modalContent: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Enhanced Workout Summary
  workoutSummaryCard: {
    backgroundColor: colors.card,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryHeader: {
    marginBottom: 18,
  },
  workoutDetailName: {
    ...typography.headlineSmall,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  summaryCaption: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginBottom: 14,
  },
  summaryStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryStatText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Enhanced Action Buttons
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 2,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  primaryActionButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  actionButtonText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  primaryActionText: {
    color: 'white',
  },

  // Enhanced Exercises List
  exercisesList: {
    padding: 20,
  },
  exercisesTitle: {
    ...typography.titleLarge,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 16,
  },
  exerciseDetailCard: {
    backgroundColor: colors.card,
    padding: 18,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  exerciseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  exerciseNameContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    minWidth: 0,
    marginBottom: 12,
  },
  exerciseDetailName: {
    ...typography.titleMedium,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
    marginRight: 12,
  },
  exerciseTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseTypeText: {
    ...typography.labelSmall,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  exercisePerformanceInline: {
    ...typography.labelLarge,
    color: colors.textSecondary,
    paddingRight: 12,
  },
  exercisePerformanceScroll: {
    width: '100%',
  },
  exercisePerformanceScrollContent: {
    paddingRight: 4,
  },
  exercisePerformanceCard: {
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  exercisePerformanceLabel: {
    ...typography.overline,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  exerciseSetsContainer: {
    marginTop: 8,
  },
  inlineDeleteButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
    alignSelf: 'flex-start',
  },

  // Sets Table Styles
  setsTableContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  }, // Sets Table Styles (continued)
  setsTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  setsTableTitle: {
    ...typography.labelLarge,
    fontWeight: '700',
    color: colors.text,
  },
  setsTableMeta: {
    ...typography.labelMedium,
    color: colors.textMuted,
    fontWeight: '600',
  },
  setsTable: {
    backgroundColor: colors.card,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tableDataRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableCell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableHeaderCell: {
    backgroundColor: colors.surface,
    paddingVertical: 10,
  },
  tableHeaderText: {
    ...typography.labelMedium,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  tableCellText: {
    ...typography.bodyMedium,
    color: colors.text,
    textAlign: 'center',
  },
  tableCellInput: {
    ...typography.bodyMedium,
    color: colors.text,
    textAlign: 'center',
    width: '100%',
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  setNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  setNumberText: {
    ...typography.labelMedium,
    fontWeight: '700',
    color: 'white',
  },

  // No Sets State
  noSetsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  noSetsText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },

  // Modal Bottom Padding
  modalBottomPadding: {
    height: 40,
  },
});



