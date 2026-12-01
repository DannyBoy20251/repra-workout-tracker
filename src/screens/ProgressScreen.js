// src/screens/ProgressScreen.js - ENHANCED WITH CHARTS & DATE SELECTION
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Dimensions,
  Platform,
  KeyboardAvoidingView,  // Add this
  TouchableWithoutFeedback, // Add this
  Keyboard,  // Add this
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { useSettings } from "../contexts/SettingsContext";
import { useTheme } from "../contexts/ThemeContext";
import { Animated } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import Svg, { Circle, Polyline, Defs, LinearGradient, Stop, Polygon } from 'react-native-svg';
import { useCustomAlert } from '../components/CustomAlert';
import StatCard from "../components/atoms/StatCard";
import SectionHeader from "../components/atoms/SectionHeader";
import EmptyState from "../components/atoms/EmptyState";
import SegmentedControl from "../components/atoms/SegmentedControl";

const SCREEN_WIDTH = Dimensions.get("window").width;
const WORKOUT_HISTORY_KEY = "@workout_history";
const BODY_MEASUREMENTS_KEY = "@body_measurements";
const MEASUREMENT_DATA_KEY = "@measurement_data";

// Default measurement types that users start with
const DEFAULT_MEASUREMENTS = [
  {
    id: "weight",
    name: "Weight",
    unit: "lbs",
    altUnit: "kg",
    icon: "scale-outline",
  },
  {
    id: "body_fat",
    name: "Body Fat %",
    unit: "%",
    altUnit: "%",
    icon: "analytics-outline",
  },
  {
    id: "chest",
    name: "Chest",
    unit: "in",
    altUnit: "cm",
    icon: "body-outline",
  },
  {
    id: "waist",
    name: "Waist",
    unit: "in",
    altUnit: "cm",
    icon: "body-outline",
  },
];

// Additional measurements users can add
const ADDITIONAL_MEASUREMENTS = [
  {
    id: "shoulders",
    name: "Shoulders",
    unit: "in",
    altUnit: "cm",
    icon: "body-outline",
  },
  {
    id: "arms",
    name: "Arms",
    unit: "in",
    altUnit: "cm",
    icon: "fitness-outline",
  },
  {
    id: "forearms",
    name: "Forearms",
    unit: "in",
    altUnit: "cm",
    icon: "fitness-outline",
  },
  {
    id: "thighs",
    name: "Thighs",
    unit: "in",
    altUnit: "cm",
    icon: "body-outline",
  },
  {
    id: "calves",
    name: "Calves",
    unit: "in",
    altUnit: "cm",
    icon: "body-outline",
  },
  { 
    id: "neck", 
    name: "Neck", 
    unit: "in", 
    altUnit: "cm", 
    icon: "body-outline",
  },
  { 
    id: "hips", 
    name: "Hips", 
    unit: "in", 
    altUnit: "cm", 
    icon: "body-outline",
  },
];

const applyMeasurementPalette = (measurements, palette) =>
  measurements.map((measurement) => ({
    ...measurement,
    color: palette?.[measurement.id] || palette?.weight || "#C62828",
  }));

const createEmptyDashboardStats = (weightUnit = "lbs") => ({
  allTimeWorkouts: 0,
  allTimeDuration: 0,
  thisWeekWorkouts: 0,
  thisWeekDuration: 0,
  thisWeekSets: 0,
  avgWorkoutDuration: 0,
  allTimeSets: 0,
  currentStreakDays: 0,
  bestWeekWorkouts: 0,
  activeWeeksCount: 0,
  trackedExercisesCount: 0,
  topLift: null,
  latestPr: null,
  weightUnit,
});

const getStartOfWeek = (dateInput) => {
  const date = new Date(dateInput);
  const daysToSubtract = date.getDay() === 0 ? 6 : date.getDay() - 1;
  date.setDate(date.getDate() - daysToSubtract);
  date.setHours(0, 0, 0, 0);
  return date;
};

const buildProgressDashboardStats = (
  history,
  currentWeightUnit,
  convertWeight
) => {
  const empty = createEmptyDashboardStats(currentWeightUnit);
  if (!Array.isArray(history) || history.length === 0) {
    return empty;
  }

  const now = new Date();
  const startOfWeek = getStartOfWeek(now);
  const weekCounts = new Map();
  const workoutDateSet = new Set();
  const exerciseSessions = new Map();

  let allTimeDuration = 0;
  let allTimeSets = 0;
  let thisWeekWorkouts = 0;
  let thisWeekDuration = 0;
  let thisWeekSets = 0;

  history.forEach((workout) => {
    const workoutDate = new Date(`${workout.date}T00:00:00`);
    if (Number.isNaN(workoutDate.getTime())) {
      return;
    }

    const duration = Number(workout.duration || 0);
    const workoutSets = (workout.exercises || []).reduce(
      (sum, exercise) => sum + (Array.isArray(exercise.sets) ? exercise.sets.length : 0),
      0
    );

    allTimeDuration += duration;
    allTimeSets += workoutSets;
    workoutDateSet.add(workout.date);

    if (workoutDate >= startOfWeek && workoutDate <= now) {
      thisWeekWorkouts += 1;
      thisWeekDuration += duration;
      thisWeekSets += workoutSets;
    }

    const weekKey = getStartOfWeek(workoutDate).toISOString().slice(0, 10);
    weekCounts.set(weekKey, (weekCounts.get(weekKey) || 0) + 1);

    (workout.exercises || []).forEach((exercise) => {
      if (!exercise?.name || !Array.isArray(exercise.sets)) {
        return;
      }

      let maxWeightInSession = 0;

      exercise.sets.forEach((set) => {
        if (!set.weight || set.weight === "") {
          return;
        }

        let weight = parseFloat(set.weight);
        const storedUnit = set.weightUnit || workout.weightUnit || "lbs";
        if (Number.isNaN(weight) || weight <= 0) {
          return;
        }

        if (storedUnit !== currentWeightUnit) {
          weight = parseFloat(
            convertWeight(weight.toString(), storedUnit, currentWeightUnit)
          );
        }

        if (!Number.isNaN(weight) && weight > maxWeightInSession) {
          maxWeightInSession = weight;
        }
      });

      if (maxWeightInSession <= 0) {
        return;
      }

      const key = exercise.name.toLowerCase();
      if (!exerciseSessions.has(key)) {
        exerciseSessions.set(key, {
          name: exercise.name,
          sessions: new Map(),
        });
      }

      const entry = exerciseSessions.get(key);
      const existingSession = entry.sessions.get(workout.date);
      if (!existingSession || maxWeightInSession > existingSession.weight) {
        entry.sessions.set(workout.date, {
          date: workout.date,
          weight: maxWeightInSession,
          unit: currentWeightUnit,
        });
      }
    });
  });

  const sortedWorkoutDates = Array.from(workoutDateSet)
    .map((date) => new Date(`${date}T00:00:00`))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((a, b) => b - a);

  let currentStreakDays = 0;
  for (let index = 0; index < sortedWorkoutDates.length; index += 1) {
    if (index === 0) {
      currentStreakDays = 1;
      continue;
    }

    const previous = sortedWorkoutDates[index - 1];
    const current = sortedWorkoutDates[index];
    const diffDays = Math.round((previous - current) / 86400000);

    if (diffDays === 1) {
      currentStreakDays += 1;
    } else {
      break;
    }
  }

  let topLift = null;
  let latestPr = null;

  exerciseSessions.forEach((exercise) => {
    const sessionList = Array.from(exercise.sessions.values()).sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    let runningBest = 0;
    sessionList.forEach((session) => {
      if (!topLift || session.weight > topLift.weight) {
        topLift = {
          exerciseName: exercise.name,
          weight: session.weight,
          unit: session.unit,
          date: session.date,
        };
      }

      if (session.weight > runningBest) {
        runningBest = session.weight;
        if (
          !latestPr ||
          new Date(`${session.date}T00:00:00`) >
            new Date(`${latestPr.date}T00:00:00`)
        ) {
          latestPr = {
            exerciseName: exercise.name,
            weight: session.weight,
            unit: session.unit,
            date: session.date,
          };
        }
      }
    });
  });

  return {
    allTimeWorkouts: history.length,
    allTimeDuration,
    thisWeekWorkouts,
    thisWeekDuration,
    thisWeekSets,
    avgWorkoutDuration: history.length > 0 ? Math.round(allTimeDuration / history.length) : 0,
    allTimeSets,
    currentStreakDays,
    bestWeekWorkouts: Math.max(0, ...weekCounts.values()),
    activeWeeksCount: weekCounts.size,
    trackedExercisesCount: exerciseSessions.size,
    topLift,
    latestPr,
    weightUnit: currentWeightUnit,
  };
};

export default function ProgressScreen() {
  const { settings, getWeightUnit, convertWeight } = useSettings();
  const { colors, typography } = useTheme();
  const { showAlert } = useCustomAlert();
  const styles = useMemo(() => createStyles(colors, typography), [colors, typography]);
  const defaultMeasurements = useMemo(
    () => applyMeasurementPalette(DEFAULT_MEASUREMENTS, colors.measurementColors),
    [colors.measurementColors]
  );
  const additionalMeasurements = useMemo(
    () => applyMeasurementPalette(ADDITIONAL_MEASUREMENTS, colors.measurementColors),
    [colors.measurementColors]
  );

  // State
  const [dashboardStats, setDashboardStats] = useState(
    createEmptyDashboardStats(getWeightUnit())
  );
  const [activeMeasurements, setActiveMeasurements] =
    useState(defaultMeasurements);
  const [measurementData, setMeasurementData] = useState({});
  const [exerciseProgress, setExerciseProgress] = useState([]);
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedMeasurement, setSelectedMeasurement] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [recordValue, setRecordValue] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState("");
  const [weeklyGoal, setWeeklyGoal] = useState(4); // Default goal
  const [showGoalModal, setShowGoalModal] = useState(false);
const [goalInput, setGoalInput] = useState("");
  const [isEditingEntry, setIsEditingEntry] = useState(false);
  const [editingOriginalDate, setEditingOriginalDate] = useState(null);
  const [activeSection, setActiveSection] = useState("stats");

  // Helper functions
  const getCurrentDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

  const getMeasurementData = useCallback(
    (measurementId) => {
      return measurementData[measurementId] || [];
    },
    [measurementData]
  );

  const getLatestMeasurement = (measurementId) => {
    const data = getMeasurementData(measurementId);
    return data.length > 0 ? data[data.length - 1] : null;
  };

  const getTrendDirection = (data) => {
    if (data.length < 2) return "neutral";
    const latest = data[data.length - 1].value;
    const starting = data[0].value;
    const change = latest - starting;
    const changePercent = starting > 0 ? Math.abs(change / starting) * 100 : 0;

    if (changePercent < 0.5) return "neutral";
    return change > 0 ? "up" : "down";
  };

  const getDisplayUnit = useCallback(
    (measurement) => {
      if (measurement.id === "weight") {
        return getWeightUnit();
      } else if (measurement.unit === "in" || measurement.unit === "cm") {
        return getWeightUnit() === "lbs" ? "in" : "cm";
      }
      return measurement.unit;
    },
    [getWeightUnit]
  );

  // Date helper functions
const isToday = (date) => {
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

const isYesterday = (date) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date.toDateString() === yesterday.toDateString();
};

const navigateMonth = (direction) => {
  const newDate = new Date(selectedDate);
  newDate.setMonth(newDate.getMonth() + direction);
  setSelectedDate(newDate);
};

const isCurrentOrFutureMonth = () => {
  const current = new Date();
  const selected = new Date(selectedDate);
  return selected.getFullYear() >= current.getFullYear() && 
         selected.getMonth() >= current.getMonth();
};

const selectDate = (date) => {
  setSelectedDate(date);
};

const generateCalendarDays = () => {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const today = new Date();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - firstDay.getDay());
  
  const days = [];
  const currentDate = new Date(startDate);
  
  for (let i = 0; i < 42; i++) {
    const isCurrentMonth = currentDate.getMonth() === month;
    const isFuture = currentDate > today;
    const isSelected = currentDate.toDateString() === selectedDate.toDateString();
    const isThisToday = currentDate.toDateString() === today.toDateString();
    
    days.push({
      date: new Date(currentDate),
      day: currentDate.getDate(),
      isCurrentMonth,
      isFuture,
      isSelected,
      isToday: isThisToday,
    });
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return days;
};
  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0
      ? `${hours}h ${remainingMinutes}m`
      : `${hours}h`;
  };

  // Load data functions
  useFocusEffect(
    useCallback(() => {
      loadAllData();
    }, [])
  );

  const loadAllData = async () => {
  setLoading(true);
  await Promise.all([
    loadWorkoutStats(),
    loadMeasurements(),
    loadMeasurementData(),
    loadExerciseProgress(),
    loadWeeklyGoal(), // Add this line
  ]);
  setLoading(false);
};

  const loadWorkoutStats = async () => {
    try {
      const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      if (!historyData) {
        setDashboardStats(createEmptyDashboardStats(getWeightUnit()));
        return;
      }

      const history = JSON.parse(historyData);
      setDashboardStats(
        buildProgressDashboardStats(history, getWeightUnit(), convertWeight)
      );
    } catch (err) {
      console.error("Failed to load workout stats", err);
    }
  };

  const loadMeasurements = async () => {
    try {
      const stored = await AsyncStorage.getItem(BODY_MEASUREMENTS_KEY);
      if (stored) {
        setActiveMeasurements(
          applyMeasurementPalette(JSON.parse(stored), colors.measurementColors)
        );
      } else {
        setActiveMeasurements(defaultMeasurements);
      }
    } catch (err) {
      console.error("Failed to load measurements", err);
    }
  };

  const loadMeasurementData = async () => {
    try {
      const stored = await AsyncStorage.getItem(MEASUREMENT_DATA_KEY);
      if (stored) {
        setMeasurementData(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load measurement data", err);
    }
  };

  const loadWeeklyGoal = async () => {
  try {
    const stored = await AsyncStorage.getItem("@weekly_goal");
    if (stored) {
      setWeeklyGoal(parseInt(stored));
    }
  } catch (err) {
    console.error("Failed to load weekly goal", err);
  }
};

const saveWeeklyGoal = async (goal) => {
  try {
    await AsyncStorage.setItem("@weekly_goal", goal.toString());
    setWeeklyGoal(goal);
  } catch (err) {
    console.error("Failed to save weekly goal", err);
  }
};

  const loadExerciseProgress = async () => {
    try {
      const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      if (!historyData) return;

      const history = JSON.parse(historyData);
      const exerciseMap = new Map();
      const exerciseHistoryMap = new Map();
      const currentWeightUnit = getWeightUnit();

      history.forEach((workout) => {
        workout.exercises?.forEach((exercise) => {
          const exerciseName = exercise.name.toLowerCase();
          let maxWeightInSession = 0;

          exercise.sets?.forEach((set) => {
            if (set.weight && set.weight !== "") {
              let weight = parseFloat(set.weight);
              const storedUnit = set.weightUnit || workout.weightUnit || "lbs";

              if (storedUnit !== currentWeightUnit) {
                weight = parseFloat(
                  convertWeight(
                    weight.toString(),
                    storedUnit,
                    currentWeightUnit
                  )
                );
              }

              if (weight > maxWeightInSession) {
                maxWeightInSession = weight;
              }
            }
          });

          if (maxWeightInSession > 0) {
            const existing = exerciseMap.get(exerciseName);
            if (!existing || maxWeightInSession > existing.maxWeight) {
              exerciseMap.set(exerciseName, {
                name: exercise.name,
                maxWeight: maxWeightInSession,
                date: workout.date,
                unit: currentWeightUnit,
              });
            }

            if (!exerciseHistoryMap.has(exerciseName)) {
              exerciseHistoryMap.set(exerciseName, []);
            }

            const sessionHistory = exerciseHistoryMap.get(exerciseName);
            const existingSessionIndex = sessionHistory.findIndex(
              (s) => s.date === workout.date
            );
            if (existingSessionIndex >= 0) {
              if (
                maxWeightInSession > sessionHistory[existingSessionIndex].weight
              ) {
                sessionHistory[existingSessionIndex].weight =
                  maxWeightInSession;
              }
            } else {
              sessionHistory.push({
                date: workout.date,
                weight: maxWeightInSession,
                unit: currentWeightUnit,
              });
            }
          }
        });
      });

      const progressArray = Array.from(exerciseMap.values())
        .map((exercise) => {
          const exerciseName = exercise.name.toLowerCase();
          const history = exerciseHistoryMap.get(exerciseName) || [];
          history.sort((a, b) => new Date(a.date) - new Date(b.date));

          return {
            ...exercise,
            history: history,
            sessions: history.length,
          };
        })
        .sort((a, b) => b.maxWeight - a.maxWeight);

      setExerciseProgress(progressArray);
    } catch (err) {
      console.error("Failed to load exercise progress", err);
    }
  };

  // Update measurement function
  const handleUpdateMeasurement = async (
    measurementId,
    date,
    newValue,
    rawValue
  ) => {
    if (!isNaN(newValue) && newValue > 0) {
      const updated = { ...measurementData };

      if (!updated[measurementId]) {
        updated[measurementId] = [];
      }

      // Remove existing entry for this date
      updated[measurementId] = updated[measurementId].filter(
        (entry) => entry.date !== date
      );

      // Add new entry
      const measurement = activeMeasurements.find(
        (m) => m.id === measurementId
      );
      updated[measurementId].push({
        date: date,
        value: newValue,
        unit: getDisplayUnit(measurement),
      });

      // Sort by date
      updated[measurementId].sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );

      setMeasurementData(updated);
      await AsyncStorage.setItem(MEASUREMENT_DATA_KEY, JSON.stringify(updated));

      if (Platform.OS === "ios") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } else if (rawValue === "") {
      // Remove the entry if empty
      const updated = { ...measurementData };
      if (updated[measurementId]) {
        updated[measurementId] = updated[measurementId].filter(
          (entry) => entry.date !== date
        );
        setMeasurementData(updated);
        await AsyncStorage.setItem(
          MEASUREMENT_DATA_KEY,
          JSON.stringify(updated)
        );
      }
    }
  };

  // Regular measurement functions
  const handleAddMeasurement = async (measurement) => {
    const updated = [...activeMeasurements, measurement];
    setActiveMeasurements(updated);
    await AsyncStorage.setItem(BODY_MEASUREMENTS_KEY, JSON.stringify(updated));
    setShowAddMeasurementModal(false);

    if (Platform.OS === "ios") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleRemoveMeasurement = async (measurement) => {
    const updated = activeMeasurements.filter((m) => m.id !== measurement.id);
    setActiveMeasurements(updated);
    await AsyncStorage.setItem(BODY_MEASUREMENTS_KEY, JSON.stringify(updated));

    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const confirmRemoveMeasurement = (measurement) => {
    showAlert(
      "Hide measurement?",
      `Remove ${measurement.name} from your dashboard? Your past entries stay saved and you can add it back later.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Hide",
          style: "destructive",
          onPress: () => handleRemoveMeasurement(measurement),
        },
      ]
    );
  };

  const handleRecordMeasurement = async () => {
    if (!recordValue.trim() || !selectedMeasurement) return;

    const value = parseFloat(recordValue);
    if (isNaN(value)) {
      showAlert("Invalid Value", "Please enter a valid number");
      return;
    }

    const dateString = formatDateString(selectedDate);
    const measurementId = selectedMeasurement.id;
    const unit = getDisplayUnit(selectedMeasurement);

    const currentEntries = measurementData[measurementId] || [];
    let nextEntries = currentEntries.filter((entry) => entry.date !== dateString);

    if (isEditingEntry && editingOriginalDate && editingOriginalDate !== dateString) {
      nextEntries = nextEntries.filter((entry) => entry.date !== editingOriginalDate);
    }

    nextEntries.push({ date: dateString, value, unit });
    nextEntries.sort((a, b) => new Date(a.date) - new Date(b.date));

    const updated = { ...measurementData, [measurementId]: nextEntries };
    setMeasurementData(updated);
    await AsyncStorage.setItem(MEASUREMENT_DATA_KEY, JSON.stringify(updated));

    const wasEditing = isEditingEntry;
    const measurement = selectedMeasurement;

    setShowRecordModal(false);
    setShowDatePicker(false);
    setRecordValue("");
    setSelectedMeasurement(null);
    setSelectedDate(new Date());
    setIsEditingEntry(false);
    setEditingOriginalDate(null);

    if (Platform.OS === "ios") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    // Reopen progress modal if we were editing
    if (wasEditing) {
      setTimeout(() => {
        setSelectedMeasurement(measurement);
        setShowProgressModal(true);
      }, 300);
    }
  };

  const openRecordModal = (measurement, entry) => {
    setSelectedMeasurement(measurement);
    if (entry) {
      setRecordValue(entry.value.toString());
      setSelectedDate(new Date(entry.date + "T00:00:00"));
      setIsEditingEntry(true);
      setEditingOriginalDate(entry.date);
    } else {
      setRecordValue("");
      setSelectedDate(new Date());
      setIsEditingEntry(false);
      setEditingOriginalDate(null);
    }
    setShowDatePicker(false);
    setShowRecordModal(true);
  };

  // Filter exercises based on search query
  const filteredExerciseProgress = useMemo(() => {
    if (!exerciseSearchQuery.trim()) {
      return exerciseProgress;
    }

    const query = exerciseSearchQuery.toLowerCase();
    const filtered = exerciseProgress.filter(exercise =>
      exercise.name.toLowerCase().includes(query)
    );

    return filtered;
  }, [exerciseProgress, exerciseSearchQuery]);

  // Measurements available to add (hidden defaults + additional)
  const availableMeasurements = useMemo(() => {
    const hiddenDefaults = defaultMeasurements.filter(
      (m) => !activeMeasurements.find((active) => active.id === m.id)
    );
    const availableAdditional = additionalMeasurements.filter(
      (m) => !activeMeasurements.find((active) => active.id === m.id)
    );
    return [...hiddenDefaults, ...availableAdditional];
  }, [activeMeasurements, additionalMeasurements, defaultMeasurements]);

  // Keep add measurement modal in sync with latest storage/state
  useEffect(() => {
    if (showAddMeasurementModal) {
      loadMeasurements();
    }
  }, [showAddMeasurementModal]);

  // Chart component for measurements
  const MeasurementChart = ({ data, measurement }) => {
    const chartOpacity = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
      Animated.timing(chartOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, []);

    if (!data || data.length === 0) return null;

    const chartData = data.slice(-10);
    const chartWidth = SCREEN_WIDTH - 115;
    const chartHeight = 120;
    const padding = 20;

    const minValue = Math.min(...chartData.map(d => d.value));
    const maxValue = Math.max(...chartData.map(d => d.value));
    const valueRange = maxValue - minValue || 1;

    const lineColor = measurement.color || colors.primary;
    const gradientId = `grad-${measurement.id}`;

    const pointCoords = chartData.map((point, index) => ({
      x: padding + (index * (chartWidth - 2 * padding)) / (chartData.length - 1 || 1),
      y: padding + ((maxValue - point.value) / valueRange) * (chartHeight - 2 * padding),
    }));

    const linePoints = pointCoords.map(p => `${p.x},${p.y}`).join(' ');

    // Polygon closes the area under the line for gradient fill
    const areaPoints = [
      ...pointCoords.map(p => `${p.x},${p.y}`),
      `${pointCoords[pointCoords.length - 1].x},${chartHeight - padding}`,
      `${pointCoords[0].x},${chartHeight - padding}`,
    ].join(' ');

    const yLabels = [];
    for (let i = 0; i <= 4; i++) {
      yLabels.push(minValue + (valueRange * i) / 4);
    }

    return (
      <Animated.View style={[styles.chartContainer, { opacity: chartOpacity }]}>
        <Text style={styles.chartTitle}>{measurement.name} Progress</Text>
        <View style={styles.chartWrapper}>
          <Svg width={chartWidth} height={chartHeight} style={styles.chart}>
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={lineColor} stopOpacity="0.28" />
                <Stop offset="1" stopColor={lineColor} stopOpacity="0" />
              </LinearGradient>
            </Defs>

            {/* Subtle grid lines */}
            {[0, 25, 50, 75, 100].map((percent, index) => {
              const y = padding + (percent / 100) * (chartHeight - 2 * padding);
              return (
                <Polyline
                  key={index}
                  points={`${padding},${y} ${chartWidth - padding},${y}`}
                  fill="none"
                  stroke={colors.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'}
                  strokeWidth="1"
                />
              );
            })}

            {/* Gradient area fill */}
            <Polygon
              points={areaPoints}
              fill={`url(#${gradientId})`}
            />

            {/* Data line */}
            <Polyline
              points={linePoints}
              fill="none"
              stroke={lineColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Data points — last point larger to show current */}
            {pointCoords.map((p, index) => (
              <Circle
                key={index}
                cx={p.x}
                cy={p.y}
                r={index === pointCoords.length - 1 ? 5 : 3}
                fill={index === pointCoords.length - 1 ? lineColor : colors.card}
                stroke={lineColor}
                strokeWidth={index === pointCoords.length - 1 ? 0 : 1.5}
              />
            ))}
          </Svg>
          
          {/* Y-axis labels - positioned correctly */}
          <View style={styles.chartLabels}>
            {yLabels.reverse().map((label, index) => (
              <Text key={index} style={styles.chartLabelText}>
                {formatChartLabel(label)}
              </Text>
            ))}
          </View>
        </View>

        {/* X-axis labels */}
        <View style={styles.chartXLabels}>
          <Text style={styles.chartXLabelText}>
            {new Date(chartData[0]?.date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric"
            })}
          </Text>
          <Text style={styles.chartXLabelText}>
            {new Date(chartData[chartData.length - 1]?.date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric"
            })}
          </Text>
        </View>
      </Animated.View>
    );
  };

  // Render functions
  const getWeeklyGoalStatus = () => {
    if (dashboardStats.thisWeekWorkouts === 0) {
      return "Start your week strong";
    }

    if (dashboardStats.thisWeekWorkouts >= weeklyGoal) {
      return "Goal achieved";
    }

    const remaining = Math.max(weeklyGoal - dashboardStats.thisWeekWorkouts, 0);
    return remaining === 1 ? "1 more to go" : `${remaining} more to go`;
  };

  const formatStatDate = (dateString) => {
    if (!dateString) return "No PR yet";
    return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const renderWorkoutStats = () => (
    <View style={styles.statsContainer}>
      <SectionHeader title="This Week" />

      <View
        style={[
          styles.featuredCard,
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.featuredCardContent}>
          <View style={styles.featuredMainContent}>
            <View style={styles.featuredIconContainer}>
              <Ionicons name="flame" size={30} color={colors.primary} />
            </View>
            <View style={styles.featuredCenterContent}>
              <Text style={[styles.featuredNumber, { color: colors.text }]}>
                {dashboardStats.thisWeekWorkouts}
              </Text>
              <Text style={[styles.featuredLabel, { color: colors.text }]}>
                Workouts this week
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.weekGoalContainer}
            onPress={() => {
              setGoalInput(weeklyGoal.toString());
              setShowGoalModal(true);
            }}
            activeOpacity={0.82}
          >
            <View style={styles.goalHeader}>
              <Text style={[styles.weekGoalText, { color: colors.text }]}>
                Weekly Goal
              </Text>
              <Ionicons
                name="create-outline"
                size={14}
                color={colors.textSecondary}
              />
            </View>

            <View style={styles.goalProgressContainer}>
              <View style={styles.weekProgressBar}>
                <View
                  style={[
                    styles.weekProgressFill,
                    {
                      width: `${Math.min(
                        (dashboardStats.thisWeekWorkouts / weeklyGoal) * 100,
                        100
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.weekGoalProgress, { color: colors.text }]}>
                {dashboardStats.thisWeekWorkouts}/{weeklyGoal}
              </Text>
            </View>

            <Text style={[styles.goalStatusText, { color: colors.textSecondary }]}>
              {getWeeklyGoalStatus()}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.featuredMetricsRow}>
          <View style={styles.featuredMetric}>
            <Text style={styles.featuredMetricValue}>
              {formatDuration(dashboardStats.thisWeekDuration)}
            </Text>
            <Text style={styles.featuredMetricLabel}>Minutes trained</Text>
          </View>
          <View style={styles.featuredMetricDivider} />
          <View style={styles.featuredMetric}>
            <Text style={styles.featuredMetricValue}>
              {dashboardStats.thisWeekSets}
            </Text>
            <Text style={styles.featuredMetricLabel}>Sets logged</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsSection}>
        <SectionHeader title="Overall" />
        <View style={styles.statRow}>
          <StatCard
            icon="trophy-outline"
            value={dashboardStats.allTimeWorkouts}
            label="Total Workouts"
            subtitle="All-time record"
            accentColor={colors.warning}
            style={styles.statCard}
          />

          <StatCard
            icon="hourglass-outline"
            value={formatDuration(dashboardStats.allTimeDuration)}
            label="Total Time"
            accentColor={colors.info}
            style={styles.statCard}
          />
        </View>
        <View style={styles.statRow}>
          <StatCard
            icon="timer-outline"
            value={formatDuration(dashboardStats.avgWorkoutDuration)}
            label="Avg Workout"
            subtitle="Per completed session"
            accentColor={colors.success}
            style={styles.statCard}
          />
          <StatCard
            icon="barbell-outline"
            value={dashboardStats.allTimeSets}
            label="Total Sets"
            subtitle="All logged sessions"
            accentColor={colors.primary}
            style={styles.statCard}
          />
        </View>
      </View>

      <View style={styles.statsSection}>
        <SectionHeader title="Consistency" />
        <View style={styles.statRow}>
          <StatCard
            icon="flame-outline"
            value={dashboardStats.currentStreakDays}
            label="Current Streak"
            unit="days"
            subtitle="Consecutive training days"
            accentColor={colors.primary}
            style={styles.statCard}
          />
          <StatCard
            icon="calendar-outline"
            value={dashboardStats.bestWeekWorkouts}
            label="Best Week"
            unit="workouts"
            subtitle="Highest Monday-Sunday total"
            accentColor={colors.warning}
            style={styles.statCard}
          />
        </View>
        <View style={styles.statRow}>
          <StatCard
            icon="pulse-outline"
            value={dashboardStats.activeWeeksCount}
            label="Active Weeks"
            subtitle="Weeks with training logged"
            accentColor={colors.info}
            style={styles.fullWidthStatCard}
          />
        </View>
      </View>

      <View style={styles.statsSection}>
        <SectionHeader title="Strength Snapshot" />
        <View style={styles.statRow}>
          <StatCard
            icon="barbell-outline"
            value={dashboardStats.trackedExercisesCount}
            label="Tracked Exercises"
            subtitle="With weight history"
            accentColor={colors.primary}
            style={styles.statCard}
          />
          <StatCard
            icon="sparkles-outline"
            value={formatStatDate(dashboardStats.latestPr?.date)}
            label="Latest PR"
            subtitle={
              dashboardStats.latestPr
                ? dashboardStats.latestPr.exerciseName
                : "Build strength history to unlock"
            }
            accentColor={colors.success}
            style={styles.statCard}
          />
        </View>
        <View style={styles.statRow}>
          <StatCard
            icon="trending-up-outline"
            value={
              dashboardStats.topLift
                ? Math.round(dashboardStats.topLift.weight * 10) / 10
                : 0
            }
            unit={dashboardStats.topLift?.unit || dashboardStats.weightUnit}
            label="Top Lift"
            subtitle={
              dashboardStats.topLift
                ? dashboardStats.topLift.exerciseName
                : "No weighted lifts yet"
            }
            accentColor={colors.warning}
            style={styles.fullWidthStatCard}
          />
        </View>
      </View>
    </View>
  );

  const formatChartLabel = (value) => {
    if (!Number.isFinite(value)) return "";
    const rounded = Math.round(value * 10) / 10;
    return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
  };

  const renderExerciseProgress = () => (
    <View style={styles.exerciseProgressContainer}>
      <SectionHeader title="Exercise Progress" />
      <Text style={styles.sectionSubtitle}>Your personal records</Text>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search exercises..."
          value={exerciseSearchQuery}
          onChangeText={setExerciseSearchQuery}
          placeholderTextColor="#999"
        />
        {exerciseSearchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setExerciseSearchQuery("")}
            style={styles.searchClearButton}
          >
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {exerciseProgress.length === 0 ? (
        <EmptyState
          icon="barbell-outline"
          title="No exercise data yet"
          subtitle="Complete workouts with weights to see your progress"
        />
      ) : filteredExerciseProgress.length === 0 ? (
        <EmptyState
          icon="search"
          title="No exercises found"
          subtitle="Try a different search term"
        />
      ) : (
        <View style={styles.exerciseList}>
          {filteredExerciseProgress.map((exercise, index) => (
            <TouchableOpacity
              key={index}
              style={styles.exerciseProgressCard}
              onPress={() => {
                setSelectedExercise(exercise);
                setShowExerciseModal(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.exerciseProgressRank}>
                <Text style={styles.exerciseProgressRankText}>
                  {exerciseSearchQuery ? (
                    <Ionicons name="barbell" size={16} color={colors.textSecondary} />
                  ) : (
                    index + 1
                  )}
                </Text>
              </View>
              <View style={styles.exerciseProgressInfo}>
                <Text style={styles.exerciseProgressName}>{exercise.name}</Text>
                <Text style={styles.exerciseProgressDate}>
                  {new Date(exercise.date + "T00:00:00").toLocaleDateString(
                    "en-US",
                    {
                      month: "short",
                      day: "numeric",
                    }
                  )}
                </Text>
              </View>
              <View style={styles.exerciseProgressWeight}>
                <Text style={styles.exerciseProgressNumber}>
                  {exercise.maxWeight} {exercise.unit}
                </Text>
                <Text style={styles.exerciseProgressLabel}>Max Weight</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#ccc" />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderMeasurements = () => (
    <View style={styles.measurementsContainer}>
      <View style={styles.sectionHeader}>
        <SectionHeader title="Body Measurements" />
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddMeasurementModal(true)}
          >
            <Ionicons name="add" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.measurementsGrid}>
        {activeMeasurements.map((measurement) => {
          const latest = getLatestMeasurement(measurement.id);
          const data = getMeasurementData(measurement.id);

          return (
            <TouchableOpacity
              key={measurement.id}
              style={styles.measurementCard}
              onPress={() => {
                setSelectedMeasurement(measurement);
                setShowProgressModal(true);
              }}
              onLongPress={() => confirmRemoveMeasurement(measurement)}
              delayLongPress={450}
              activeOpacity={0.8}
            >
              <View style={styles.measurementHeader}>
                <Ionicons
                  name={measurement.icon}
                  size={20}
                  color={measurement.color || colors.primary}
                />
                <Text style={styles.measurementName}>{measurement.name}</Text>
              </View>

              {latest ? (
                <View style={styles.measurementValue}>
                  <View style={styles.measurementNumberContainer}>
                    <Text style={styles.measurementNumber}>
                      {latest.value} {getDisplayUnit(measurement)}
                    </Text>
                    {data.length > 1 && (
                      <View style={styles.trendIndicator}>
                        <Ionicons
                          name={
                            getTrendDirection(data) === "up"
                              ? "trending-up"
                              : getTrendDirection(data) === "down"
                              ? "trending-down"
                              : "remove"
                          }
                          size={14}
                          color="#666"
                        />
                      </View>
                    )}
                  </View>
                  <Text style={styles.measurementDate}>
                    {new Date(latest.date + "T00:00:00").toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                      }
                    )}
                  </Text>
                </View>
              ) : (
                <View style={styles.noDataContainer}>
                  <Text style={styles.noDataText}>No data yet</Text>
                  <TouchableOpacity
                    style={styles.recordButton}
                    onPress={() => openRecordModal(measurement)}
                  >
                    <Text style={styles.recordButtonText}>Record</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topSegmentWrap}>
        <SegmentedControl
          value={activeSection}
          onChange={setActiveSection}
          options={[
            { label: "Stats", value: "stats" },
            { label: "Body", value: "body" },
            { label: "Strength", value: "strength" },
          ]}
        />
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeSection === "stats" ? renderWorkoutStats() : null}
        {activeSection === "body" ? renderMeasurements() : null}
        {activeSection === "strength" ? renderExerciseProgress() : null}
      </ScrollView>

      {/* Add Measurement Modal */}
      <Modal
        visible={showAddMeasurementModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddMeasurementModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Measurement</Text>
            <TouchableOpacity
              onPress={() => setShowAddMeasurementModal(false)}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {availableMeasurements.map((measurement) => (
              <TouchableOpacity
                key={measurement.id}
                style={styles.addMeasurementOption}
                onPress={() => handleAddMeasurement(measurement)}
              >
                <View style={styles.addMeasurementInfo}>
                  <Ionicons
                    name={measurement.icon}
                    size={24}
                    color={measurement.color || colors.primary}
                  />
                  <View style={styles.addMeasurementText}>
                    <Text style={styles.addMeasurementName}>
                      {measurement.name}
                    </Text>
                    <Text style={styles.addMeasurementUnit}>
                      Measured in {getDisplayUnit(measurement)}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name="add-circle"
                  size={24}
                  color={measurement.color || colors.primary}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Goal Setting Modal */}
<Modal
  visible={showGoalModal}
  animationType="fade"
  transparent={true}
>
  <View style={styles.modalOverlay}>
    <View style={styles.goalModalContent}>
      <Text style={styles.goalModalTitle}>Weekly Workout Goal</Text>
      <View style={styles.goalInputContainer}>
        <TextInput
          style={styles.goalInput}
          value={goalInput}
          onChangeText={setGoalInput}
          placeholder="Enter weekly goal"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          autoFocus
        />
        <Text style={styles.goalUnit}>workouts/week</Text>
      </View>
      <View style={styles.goalModalButtons}>
        <TouchableOpacity
          style={styles.goalCancelButton}
          onPress={() => setShowGoalModal(false)}
        >
          <Text style={styles.goalCancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.goalSaveButton}
          onPress={() => {
            const goal = parseInt(goalInput);
            if (!isNaN(goal) && goal > 0 && goal <= 14) {
              saveWeeklyGoal(goal);
              setShowGoalModal(false);
            } else {
              showAlert("Invalid Goal", "Please enter a number between 1 and 14");
            }
          }}
        >
          <Text style={styles.goalSaveText}>Save</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>

{/* Record Measurement Modal - Seamless Transitions */}
<Modal
  visible={showRecordModal}
  animationType="fade"
  transparent={true}
>
  <KeyboardAvoidingView 
    style={styles.modalOverlay}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
  >
    <Animated.View style={[
      styles.recordModalContent,
      showDatePicker && styles.recordModalContentExpanded
    ]}>
      
      {/* Header - Always Visible */}
      <View style={styles.recordModalHeader}>
        <TouchableOpacity
          onPress={() => {
            if (showDatePicker) {
              setShowDatePicker(false);
            } else {
              setShowRecordModal(false);
              setShowDatePicker(false);
              setRecordValue("");
              setSelectedMeasurement(null);
              setSelectedDate(new Date());
            }
          }}
          style={styles.recordModalBackButton}
        >
          <Ionicons 
            name={showDatePicker ? "chevron-back" : "close"} 
            size={24} 
            color="white" 
          />
        </TouchableOpacity>
        
        <Text style={styles.recordModalTitle}>
          {showDatePicker ? "Select Date" : isEditingEntry ? `Edit ${selectedMeasurement?.name}` : `Record ${selectedMeasurement?.name}`}
        </Text>
        
        {showDatePicker && (
          <TouchableOpacity
            onPress={() => setShowDatePicker(false)}
            style={styles.recordModalDoneButton}
          >
            <Text style={styles.recordModalDoneText}>Done</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content Area - Transitions between input and date picker */}
      <ScrollView
        style={styles.recordModalBody}
        contentContainerStyle={styles.recordModalBodyContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {showDatePicker ? (
          // Date Picker View
          <View style={styles.datePickerView}>
            {/* Quick Options */}
            <View style={styles.quickDateRow}>
              <TouchableOpacity
                style={[
                  styles.quickOption,
                  isToday(selectedDate) && styles.quickOptionSelected
                ]}
                onPress={() => setSelectedDate(new Date())}
              >
                <Text style={[
                  styles.quickOptionText,
                  isToday(selectedDate) && styles.quickOptionTextSelected
                ]}>Today</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.quickOption,
                  isYesterday(selectedDate) && styles.quickOptionSelected
                ]}
                onPress={() => {
                  const yesterday = new Date();
                  yesterday.setDate(yesterday.getDate() - 1);
                  setSelectedDate(yesterday);
                }}
              >
                <Text style={[
                  styles.quickOptionText,
                  isYesterday(selectedDate) && styles.quickOptionTextSelected
                ]}>Yesterday</Text>
              </TouchableOpacity>
            </View>

            {/* Calendar */}
            <View style={styles.calendarSection}>
              {/* Month Navigation */}
              <View style={styles.monthNavigation}>
                <TouchableOpacity
                  onPress={() => navigateMonth(-1)}
                  style={styles.monthArrow}
                >
                  <Ionicons name="chevron-back" size={24} color="white" />
                </TouchableOpacity>
                
                <Text style={styles.monthTitle}>
                  {selectedDate.toLocaleDateString("en-US", { 
                    month: "long", 
                    year: "numeric" 
                  })}
                </Text>
                
                <TouchableOpacity
                  onPress={() => navigateMonth(1)}
                  style={styles.monthArrow}
                  disabled={isCurrentOrFutureMonth()}
                >
                  <Ionicons 
                    name="chevron-forward" 
                    size={24} 
                    color={isCurrentOrFutureMonth() ? "#444" : "white"} 
                  />
                </TouchableOpacity>
              </View>

              {/* Calendar Grid */}
              <View style={styles.calendar}>
                {/* Day Headers */}
                <View style={styles.weekHeaders}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                    <Text key={index} style={styles.weekHeaderText}>{day}</Text>
                  ))}
                </View>

                {/* Calendar Days */}
                <View style={styles.calendarDays}>
                  {generateCalendarDays().map((day, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.dayButton,
                        day.isSelected && styles.dayButtonSelected,
                        day.isToday && !day.isSelected && styles.dayButtonToday,
                      ]}
                      onPress={() => day.isCurrentMonth && !day.isFuture && selectDate(day.date)}
                      disabled={!day.isCurrentMonth || day.isFuture}
                    >
                      <Text style={[
                        styles.dayButtonText,
                        !day.isCurrentMonth && styles.dayButtonTextInactive,
                        day.isSelected && styles.dayButtonTextSelected,
                        day.isFuture && styles.dayButtonTextDisabled,
                        day.isToday && !day.isSelected && styles.dayButtonTextToday,
                      ]}>
                        {day.day}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>
        ) : (
          // Input View
          <View style={styles.inputView}>
            {/* Date Selection Row */}
            <TouchableOpacity 
              style={styles.dateSelectionRow}
              onPress={() => setShowDatePicker(true)}
            >
              <View style={styles.dateSelectionLeft}>
                <Ionicons name="calendar-outline" size={20} color={colors.textMuted} />
                <Text style={styles.dateSelectionLabel}>Date</Text>
              </View>
              <View style={styles.dateSelectionRight}>
                <Text style={styles.dateSelectionValue}>
  {selectedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  })}
</Text>
                <Ionicons name="chevron-forward" size={16} color="#666" />
              </View>
            </TouchableOpacity>

            {/* Value Input */}
            <View style={styles.valueInputSection}>
              <Text style={styles.valueInputLabel}>
                {selectedMeasurement?.name}
              </Text>
              <View style={styles.valueInputRow}>
                <TextInput
                  style={styles.valueInput}
                  value={recordValue}
                  onChangeText={setRecordValue}
                  placeholder="0"
                  placeholderTextColor="#666"
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                />
                <Text style={styles.valueInputUnit}>
                  {selectedMeasurement ? getDisplayUnit(selectedMeasurement) : ""}
                </Text>
              </View>
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[
                styles.saveButton,
                !recordValue.trim() && styles.saveButtonDisabled
              ]}
              onPress={handleRecordMeasurement}
              disabled={!recordValue.trim()}
            >
              <Text style={[
                styles.saveButtonText,
                !recordValue.trim() && styles.saveButtonTextDisabled
              ]}>
                {isEditingEntry ? "Update Measurement" : "Save Measurement"}
              </Text>
            </TouchableOpacity>

            {/* Delete Button - Only show when editing */}
            {isEditingEntry && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => {
                  showAlert(
                    "Delete Entry",
                    `Delete this measurement?`,
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: async () => {
                          const updated = { ...measurementData };
                          updated[selectedMeasurement.id] = updated[
                            selectedMeasurement.id
                          ].filter((e) => e.date !== editingOriginalDate);
                          setMeasurementData(updated);
                          await AsyncStorage.setItem(
                            MEASUREMENT_DATA_KEY,
                            JSON.stringify(updated)
                          );

                          const measurement = selectedMeasurement;

                          setShowRecordModal(false);
                          setShowDatePicker(false);
                          setRecordValue("");
                          setSelectedMeasurement(null);
                          setSelectedDate(new Date());
                          setIsEditingEntry(false);
                          setEditingOriginalDate(null);

                          if (Platform.OS === "ios") {
                            Haptics.notificationAsync(
                              Haptics.NotificationFeedbackType.Success
                            );
                          }

                          setTimeout(() => {
                            setSelectedMeasurement(measurement);
                            setShowProgressModal(true);
                          }, 300);
                        },
                      },
                    ]
                  );
                }}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error} />
                <Text style={styles.deleteButtonText}>Delete Entry</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </Animated.View>
  </KeyboardAvoidingView>
</Modal>




      {/* Progress Modal with Charts */}
      <Modal
        visible={showProgressModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowProgressModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedMeasurement?.name} Progress
            </Text>
            <TouchableOpacity onPress={() => setShowProgressModal(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedMeasurement && (
              <View>
                <TouchableOpacity
                  style={styles.recordNewButton}
                  onPress={() => {
                    setShowProgressModal(false);
                    openRecordModal(selectedMeasurement);
                  }}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.recordNewText}>Record New Entry</Text>
                </TouchableOpacity>

                {getMeasurementData(selectedMeasurement.id).length === 0 ? (
                  <View style={styles.noProgressData}>
                    <Ionicons
                      name="trending-up-outline"
                      size={48}
                      color="#ccc"
                    />
                    <Text style={styles.noProgressDataText}>
                      No data recorded yet
                    </Text>
                    <Text style={styles.noProgressDataSubtext}>
                      Record your first measurement to see progress
                    </Text>
                  </View>
                ) : (
                  <View style={styles.progressData}>
                    {/* Chart Section */}
                    {getMeasurementData(selectedMeasurement.id).length > 1 && (
                      <MeasurementChart 
                        data={getMeasurementData(selectedMeasurement.id)} 
                        measurement={selectedMeasurement}
                      />
                    )}
                    
                    {/* Stats Cards */}
                    <View style={styles.measurementStatsContainer}>
                      {(() => {
                        const data = getMeasurementData(selectedMeasurement.id);
                        const latest = data[data.length - 1];
                        const earliest = data[0];
                        const change = data.length > 1 ? latest.value - earliest.value : 0;
                        const changePercent = earliest.value !== 0 ? ((change / earliest.value) * 100) : 0;
                        
                        return (
                          <View style={styles.measurementStats}>
                            <View style={styles.measurementStat}>
                              <Text style={styles.measurementStatNumber}>
                                {latest.value} {latest.unit}
                              </Text>
                              <Text style={styles.measurementStatLabel}>Current</Text>
                            </View>
                            
                            {data.length > 1 && (
                              <>
                                <View style={styles.measurementStat}>
                                  <Text style={[
                                    styles.measurementStatNumber,
                                    { color: change >= 0 ? colors.success : colors.error }
                                  ]}>
                                    {change >= 0 ? '+' : ''}{change.toFixed(1)}
                                  </Text>
                                  <Text style={styles.measurementStatLabel}>Change</Text>
                                </View>
                                
                                <View style={styles.measurementStat}>
                                  <Text style={styles.measurementStatNumber}>
                                    {data.length}
                                  </Text>
                                  <Text style={styles.measurementStatLabel}>Entries</Text>
                                </View>
                              </>
                            )}
                          </View>
                        );
                      })()}
                    </View>

                    {/* History List */}
                    <View style={styles.historySection}>
                      <Text style={styles.historySectionTitle}>Recent Entries</Text>
                      {getMeasurementData(selectedMeasurement.id)
                        .slice(-10)
                        .reverse()
                        .map((entry, index) => (
                          <TouchableOpacity
                            key={index}
                            style={styles.progressEntry}
                            onPress={() => {
                              setShowProgressModal(false);
                              setTimeout(() => {
                                openRecordModal(selectedMeasurement, entry);
                              }, 300);
                            }}
                            onLongPress={() => {
                              showAlert(
                                "Delete Entry",
                                `Delete measurement from ${new Date(
                                  entry.date + "T00:00:00"
                                ).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}?`,
                                [
                                  { text: "Cancel", style: "cancel" },
                                  {
                                    text: "Delete",
                                    style: "destructive",
                                    onPress: async () => {
                                      const updated = { ...measurementData };
                                      updated[selectedMeasurement.id] = updated[
                                        selectedMeasurement.id
                                      ].filter((e) => e.date !== entry.date);
                                      setMeasurementData(updated);
                                      await AsyncStorage.setItem(
                                        MEASUREMENT_DATA_KEY,
                                        JSON.stringify(updated)
                                      );
                                      if (Platform.OS === "ios") {
                                        Haptics.notificationAsync(
                                          Haptics.NotificationFeedbackType.Success
                                        );
                                      }
                                    },
                                  },
                                ]
                              );
                            }}
                            delayLongPress={400}
                            activeOpacity={0.7}
                          >
                            <View style={styles.progressEntryLeft}>
                              <Text style={styles.progressEntryValue}>
                                {entry.value} {entry.unit}
                              </Text>
                              <Text style={styles.progressEntryDate}>
                                {new Date(
                                  entry.date + "T00:00:00"
                                ).toLocaleDateString("en-US", {
                                  weekday: "short",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </Text>
                            </View>
                            <View style={styles.progressEntryActions}>
                              <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                            </View>
                          </TouchableOpacity>
                        ))}

                      {/* Hint */}
                      <View style={styles.entryHint}>
                        <Ionicons name="information-circle-outline" size={14} color="#999" />
                        <Text style={styles.entryHintText}>
                          Tap to edit • Long press to delete
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Exercise Modal - Enhanced with Charts */}
      <Modal
        visible={showExerciseModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowExerciseModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedExercise?.name} Progress
            </Text>
            <TouchableOpacity onPress={() => setShowExerciseModal(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedExercise && (
              <View style={styles.exerciseDetailContainer}>
                {/* Stats Cards */}
                <View style={styles.exerciseStats}>
                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseStatNumber}>
                      {selectedExercise.maxWeight} {selectedExercise.unit}
                    </Text>
                    <Text style={styles.exerciseStatLabel}>Max Weight</Text>
                  </View>
                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseStatNumber}>
                      {selectedExercise.sessions || 0}
                    </Text>
                    <Text style={styles.exerciseStatLabel}>Sessions</Text>
                  </View>
                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseStatNumber}>
                      {new Date(
                        selectedExercise.date + "T00:00:00"
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <Text style={styles.exerciseStatLabel}>Last PR</Text>
                  </View>
                </View>


{/* Progress Chart */}
{selectedExercise.history && selectedExercise.history.length > 1 ? (() => {
  const exChartData = selectedExercise.history.slice(-10);
  const exChartWidth = SCREEN_WIDTH - 115;
  const exChartHeight = 120;
  const exPadding = 20;
  const minWeight = Math.min(...exChartData.map(d => d.weight));
  const maxWeight = Math.max(...exChartData.map(d => d.weight));
  const weightRange = maxWeight - minWeight || 1;

  const exCoords = exChartData.map((point, index) => ({
    x: exPadding + (index * (exChartWidth - 2 * exPadding)) / (exChartData.length - 1 || 1),
    y: exPadding + ((maxWeight - point.weight) / weightRange) * (exChartHeight - 2 * exPadding),
  }));

  const exLinePoints = exCoords.map(p => `${p.x},${p.y}`).join(' ');
  const exAreaPoints = [
    ...exCoords.map(p => `${p.x},${p.y}`),
    `${exCoords[exCoords.length - 1].x},${exChartHeight - exPadding}`,
    `${exCoords[0].x},${exChartHeight - exPadding}`,
  ].join(' ');

  const exYLabels = [];
  for (let i = 0; i <= 4; i++) exYLabels.push(minWeight + (weightRange * i) / 4);

  return (
  <View style={styles.exerciseChartContainer}>
    <Text style={styles.exerciseChartTitle}>Progress Over Time</Text>
    <View style={styles.chartWrapper}>
      <Svg width={exChartWidth} height={exChartHeight} style={styles.chart}>
        <Defs>
          <LinearGradient id="exGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.28" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {[0, 25, 50, 75, 100].map((percent, index) => {
          const y = exPadding + (percent / 100) * (exChartHeight - 2 * exPadding);
          return (
            <Polyline
              key={index}
              points={`${exPadding},${y} ${exChartWidth - exPadding},${y}`}
              fill="none"
              stroke={colors.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'}
              strokeWidth="1"
            />
          );
        })}

        <Polygon points={exAreaPoints} fill="url(#exGrad)" />

        <Polyline
          points={exLinePoints}
          fill="none"
          stroke={colors.primary}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {exCoords.map((p, index) => (
          <Circle
            key={index}
            cx={p.x}
            cy={p.y}
            r={index === exCoords.length - 1 ? 5 : 3}
            fill={index === exCoords.length - 1 ? colors.primary : colors.card}
            stroke={colors.primary}
            strokeWidth={index === exCoords.length - 1 ? 0 : 1.5}
          />
        ))}
      </Svg>

      <View style={styles.chartLabels}>
        {exYLabels.reverse().map((label, index) => (
          <Text key={index} style={styles.chartLabelText}>
            {formatChartLabel(label)}
          </Text>
        ))}
      </View>
    </View>
    
    {/* X-axis labels */}
    <View style={styles.chartXLabels}>
      <Text style={styles.chartXLabelText}>
        {new Date(selectedExercise.history[Math.max(0, selectedExercise.history.length - 10)].date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric"
        })}
      </Text>
      <Text style={styles.chartXLabelText}>
        {new Date(selectedExercise.history[selectedExercise.history.length - 1].date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric"
        })}
      </Text>
    </View>
  </View>
  );
})() : (
  <View style={styles.exerciseNote}>
    <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
    <Text style={styles.exerciseNoteText}>
      Complete more sessions to see detailed progress charts
    </Text>
  </View>
)}

                {/* Session History */}
                {selectedExercise.history &&
                  selectedExercise.history.length > 0 && (
                    <View style={styles.sessionHistory}>
                      <Text style={styles.sessionHistoryTitle}>
                        Session History
                      </Text>
                      {selectedExercise.history
                        .slice(-10)
                        .reverse()
                        .map((session, index) => (
                          <View key={index} style={styles.sessionHistoryItem}>
                            <Text style={styles.sessionHistoryWeight}>
                              {session.weight} {session.unit}
                            </Text>
                            <Text style={styles.sessionHistoryDate}>
                              {new Date(
                                session.date + "T00:00:00"
                              ).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </Text>
                          </View>
                        ))}
                    </View>
                  )}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors, typography) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === "ios" ? 132 : 116,
  },
  topSegmentWrap: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border + "80",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyStateTitle: {
    ...typography.titleLarge,
    color: colors.text,
  },

  // Workout Stats - Updated with goal in top right
  statsContainer: {
    padding: 20,
    paddingBottom: 24,
    gap: 18,
  },
  sectionTitle: {
    ...typography.headlineSmall,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 16,
  },
  sectionSubtitle: {
    ...typography.bodyLarge,
    color: colors.textMuted,
    marginBottom: 16,
    marginTop: -8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerButtons: {
    flexDirection: "row",
    gap: 12,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  statsSection: {
    gap: 12,
  },
  featuredCard: {
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  featuredCardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  featuredIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary + "18",
    borderWidth: 1,
    borderColor: colors.primary + "30",
    justifyContent: "center",
    alignItems: "center",
  },
  featuredNumber: {
    ...typography.displaySmall,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    lineHeight: 42,
    marginBottom: 2,
  },
  featuredLabel: {
    ...typography.titleSmall,
    lineHeight: 22,
  },
  weekGoalContainer: {
    alignItems: "stretch",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    minWidth: 138,
    borderWidth: 1,
    borderColor: colors.border,
  },
  weekGoalText: {
    ...typography.labelMedium,
    fontWeight: "600",
  },
  weekProgressBar: {
    width: "100%",
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 6,
  },
  weekProgressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  weekGoalProgress: {
    ...typography.titleMedium,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  goalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 6,
  },
  goalProgressContainer: {
    alignItems: "stretch",
    marginBottom: 8,
  },
  goalStatusText: {
    ...typography.labelSmall,
    lineHeight: 16,
    textAlign: "center",
  },
  featuredMainContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 16,
  },
  featuredCenterContent: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  featuredMetricsRow: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 14,
  },
  featuredMetric: {
    flex: 1,
    gap: 4,
  },
  featuredMetricDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: colors.border,
  },
  featuredMetricValue: {
    ...typography.monoLarge,
    fontWeight: "800",
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
  featuredMetricLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  statRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
  },
  fullWidthStatCard: {
    flex: 1,
  },
  strengthCtaCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 16,
    justifyContent: "space-between",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  strengthCtaIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary + "16",
    borderWidth: 1,
    borderColor: colors.primary + "30",
  },
  strengthCtaTitle: {
    ...typography.titleMedium,
    fontWeight: "800",
    color: colors.text,
  },
  strengthCtaSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  // Exercise Progress - Added search functionality
  exerciseProgressContainer: {
    padding: 20,
    paddingTop: 12,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyLarge,
    color: colors.text,
    paddingVertical: 0,
  },
  searchClearButton: {
    marginLeft: 12,
    padding: 4,
  },
  noProgressContainer: {
    backgroundColor: colors.card,
    padding: 32,
    borderRadius: 12,
    alignItems: "center",
  },
  noProgressText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 4,
  },
  noProgressSubtext: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: "center",
  },
  exerciseList: {
    gap: 8,
  },
  exerciseProgressCard: {
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  exerciseProgressRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + "20",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  exerciseProgressRankText: {
    ...typography.labelLarge,
    fontWeight: "700",
    color: colors.primary,
  },
  exerciseProgressInfo: {
    flex: 1,
  },
  exerciseProgressName: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 4,
  },
  exerciseProgressDate: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  exerciseProgressWeight: {
    alignItems: "flex-end",
  },
  exerciseProgressNumber: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
  },
  exerciseProgressLabel: {
    ...typography.labelSmall,
    color: colors.textMuted,
    marginTop: 2,
  },

  // Body Measurements
  measurementsContainer: {
    padding: 20,
    paddingTop: 12,
  },
  measurementsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  measurementCard: {
    width: (SCREEN_WIDTH - 52) / 2,
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    minHeight: 120,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  measurementHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  measurementName: {
    ...typography.labelLarge,
    fontWeight: "600",
    color: colors.text,
  },
  measurementValue: {
    flex: 1,
    justifyContent: "center",
  },
  measurementNumberContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  measurementNumber: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
  },
  trendIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  measurementDate: {
    ...typography.labelMedium,
    color: colors.textMuted,
    marginTop: 4,
  },
  noDataContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  recordButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  recordButtonText: {
    color: "white",
    ...typography.labelMedium,
  },

  // Charts - Fixed Y-axis positioning
  chartContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  chartTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  chartWrapper: {
    position: "relative",
    paddingLeft: 35,
  },
  chart: {
    backgroundColor: "transparent",
  },
  chartLabels: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    justifyContent: "space-between",
    paddingVertical: 20,
    width: 40,
  },
  chartLabelText: {
    ...typography.overline,
    color: colors.textMuted,
    textAlign: "right",
  },
  chartXLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingHorizontal: 20,
  },
  chartXLabelText: {
    ...typography.overline,
    color: colors.textMuted,
  },

  // Measurement Stats - Better formatting
  measurementStatsContainer: {
    marginBottom: 20,
  },
  measurementStats: {
    flexDirection: "row",
    gap: 8,
  },
  measurementStat: {
    flex: 1,
    backgroundColor: colors.card,
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 70,
    justifyContent: "center",
  },
  measurementStatNumber: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
    textAlign: "center",
  },
  measurementStatLabel: {
    ...typography.labelSmall,
    color: colors.textMuted,
    textAlign: "center",
  },

  // History Section
  historySection: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  historySectionTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  entryHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  entryHintText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
  },

  // Basic Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: colors.background,
  },
  modalTitle: {
    ...typography.titleLarge,
    color: colors.text,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  // Add Measurement Modal
  addMeasurementOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  addMeasurementInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  addMeasurementText: {
    flex: 1,
  },
  addMeasurementName: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 2,
  },
  addMeasurementUnit: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },

  // Goal Modal
  goalModalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 32,
    minWidth: 280,
    borderWidth: 1,
    borderColor: colors.border,
  },
  goalModalTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 20,
  },
  goalInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 24,
  },
  goalInput: {
    flex: 1,
    ...typography.bodyLarge,
    paddingVertical: 12,
    color: colors.text,
  },
  goalUnit: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  goalModalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  goalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  goalSaveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  goalCancelText: {
    ...typography.bodyLarge,
    color: colors.text,
  },
  goalSaveText: {
    ...typography.bodyLarge,
    color: "white",
  },

  // Record Modal - Compact and Professional
  recordModalContent: {
    backgroundColor: colors.card,
    borderRadius: 20,
    width: SCREEN_WIDTH - 40,
    maxHeight: "65%",
    minHeight: 350,
  },
  recordModalContentExpanded: {
    height: "95%",

  },
  recordModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    minHeight: 56,
  },
  recordModalBackButton: {
    padding: 4,
    width: 44,
    alignItems: "flex-start",
  },
  recordModalTitle: {
    ...typography.titleMedium,
    color: colors.text,
    flex: 1,
    textAlign: "center",
    marginHorizontal: 4,
  },
  recordModalDoneButton: {
    padding: 4,
    width: 44,
    alignItems: "flex-end",
  },
  recordModalDoneText: {
    ...typography.labelLarge,
    fontWeight: "600",
    color: colors.primary,
  },
  recordModalBody: {
    flex: 1,
  },
  recordModalBodyContent: {
    flexGrow: 1,
  },

  // Input View - More Compact
  inputView: {
    padding: 20,
    justifyContent: "flex-start",
    gap: 0,
  },
  dateSelectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 16,
    minHeight: 48,
  },
  dateSelectionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dateSelectionLabel: {
    ...typography.bodyMedium,
    color: colors.text,
  },
  dateSelectionRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateSelectionValue: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  valueInputSection: {
    marginBottom: 16,
  },
  valueInputLabel: {
    ...typography.labelMedium,
    color: colors.textMuted,
    marginBottom: 8,
    textAlign: "center",
  },
  valueInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 20,
    minHeight: 60,
    justifyContent: "center",
  },
  valueInput: {
    ...typography.headlineSmall,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    minWidth: 80,
    paddingVertical: 16,
  },
  valueInputUnit: {
    ...typography.titleMedium,
    color: colors.textMuted,
    marginLeft: 8,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 48,
  },
  saveButtonDisabled: {
    backgroundColor: colors.borderStrong,
  },
  saveButtonText: {
    ...typography.labelLarge,
    fontWeight: "600",
    color: "white",
  },
  saveButtonTextDisabled: {
    color: colors.textMuted,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 12,
    gap: 8,
    minHeight: 48,
  },
  deleteButtonText: {
    ...typography.labelLarge,
    fontWeight: "600",
    color: colors.error,
  },

  // Date Picker View - More Compact
  datePickerView: {
    flex: 1,
    padding: 16,
  },
  quickDateRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  quickOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    alignItems: "center",
    minHeight: 40,
  },
  quickOptionSelected: {
    backgroundColor: colors.primary,
  },
  quickOptionText: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  quickOptionTextSelected: {
    color: "white",
    fontWeight: "600",
  },

  // Calendar Section - More Compact
  calendarSection: {
    flex: 1,
    minHeight: 280,
  },
  monthNavigation: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  monthArrow: {
    padding: 8,
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    ...typography.titleMedium,
    color: colors.text,
  },
  calendar: {
    flex: 1,
  },
  weekHeaders: {
    flexDirection: "row",
    marginBottom: 12,
    paddingTop: 4,
  },
  weekHeaderText: {
    flex: 1,
    textAlign: "center",
    ...typography.labelMedium,
    fontWeight: "600",
    color: colors.textMuted,
    paddingVertical: 6,
  },
  calendarDays: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 1,
  },
  dayButton: {
    width: "13.8%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
    minHeight: 36,
    marginBottom: 2,
  },
  dayButtonSelected: {
    backgroundColor: colors.primary,
  },
  dayButtonToday: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayButtonText: {
    ...typography.bodyMedium,
    color: colors.text,
  },
  dayButtonTextInactive: {
    color: colors.textMuted,
  },
  dayButtonTextSelected: {
    color: "white",
    fontWeight: "700",
  },
  dayButtonTextDisabled: {
    color: colors.borderStrong,
  },
  dayButtonTextToday: {
    color: colors.textMuted,
    fontWeight: "600",
  },

  // Progress Data
  recordNewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 8,
  },
  recordNewText: {
    color: "white",
    ...typography.titleMedium,
  },
  noProgressData: {
    alignItems: "center",
    padding: 32,
    backgroundColor: colors.card,
    borderRadius: 12,
  },
  noProgressDataText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 4,
  },
  noProgressDataSubtext: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: "center",
  },
  progressData: {
    gap: 20,
  },
  progressEntry: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
  progressEntryLeft: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressEntryValue: {
    ...typography.titleMedium,
    color: colors.text,
  },
  progressEntryDate: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  progressEntryActions: {
    marginLeft: 12,
    padding: 4,
  },

  // Exercise Detail
  exerciseDetailContainer: {
    gap: 20,
  },
  exerciseStats: {
    flexDirection: "row",
    gap: 12,
  },
  exerciseStat: {
    flex: 1,
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  exerciseStatNumber: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  exerciseStatLabel: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  exerciseChartContainer: {
    backgroundColor: colors.card,
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  exerciseChartTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  exerciseChart: {
    height: 120,
    marginBottom: 16,
  },
  sessionHistory: {
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sessionHistoryTitle: {
    ...typography.titleMedium,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  sessionHistoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    marginBottom: 6,
  },
  sessionHistoryWeight: {
    ...typography.titleMedium,
    color: colors.text,
  },
  sessionHistoryDate: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  exerciseNote: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.info + "20",
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  exerciseNoteText: {
    ...typography.bodyMedium,
    color: colors.info,
    flex: 1,
  },
});
