// src/screens/PlansScreen.js - ENHANCED WITH COORDINATED ANIMATIONS
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
  Platform,
  Animated,
  ScrollView,
  StyleSheet,
  InteractionManager,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import colors from "../theme";
import { typography } from "../theme/typography";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { NotificationService } from "../services/NotificationService";
import ExerciseSelectionModal from "../components/ExerciseSelectionScreen";
import PlanModalNavigator from '../components/SimplePlanModal';
import { TrashService } from "../services/TrashService";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import TemplateBrowser from '../components/TemplateBrowser';
import {
  didPlanScheduleChange,
  recordActivePlanMutation,
  recordPlanSelectionChange,
} from "../utils/ScheduleHistoryService";

const STORAGE_KEY = "@workout_plans";
const CURRENT_PLAN_KEY = "@current_plan_id";
const MIN_LOADING_MS = 400;

// Simple limits
const LIMITS = {
  MAX_PLANS: 20,
  MAX_DAYS_PER_PLAN: 7,
  MAX_EXERCISES_PER_DAY: 15,
  MAX_PLAN_NAME_LENGTH: 50,
  MAX_DAY_NAME_LENGTH: 30,
  MAX_EXERCISE_NAME_LENGTH: 50,
  MIN_INTERVAL_DAYS: 2,
  MAX_INTERVAL_DAYS: 10,
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const workoutColors = [
  "#C62828", "#2E7D32", "#0277BD", "#F57C00",
  "#D84315", "#558B2F", "#0288D1", "#EF6C00",
  "#424242", "#616161", "#1565C0", "#6A1520",
];

// Enhanced Animated Plan Card Component
const AnimatedPlanCard = React.memo(({ 
  plan, 
  index, 
  currentPlanId, 
  onSelect, 
  onEdit, 
  onDelete, 
  onOpenSchedule,
  expandedDays,
  onToggleDayExpansion,
  getScaleAnimation,
  delay = 0
}) => {
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslateY = useRef(new Animated.Value(30)).current;
  const scaleAnimation = getScaleAnimation(plan.id);
  const accentOpacity = useRef(
    new Animated.Value(currentPlanId === plan.id ? 0 : 1)
  ).current;

  useEffect(() => {
    // Staggered entrance animation
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 600,
        delay: delay + index * 80, // Stagger by 80ms per card
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 600,
        delay: delay + index * 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, delay]);
  useEffect(() => {
    Animated.timing(accentOpacity, {
      toValue: currentPlanId === plan.id ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [accentOpacity, currentPlanId, plan.id]);

  // REMOVED: Gradient colors array (athletic design uses solid colors + borders)
  const baseColor = workoutColors[index % workoutColors.length];

  return (
    <Animated.View
      style={[
        {
          opacity: cardOpacity,
          transform: [
            { translateY: cardTranslateY },
            { scale: scaleAnimation }
          ],
        }
      ]}
    >
      <View
        style={[
          styles.planCardWrapper,
          currentPlanId === plan.id && styles.selectedPlanCardWrapper,
        ]}
      >
        <View
          style={[
            styles.planCardInner,
          ]}
        >
          {currentPlanId !== plan.id && (
            <View style={[styles.planAccentBar, { backgroundColor: baseColor }]} />
          )}
          <TouchableOpacity
            onPress={() => onSelect(plan.id)}
            activeOpacity={0.9}
          >
          {/* Header - Athletic solid design with accent border */}
          <View
            style={[
              styles.planCardHeader,
              {
                backgroundColor: colors.card,
              }
            ]}
          >
            <View style={styles.planHeaderContent}>
              <Text style={[styles.planTitle, { color: colors.text }]}>{plan.name}</Text>
              <Text style={[styles.planSubtitle, { color: colors.textSecondary }]}>
                {plan.days?.length || 0} days • {plan.scheduleType || "weekly"} schedule
              </Text>
            </View>
            {currentPlanId === plan.id && (
              <View style={styles.activeIndicator}>
                <Ionicons name="checkmark-circle" size={16} color="white" />
                <Text style={styles.activeIndicatorText}>ACTIVE</Text>
              </View>
            )}
          </View>

          {/* Enhanced Actions */}
          <View style={styles.planActions}>
            <TouchableOpacity
              style={[styles.actionButton, styles.scheduleButton]}
              onPress={() => onOpenSchedule(plan)}
            >
              <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.actionButtonText, styles.scheduleButtonText]}>Schedule</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.editButton]}
              onPress={() => onEdit(plan)}
            >
              <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.actionButtonText, styles.editButtonText]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => onDelete(plan)}
            >
              <Ionicons name="trash-outline" size={18} color={colors.error} />
            </TouchableOpacity>
          </View>

          {/* Enhanced Days Container */}
          <View style={styles.daysContainer}>
            {(plan.days || []).map((day, dayIndex) => {
              const exerciseCount = day.exercises?.length || 0;
              const isRestDay = exerciseCount === 0;
              const dayColor = day.color || workoutColors[dayIndex % workoutColors.length];
              const dayKey = `${plan.id}-${dayIndex}`;
              const isExpanded = expandedDays.has(dayKey);

              return (
                <View key={dayIndex} style={styles.dayItemWrapper}>
                  <TouchableOpacity
                    style={styles.dayItem}
                    onPress={() => onToggleDayExpansion(plan.id, dayIndex)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.dayColorDot,
                        {
                          backgroundColor: isRestDay ? colors.textMuted : dayColor,
                          opacity: isRestDay ? 0.5 : 1,
                        },
                      ]}
                    />
                    <View style={styles.dayInfo}>
                      <Text style={styles.dayName}>{day.dayName}</Text>
                      <Text style={styles.dayExercises}>
                        {isRestDay
                          ? "Rest Day"
                          : `${exerciseCount} exercise${exerciseCount !== 1 ? "s" : ""}`}
                      </Text>
                    </View>

                    {!isRestDay && (
                      <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={16}
                        color="#666"
                        style={styles.expandIcon}
                      />
                    )}
                  </TouchableOpacity>

                  {/* Expandable Exercise List */}
                  {!isRestDay && isExpanded && (
                    <View style={styles.exerciseList}>
                      {day.exercises && day.exercises.length > 0 ? (
                        day.exercises.map((exercise, exerciseIndex) => {
                          const sr =
                            (exercise.sets ? `${exercise.sets}` : "?") +
                            " × " +
                            (exercise.reps ? `${exercise.reps}` : "?");
                          return (
                            <View key={exerciseIndex}>
                              <View style={styles.exerciseRowMinimal}>
                                <View
                                  style={[
                                    styles.bulletDot,
                                    { backgroundColor: dayColor },
                                  ]}
                                />
                                <Text
                                  numberOfLines={1}
                                  style={styles.exerciseNameMinimal}
                                >
                                  {exercise.name?.trim() || "Unnamed exercise"}
                                </Text>
                                {exercise.sets || exercise.reps ? (
                                  <View
                                    style={[
                                      styles.srBadge,
                                      { borderColor: dayColor },
                                    ]}
                                  >
                                    <Text style={styles.srBadgeText}>{sr}</Text>
                                  </View>
                                ) : (
                                  <View style={[styles.srBadgeEmpty]}>
                                    <Text style={styles.srBadgeEmptyText}>
                                      add sets×reps
                                    </Text>
                                  </View>
                                )}
                              </View>

                              {exerciseIndex < (day.exercises?.length ?? 0) - 1 && (
                                <View style={styles.rowHairline} />
                              )}
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.noExercisesText}>No exercises found</Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </TouchableOpacity>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.planAccentBar,
            { backgroundColor: baseColor, opacity: accentOpacity },
          ]}
        />
        </View>
      </View>
    </Animated.View>
  );
});

// Enhanced Empty State Component
const AnimatedEmptyState = React.memo(({ onCreatePlan, onBrowseTemplates }) => {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const containerScale = useRef(new Animated.Value(0.8)).current;
  const iconRotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Coordinated entrance animation
    Animated.sequence([
      Animated.delay(200), // Wait a bit for smooth transition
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
      // Subtle icon animation after main animation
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
      {/* Icon with neutral background */}
      <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
        <View
          style={[styles.emptyStateIcon, { backgroundColor: colors.surfaceElevated }]}
        >
          <Ionicons name="fitness-outline" size={60} color={colors.text} />
        </View>
      </Animated.View>

      {/* Welcome message */}
      <Text style={styles.emptyStateTitle}>
        Welcome to Your Fitness Journey!
      </Text>
      <Text style={styles.emptyStateText}>
        Create your first workout plan to start tracking your progress and reaching your fitness goals.
      </Text>

      {/* Get started button - Neutral with border */}
      <TouchableOpacity
        style={[styles.getStartedButton, {
          backgroundColor: colors.surfaceElevated,
          borderWidth: 2,
          borderColor: colors.border,
        }]}
        onPress={onCreatePlan}
        activeOpacity={0.8}
      >
        <Ionicons name="add-circle" size={24} color={colors.text} />
        <Text style={[styles.getStartedButtonText, { color: colors.text }]}>Create Your First Plan</Text>
      </TouchableOpacity>

      {/* Browse Templates button */}
      <TouchableOpacity
        style={styles.browseTemplatesButton}
        onPress={onBrowseTemplates}
        activeOpacity={0.8}
      >
        <Ionicons name="library-outline" size={20} color={colors.textSecondary} />
        <Text style={styles.browseTemplatesButtonText}>Browse Templates</Text>
      </TouchableOpacity>

      {/* Quick tips */}
      <View style={styles.quickTips}>
        <Text style={styles.tipsTitle}>Quick Start Guide:</Text>
        {[
          "Create a plan with your favorite exercises",
          "Set up a weekly schedule", 
          "Start tracking workouts in the Workout tab",
          "View your progress in the History tab"
        ].map((tip, index) => (
          <View key={index} style={styles.tipItem}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
});

// Add animated toggle switch component
const ToggleSwitch = ({ value, onToggle }) => {
  return (
    <View style={styles.toggleSwitchContainer}>
      <Text
        style={[
          styles.toggleLabel,
          value === "weekly" && styles.activeLabelLeft,
        ]}
      >
        Weekly
      </Text>
      <TouchableOpacity
        style={styles.toggleTrack}
        onPress={() => onToggle(value === "weekly" ? "interval" : "weekly")}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.toggleThumb,
            value === "interval" && styles.toggleThumbActive,
            {
              transform: [{ translateX: value === "weekly" ? 0 : 24 }],
            },
          ]}
        />
      </TouchableOpacity>
      <Text
        style={[
          styles.toggleLabel,
          value === "interval" && styles.activeLabelRight,
        ]}
      >
        Interval
      </Text>
    </View>
  );
};

const getDefaultIntervalDays = (plan) =>
  Math.max(LIMITS.MIN_INTERVAL_DAYS, plan?.days?.length || 0);

const normalizeSchedulePlan = (plan) => {
  if (!plan) {
    return null;
  }

  const intervalDays = plan.intervalDays || getDefaultIntervalDays(plan);

  return {
    ...plan,
    scheduleType: plan.scheduleType || "weekly",
    weeklySchedule: Array.isArray(plan.weeklySchedule)
      ? [...plan.weeklySchedule]
      : Array(7).fill(null),
    intervalDays,
    intervalSchedule: Array.isArray(plan.intervalSchedule)
      ? [...plan.intervalSchedule.slice(0, intervalDays), ...Array(Math.max(0, intervalDays - plan.intervalSchedule.length)).fill(null)]
      : Array(intervalDays).fill(null),
  };
};

export default function PlansScreen() {
  const navigation = useNavigation();
  
  // Core state
  const [plans, setPlans] = useState([]);
  const [currentPlanId, setCurrentPlanId] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  // Modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [scheduleDraft, setScheduleDraft] = useState(null);
  const [selectedWorkoutTypes, setSelectedWorkoutTypes] = useState({});
  const [showInfoInScheduleModal, setShowInfoInScheduleModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [modalInitialScreen, setModalInitialScreen] = useState('CreateEditPlan');
  const [modalInitialParams, setModalInitialParams] = useState({});
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [showTemplateBrowser, setShowTemplateBrowser] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState(null);
  const [showTemplateShortcut, setShowTemplateShortcut] = useState(false);
  
  // UI state
  const [expandedDays, setExpandedDays] = useState(new Set());
  const [scaleAnimations] = useState(() => new Map());
  
  // Enhanced animation refs
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(20)).current;
  const fabOpacity = useRef(new Animated.Value(0)).current;
  const fabScale = useRef(new Animated.Value(0.8)).current;
  const currentSchedulePlan = scheduleDraft || selectedPlan;

  // Coordinated entrance animation
  useEffect(() => {
    if (!isInitialLoad) {
      const sequence = Animated.sequence([
        // Small delay for smooth transition
        Animated.delay(150),
        // Content and FAB together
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
          Animated.timing(fabOpacity, {
            toValue: 1,
            duration: 500,
            delay: 200,
            useNativeDriver: true,
          }),
          Animated.spring(fabScale, {
            toValue: 1,
            delay: 200,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }),
        ]),
      ]);

      sequence.start();
    }
  }, [isInitialLoad]);

  // Function to get or create animation for a plan
  const getScaleAnimation = (planId) => {
    if (!scaleAnimations.has(planId)) {
      scaleAnimations.set(planId, new Animated.Value(1));
    }
    return scaleAnimations.get(planId);
  };

  // Function to toggle day expansion
  const toggleDayExpansion = (planId, dayIndex) => {
    const key = `${planId}-${dayIndex}`;
    setExpandedDays((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const savePlansToStorageWithNotifications = async (plansToSave) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(plansToSave));
      await NotificationService.updateRemindersForPlanChange();
    } catch (err) {
      console.error("Error saving plans or updating notifications:", err);
    }
  };

  const persistPlansAndTrackActiveSchedule = async (previousPlans, nextPlans, mutatedPlanId = null) => {
    await savePlansToStorageWithNotifications(nextPlans);

    if (!mutatedPlanId || currentPlanId !== mutatedPlanId) {
      return;
    }

    const previousPlan = previousPlans.find((plan) => plan.id === mutatedPlanId) || null;
    const nextPlan = nextPlans.find((plan) => plan.id === mutatedPlanId) || null;

    if (previousPlan && nextPlan && didPlanScheduleChange(previousPlan, nextPlan)) {
      await recordActivePlanMutation(previousPlan, nextPlan);
    }
  };

  const showAlert = (title, message) => {
    Alert.alert(title, message, [{ text: "OK", style: "default" }], {
      cancelable: true,
      userInterfaceStyle: "light",
    });
  };

  useFocusEffect(
    useCallback(() => {
      loadPlans();
      loadCurrentPlanId();
    }, [])
  );

  const loadPlans = async () => {
    const start = Date.now();
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedPlans = JSON.parse(stored);
        setPlans(parsedPlans);
        console.log("Loaded plans:", parsedPlans.length);
      } else {
        setPlans([]);
      }
    } catch (err) {
      console.error("Error loading plans:", err);
      setPlans([]);
    } finally {
      const elapsed = Date.now() - start;
      const remain = Math.max(0, MIN_LOADING_MS - elapsed);
      setTimeout(() => setIsInitialLoad(false), remain);
    }
  };

  const loadCurrentPlanId = async () => {
    try {
      const storedId = await AsyncStorage.getItem(CURRENT_PLAN_KEY);
      if (storedId) setCurrentPlanId(storedId);
    } catch (err) {
      // Silently handle error
    }
  };

  // Enhanced plan selection with coordinated animations
  const handleSelectPlan = async (id) => {
    const previousPlanId = currentPlanId;
    const previousPlan = plans.find((plan) => plan.id === previousPlanId) || null;
    const nextPlan = plans.find((plan) => plan.id === id) || null;

    // If clicking the same plan that's already selected, deselect it
    if (currentPlanId === id) {
      setCurrentPlanId(null);

      try {
        await AsyncStorage.removeItem(CURRENT_PLAN_KEY);
        await recordPlanSelectionChange(previousPlan, null);
        console.log("Plan deselected, updating workout reminders...");
        await NotificationService.updateRemindersForPlanChange();
      } catch (err) {
        console.error("Error clearing current plan or updating notifications:", err);
      }

      // Animate out the previously selected plan
      const prevAnimation = getScaleAnimation(id);
      Animated.timing(prevAnimation, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      return;
    }

    // Animate out the previously selected plan
    if (previousPlanId && previousPlanId !== id) {
      const prevAnimation = getScaleAnimation(previousPlanId);
      Animated.timing(prevAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }

    // Update the current plan
    setCurrentPlanId(id);

    try {
      await AsyncStorage.setItem(CURRENT_PLAN_KEY, id);
      await recordPlanSelectionChange(previousPlan, nextPlan);
      console.log("Current plan changed, updating workout reminders...");
      await NotificationService.updateRemindersForPlanChange();
    } catch (err) {
      console.error("Error saving current plan or updating notifications:", err);
    }

    // Animate in the newly selected plan
    const currentAnimation = getScaleAnimation(id);
    Animated.timing(currentAnimation, {
      toValue: 1.025,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleCreatePlan = () => {
    setModalInitialScreen('CreateEditPlan');
    setModalInitialParams({
      isEditing: false,
      planData: null,
      onSave: handleSaveNewPlan,
    });
    setShowPlanModal(true);
  };

  const handleEditPlan = (plan) => {
    setModalInitialScreen('CreateEditPlan');
    setModalInitialParams({
      isEditing: true,
      planData: plan,
      onSave: (updatedPlan) => handleUpdatePlan(plan.id, updatedPlan),
    });
    setShowPlanModal(true);
  };

  const handleDeletePlan = async (planToDelete) => {
    Alert.alert(
      "Delete Plan",
      "Are you sure you want to delete this workout plan? You can restore it from Trash within 30 days.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Move to Trash",
          style: "destructive",
          onPress: async () => {
            // Heavy haptic for destructive action
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            try {
              const success = await TrashService.deletePlan(planToDelete);
              
              if (success) {
                // CRITICAL: Clear current plan FIRST if it's the deleted one
                if (currentPlanId === planToDelete.id) {
                  setCurrentPlanId(null);
                  // Clear from AsyncStorage so other screens pick up the change
                  await AsyncStorage.removeItem(CURRENT_PLAN_KEY);
                  await recordPlanSelectionChange(planToDelete, null);
                  console.log("Deleted plan was selected, clearing current plan and updating reminders...");
                  await NotificationService.updateRemindersForPlanChange();
                }
                
                // Then reload plans from AsyncStorage
                await loadPlans();
                
                showAlert("Plan Deleted", `"${planToDelete.name}" moved to trash. You can restore it from Settings > Trash within 30 days.`);
              } else {
                showAlert("Error", "Failed to delete plan. Please try again.");
              }
            } catch (error) {
              console.error("Error deleting plan:", error);
              showAlert("Error", "An error occurred while deleting the plan.");
            }
          },
        },
      ]
    );
  };

  const handleSaveNewPlan = async (planData) => {
    if (plans.length >= LIMITS.MAX_PLANS) {
      showAlert('Limit Reached', "You've reached the maximum number of workout plans.");
      return;
    }

    const currentDate = new Date().toISOString();
    const newPlan = {
      id: Date.now().toString(),
      ...planData,
      weeklySchedule: Array(7).fill(null),
      intervalSchedule: Array(planData.days.length).fill(null),
      scheduleType: 'weekly',
      intervalDays: Math.max(LIMITS.MIN_INTERVAL_DAYS, planData.days.length),
      startDate: currentDate,
    };

    const updatedPlans = [...plans, newPlan];
    setPlans(updatedPlans);
    await savePlansToStorageWithNotifications(updatedPlans);
    
    // Show success message with next steps for first-time users
    showSuccessWithNextSteps(newPlan.name, newPlan.id, newPlan);
  };

  const showSuccessWithNextSteps = (planName, planId, planData) => {
    Alert.alert(
      "Plan Created!",
      `"${planName}" is ready! Would you like to set up your weekly schedule now? This helps you see your planned workouts in the History tab.`,
      [
        { text: "Later", style: "cancel" },
        {
          text: "Set Schedule",
          onPress: () => {
            handleOpenSchedule(planData);
          }
        }
      ],
      { cancelable: false }
    );
  };

  const handleTemplateSelected = (template) => {
    if (!template || !Array.isArray(template.days)) {
      showAlert("Template Error", "This template is missing workout days.");
      return;
    }
    setPendingTemplate(template);
    setShowTemplateBrowser(false);
  };

  useEffect(() => {
    const importTemplate = async () => {
      if (!pendingTemplate || showTemplateBrowser) return;

      const template = pendingTemplate;
      setPendingTemplate(null);

      if (plans.length >= LIMITS.MAX_PLANS) {
        showAlert('Limit Reached', "You've reached the maximum number of workout plans.");
        return;
      }

      // Convert template days to plan days with colors
      const planDays = template.days.map((day, index) => ({
        dayName: day.dayName || `Day ${index + 1}`,
        color: workoutColors[index % workoutColors.length],
        exercises: (day.exercises || []).map((exercise) => ({
          name: exercise.name,
          sets: exercise.sets,
          reps: exercise.reps,
          notes: exercise.notes || '',
        })),
      }));

      const currentDate = new Date().toISOString();
      const newPlan = {
        id: Date.now().toString(),
        name: template.name,
        days: planDays,
        weeklySchedule: Array(7).fill(null),
        intervalSchedule: Array(planDays.length).fill(null),
        scheduleType: 'weekly',
        intervalDays: Math.max(LIMITS.MIN_INTERVAL_DAYS, planDays.length),
        startDate: currentDate,
      };

      const updatedPlans = [...plans, newPlan];
      setPlans(updatedPlans);
      await savePlansToStorageWithNotifications(updatedPlans);

      InteractionManager.runAfterInteractions(() => {
        setTimeout(() => {
          showSuccessWithNextSteps(newPlan.name, newPlan.id, newPlan);
        }, 600);
      });
    };

    importTemplate();
  }, [pendingTemplate, showTemplateBrowser, plans]);

  const handleUpdatePlan = async (planId, planData) => {
    const previousPlans = plans;
    const updatedPlans = plans.map((p) => {
      if (p.id === planId) {
        return { ...p, ...planData };
      }
      return p;
    });

    setPlans(updatedPlans);
    await persistPlansAndTrackActiveSchedule(previousPlans, updatedPlans, planId);
  };

  // Schedule Management
  const handleOpenSchedule = (plan) => {
    const normalizedPlan = normalizeSchedulePlan(plan);
    setSelectedPlan(normalizedPlan);
    setScheduleDraft(normalizedPlan);
    setSelectedWorkoutTypes({ [plan.id]: null });
    setShowScheduleModal(true);
    setShowInfoInScheduleModal(false);
    setShowDatePicker(false);
  };

  const handleCloseScheduleModal = () => {
    setShowScheduleModal(false);
    setSelectedPlan(null);
    setScheduleDraft(null);
    setSelectedWorkoutTypes({});
    setShowInfoInScheduleModal(false);
    setShowDatePicker(false);
  };

  const handleWorkoutTypeSelect = (planId, dayIndex) => {
    setSelectedWorkoutTypes((prev) => ({
      ...prev,
      [planId]: prev[planId] === dayIndex ? null : dayIndex,
    }));
  };

  const handleScheduleAssignment = (planId, scheduleIndex) => {
    const selectedWorkoutType = selectedWorkoutTypes[planId];

    if (selectedWorkoutType === null || selectedWorkoutType === undefined) {
      return;
    }

    setScheduleDraft((prev) => {
      if (!prev || prev.id !== planId) {
        return prev;
      }

      if ((prev.scheduleType || "weekly") === "weekly") {
        const updatedSchedule = [...(prev.weeklySchedule || Array(7).fill(null))];
        updatedSchedule[scheduleIndex] =
          updatedSchedule[scheduleIndex] === selectedWorkoutType
            ? null
            : selectedWorkoutType;

        return { ...prev, weeklySchedule: updatedSchedule };
      }

      const intervalDays = prev.intervalDays || getDefaultIntervalDays(prev);
      const updatedSchedule = [
        ...(prev.intervalSchedule || Array(intervalDays).fill(null)),
      ];
      updatedSchedule[scheduleIndex] =
        updatedSchedule[scheduleIndex] === selectedWorkoutType
          ? null
          : selectedWorkoutType;

      return { ...prev, intervalSchedule: updatedSchedule };
    });
  };

  const handleScheduleTypeToggle = (planId, newType) => {
    setScheduleDraft((prev) => {
      if (!prev || prev.id !== planId) {
        return prev;
      }

      return {
        ...prev,
        scheduleType: newType,
        intervalDays:
          newType === "interval"
            ? prev.intervalDays || getDefaultIntervalDays(prev)
            : prev.intervalDays,
      };
    });
  };

  const handleIntervalDaysChange = (planId, newDays) => {
    const numDays = Math.max(
      LIMITS.MIN_INTERVAL_DAYS,
      Math.min(LIMITS.MAX_INTERVAL_DAYS, newDays)
    );

    setScheduleDraft((prev) => {
      if (!prev || prev.id !== planId) {
        return prev;
      }

      let newSchedule = [...(prev.intervalSchedule || [])];

      if (newSchedule.length > numDays) {
        newSchedule = newSchedule.slice(0, numDays);
      } else if (newSchedule.length < numDays) {
        newSchedule = [
          ...newSchedule,
          ...Array(numDays - newSchedule.length).fill(null),
        ];
      }

      return {
        ...prev,
        intervalDays: numDays,
        intervalSchedule: newSchedule,
      };
    });
  };

  const handleStartDateChange = (planId, selectedDate) => {
    const startDate = selectedDate.toISOString();

    setScheduleDraft((prev) => {
      if (!prev || prev.id !== planId) {
        return prev;
      }

      return {
        ...prev,
        startDate,
        scheduleOffset: 0,
        appliedScheduleOffset: 0,
        lastScheduleShiftAppliedAt: null,
        scheduleShiftHistory: [],
        originalStartDate: startDate,
      };
    });
  };

  const handleSaveSchedule = async () => {
    if (!scheduleDraft?.id) {
      return;
    }

    const normalizedDraft = normalizeSchedulePlan(scheduleDraft);
    const previousPlans = plans;
    const updatedPlans = plans.map((plan) =>
      plan.id === normalizedDraft.id ? { ...plan, ...normalizedDraft } : plan
    );

    setPlans(updatedPlans);
    setSelectedPlan(normalizedDraft);
    handleCloseScheduleModal();
    await persistPlansAndTrackActiveSchedule(previousPlans, updatedPlans, normalizedDraft.id);
  };

  const formatStartDate = (dateString) => {
    if (!dateString) return "Today";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "Today";
    }
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Normalize dates for comparison
    const normalizeDate = (d) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const normalizedDate = normalizeDate(date);
    const normalizedToday = normalizeDate(today);
    const normalizedTomorrow = normalizeDate(tomorrow);
    const normalizedYesterday = normalizeDate(yesterday);

    if (normalizedDate.getTime() === normalizedToday.getTime()) {
      return "Today";
    } else if (normalizedDate.getTime() === normalizedTomorrow.getTime()) {
      return "Tomorrow";
    } else if (normalizedDate.getTime() === normalizedYesterday.getTime()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year:
          date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
      });
    }
  };

  // Handle navigation parameters
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState()?.routes?.find(route => route.name === 'Plans')?.params;
      
      if (params?.action === 'createPlan') {
        handleCreatePlan();
        navigation.setParams({ action: undefined });
      } else if (params?.action === 'openSchedule' && params?.planId) {
        const plan = plans.find(p => p.id === params.planId);
        if (plan) {
          handleOpenSchedule(plan);
        }
        navigation.setParams({ action: undefined, planId: undefined });
      }
    });

    return unsubscribe;
  }, [navigation, plans]);

  const renderPlanCard = ({ item: plan, index }) => (
    <AnimatedPlanCard
      plan={plan}
      index={index}
      currentPlanId={currentPlanId}
      onSelect={handleSelectPlan}
      onEdit={handleEditPlan}
      onDelete={handleDeletePlan}
      onOpenSchedule={handleOpenSchedule}
      expandedDays={expandedDays}
      onToggleDayExpansion={toggleDayExpansion}
      getScaleAnimation={getScaleAnimation}
      delay={isInitialLoad ? 0 : 300} // Delay for staggered animation
    />
  );

  // Don't render anything during initial load to prevent flash
  if (isInitialLoad) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      {plans.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyStateScroll}
          showsVerticalScrollIndicator={false}
        >
          <AnimatedEmptyState
            onCreatePlan={handleCreatePlan}
            onBrowseTemplates={() => setShowTemplateBrowser(true)}
          />
        </ScrollView>
      ) : (
        <Animated.View 
          style={[
            styles.plansListContainer,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            }
          ]}
        >
          <FlatList
            data={plans}
            renderItem={renderPlanCard}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.plansList}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews
            initialNumToRender={3}
            windowSize={5}
          />
        </Animated.View>
      )}

      {/* Enhanced Create Plan Button */}
      <Animated.View
        style={[
          styles.fabContainer,
          {
            opacity: fabOpacity,
            transform: [{ scale: fabScale }],
          }
        ]}
      >
        {/* Browse Templates Button */}
        {plans.length > 0 && (
          <View style={styles.secondaryFabGroup}>
            <TouchableOpacity
              style={styles.templatesToggle}
              onPress={() => setShowTemplateShortcut((prev) => !prev)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={showTemplateShortcut ? "close" : "ellipsis-horizontal"}
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
            {showTemplateShortcut && (
              <TouchableOpacity
                style={styles.secondaryFab}
                onPress={() => {
                  setShowTemplateBrowser(true);
                  setShowTemplateShortcut(false);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.secondaryFabContent}>
                  <Ionicons name="library-outline" size={20} color={colors.textSecondary} />
                  <Text style={styles.secondaryFabText}>Templates</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Create Plan FAB */}
        <TouchableOpacity
          style={[
            styles.fab,
            plans.length >= LIMITS.MAX_PLANS && styles.disabledFab,
          ]}
          onPress={handleCreatePlan}
          disabled={plans.length >= LIMITS.MAX_PLANS}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.fabGradient,
              {
                backgroundColor: plans.length >= LIMITS.MAX_PLANS
                  ? colors.textMuted
                  : colors.primary
              }
            ]}
          >
            <Ionicons name="add" size={28} color="white" />
          </View>
        </TouchableOpacity>
      </Animated.View>

      <PlanModalNavigator
        visible={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        initialScreen={modalInitialScreen}
        initialParams={modalInitialParams}
      />

      {/* Schedule Modal */}
      <Modal
        visible={showScheduleModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleCloseScheduleModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderLeft}>
              <Ionicons
                name={currentSchedulePlan?.scheduleType === "interval" ? "refresh" : "calendar"}
                size={24}
                color={colors.textSecondary}
              />
              <Text style={styles.modalTitle}>Schedule Builder</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleCloseScheduleModal}
            >
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
          </View>

          {currentSchedulePlan && (
            <View style={styles.modalContentNew}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scheduleScrollContent}
              >
              <View style={styles.scheduleIntroCard}>
                <View style={styles.scheduleIntroText}>
                  <Text style={styles.schedulePlanName}>{currentSchedulePlan.name}</Text>
                  <Text style={styles.schedulePlanMeta}>
                    {currentSchedulePlan.scheduleType === "interval"
                      ? "Pick the cycle length, choose when day 1 starts, then assign workouts."
                      : "Pick a workout, then tap the weekday slots where it should happen."}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.infoButtonNew}
                  onPress={() => setShowInfoInScheduleModal(true)}
                  activeOpacity={0.6}
                >
                  <Ionicons
                    name="help-circle-outline"
                    size={22}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.scheduleCard}>
                <View style={styles.scheduleCardHeader}>
                  <Text style={styles.scheduleCardTitle}>Schedule Type</Text>
                  <Text style={styles.scheduleCardHint}>
                    Weekly stays tied to weekdays. Interval repeats by cycle day.
                  </Text>
                </View>
              <View style={styles.toggleSection}>
                <ToggleSwitch
                  value={currentSchedulePlan.scheduleType || "weekly"}
                  onToggle={(newType) =>
                    handleScheduleTypeToggle(currentSchedulePlan.id, newType)
                  }
                />
              </View>
              </View>

              {/* Interval Controls - Simplified */}
              {currentSchedulePlan.scheduleType === "interval" && (
                <View style={styles.intervalSection}>
                  <View style={styles.scheduleCard}>
                    <View style={styles.scheduleCardHeader}>
                      <Text style={styles.scheduleCardTitle}>Cycle Length</Text>
                      <Text style={styles.scheduleCardHint}>
                        Choose how many days make up one full interval cycle.
                      </Text>
                    </View>
                    <View style={styles.cycleControls}>
                      <TouchableOpacity
                        style={[
                          styles.cycleButton,
                          (currentSchedulePlan.intervalDays ||
                            getDefaultIntervalDays(currentSchedulePlan)) <=
                            LIMITS.MIN_INTERVAL_DAYS && styles.cycleButtonDisabled,
                        ]}
                        onPress={() =>
                          handleIntervalDaysChange(
                            currentSchedulePlan.id,
                            (currentSchedulePlan.intervalDays ||
                              getDefaultIntervalDays(currentSchedulePlan)) - 1
                          )
                        }
                        disabled={
                          (currentSchedulePlan.intervalDays ||
                            getDefaultIntervalDays(currentSchedulePlan)) <=
                            LIMITS.MIN_INTERVAL_DAYS
                        }
                        activeOpacity={0.7}
                      >
                        <Ionicons name="remove" size={24} color={colors.text} />
                      </TouchableOpacity>

                      <View style={styles.cycleDaysDisplay}>
                        <Text style={styles.cycleDaysNumber}>
                          {currentSchedulePlan.intervalDays ||
                            getDefaultIntervalDays(currentSchedulePlan)}
                        </Text>
                        <Text style={styles.cycleDaysLabel}>day cycle</Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.cycleButton,
                          (currentSchedulePlan.intervalDays ||
                            getDefaultIntervalDays(currentSchedulePlan)) >=
                            LIMITS.MAX_INTERVAL_DAYS && styles.cycleButtonDisabled,
                        ]}
                        onPress={() =>
                          handleIntervalDaysChange(
                            currentSchedulePlan.id,
                            (currentSchedulePlan.intervalDays ||
                              getDefaultIntervalDays(currentSchedulePlan)) + 1
                          )
                        }
                        disabled={
                          (currentSchedulePlan.intervalDays ||
                            getDefaultIntervalDays(currentSchedulePlan)) >=
                            LIMITS.MAX_INTERVAL_DAYS
                        }
                        activeOpacity={0.7}
                      >
                        <Ionicons name="add" size={24} color={colors.text} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.scheduleCard}>
                    <View style={styles.scheduleCardHeader}>
                      <Text style={styles.scheduleCardTitle}>Cycle Start</Text>
                      <Text style={styles.scheduleCardHint}>
                        Day 1 of the interval begins on this date.
                      </Text>
                    </View>
                    <View style={styles.quickStartPills}>
                      {[
                        { label: "Today", offset: 0, icon: "today-outline" },
                        { label: "Tomorrow", offset: 1, icon: "arrow-forward" },
                        { label: "Next Monday", offset: null, icon: "calendar-outline" },
                      ].map((option, index) => {
                        let targetDate;
                        if (option.offset !== null) {
                          targetDate = new Date();
                          targetDate.setDate(targetDate.getDate() + option.offset);
                        } else {
                          targetDate = new Date();
                          const daysUntilMonday = (8 - targetDate.getDay()) % 7 || 7;
                          targetDate.setDate(targetDate.getDate() + daysUntilMonday);
                        }

                        const isSelected =
                          currentSchedulePlan.startDate &&
                          new Date(currentSchedulePlan.startDate).toDateString() ===
                          targetDate.toDateString();

                        return (
                          <TouchableOpacity
                            key={index}
                            style={[
                              styles.quickPill,
                              isSelected && styles.quickPillSelected,
                            ]}
                            onPress={() =>
                              handleStartDateChange(currentSchedulePlan.id, targetDate)
                            }
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name={option.icon}
                              size={18}
                              color={isSelected ? "white" : colors.textMuted}
                            />
                            <Text
                              style={[
                                styles.quickPillText,
                                isSelected && styles.quickPillTextSelected,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Custom Date Button */}
                    <TouchableOpacity
                      style={styles.customDateButton}
                      onPress={() => setShowDatePicker(true)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
                      <Text style={styles.customDateText}>
                        {formatStartDate(currentSchedulePlan.startDate)}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Date Picker Modals */}
                  {Platform.OS === "ios" && showDatePicker && (
                    <Modal
                      visible={showDatePicker}
                      transparent={true}
                      animationType="fade"
                      onRequestClose={() => setShowDatePicker(false)}
                    >
                      <View style={styles.datePickerOverlay}>
                        <View style={styles.datePickerContainer}>
                          <View style={styles.datePickerHeader}>
                            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                              <Text style={styles.datePickerCancel}>Cancel</Text>
                            </TouchableOpacity>
                            <Text style={styles.datePickerTitle}>Select Start Date</Text>
                            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                              <Text style={styles.datePickerDone}>Done</Text>
                            </TouchableOpacity>
                          </View>
                          <View style={styles.datePickerWrapper}>
                            <DateTimePicker
                              value={
                                currentSchedulePlan.startDate
                                  ? new Date(currentSchedulePlan.startDate)
                                  : new Date()
                              }
                              mode="date"
                              display="spinner"
                              onChange={(event, date) => {
                                if (date) {
                                  handleStartDateChange(currentSchedulePlan.id, date);
                                }
                              }}
                              minimumDate={new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)}
                              maximumDate={new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)}
                              textColor={colors.text}
                              style={styles.datePickerStyle}
                            />
                          </View>
                        </View>
                      </View>
                    </Modal>
                  )}

                  {Platform.OS === "android" && showDatePicker && (
                    <DateTimePicker
                      value={
                        currentSchedulePlan.startDate
                          ? new Date(currentSchedulePlan.startDate)
                          : new Date()
                      }
                      mode="date"
                      display="default"
                      onChange={(event, date) => {
                        setShowDatePicker(false);
                        if (date && event.type === "set") {
                          handleStartDateChange(currentSchedulePlan.id, date);
                        }
                      }}
                      minimumDate={new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)}
                      maximumDate={new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)}
                    />
                  )}
                </View>
              )}

              <View style={styles.scheduleCard}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepNumber}>1</Text>
                  </View>
                  <View>
                    <Text style={styles.stepTitle}>Pick a workout</Text>
                    <Text style={styles.stepHint}>
                      Select one workout, then tap any slot below to assign it.
                    </Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.workoutChips}
                  removeClippedSubviews={true}
                  decelerationRate="fast"
                >
                  {currentSchedulePlan.days.map((day, index) => {
                    const isSelected =
                      selectedWorkoutTypes[currentSchedulePlan.id] === index;
                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.workoutChip,
                          isSelected && styles.workoutChipSelected,
                        ]}
                        onPress={() =>
                          handleWorkoutTypeSelect(currentSchedulePlan.id, index)
                        }
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.workoutChipDot,
                            { backgroundColor: day.color },
                          ]}
                        />
                        <View style={styles.workoutChipInfo}>
                          <Text
                            style={[
                              styles.workoutChipName,
                              isSelected && styles.workoutChipNameSelected,
                            ]}
                          >
                            {day.dayName}
                          </Text>
                          <Text
                            style={[
                              styles.workoutChipCount,
                              isSelected && styles.workoutChipCountSelected,
                            ]}
                          >
                            {day.exercises?.length || 0} exercises
                          </Text>
                        </View>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={20} color="white" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.scheduleCard}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepNumber}>2</Text>
                  </View>
                  <View>
                    <Text style={styles.stepTitle}>
                      {currentSchedulePlan.scheduleType === "interval"
                        ? "Assign cycle days"
                        : "Assign weekdays"}
                    </Text>
                    <Text style={styles.stepHint}>
                      Tap again with the same workout selected to clear a slot.
                    </Text>
                  </View>
                </View>

                <View style={styles.assignmentLegend}>
                  <Ionicons
                    name="radio-button-on"
                    size={14}
                    color={colors.textMuted}
                  />
                  <Text style={styles.assignmentLegendText}>
                    Matching assignments are outlined while a workout is selected.
                  </Text>
                </View>

                {currentSchedulePlan.scheduleType === "weekly" ? (
                  <View style={styles.daysGrid}>
                    {DAY_LABELS.map((dayLabel, weekDayIndex) => {
                      const weeklySchedule =
                        currentSchedulePlan.weeklySchedule || Array(7).fill(null);
                      const assignedWorkout = weeklySchedule[weekDayIndex];
                      const backgroundColor =
                        assignedWorkout !== null && currentSchedulePlan.days[assignedWorkout]
                          ? currentSchedulePlan.days[assignedWorkout].color
                          : colors.surface;

                      const selectedWorkoutType =
                        selectedWorkoutTypes[currentSchedulePlan.id];
                      const isCurrentSelection =
                        selectedWorkoutType !== null &&
                        selectedWorkoutType !== undefined &&
                        assignedWorkout === selectedWorkoutType;

                      return (
                        <TouchableOpacity
                          key={weekDayIndex}
                          style={styles.assignmentCard}
                          onPress={() =>
                            handleScheduleAssignment(currentSchedulePlan.id, weekDayIndex)
                          }
                          activeOpacity={0.7}
                        >
                          <View
                            style={[
                              styles.dayCircleLarge,
                              { backgroundColor },
                              assignedWorkout === null && styles.dayCircleEmpty,
                              isCurrentSelection && styles.dayCircleHighlight,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayCircleText,
                                assignedWorkout !== null && styles.dayCircleTextActive,
                              ]}
                            >
                              {DAYS[weekDayIndex]}
                            </Text>
                          </View>
                          <Text style={styles.assignmentMetaLabel}>{dayLabel}</Text>
                          <Text style={styles.dayLabel} numberOfLines={2}>
                            {assignedWorkout !== null
                              ? currentSchedulePlan.days[assignedWorkout]?.dayName
                              : "Unassigned"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.daysGrid}>
                    {Array(
                      currentSchedulePlan.intervalDays ||
                        getDefaultIntervalDays(currentSchedulePlan)
                    )
                      .fill(null)
                      .map((_, dayIndex) => {
                        const intervalSchedule =
                          currentSchedulePlan.intervalSchedule ||
                          Array(
                            currentSchedulePlan.intervalDays ||
                              getDefaultIntervalDays(currentSchedulePlan)
                          ).fill(null);
                        const assignedWorkout = intervalSchedule[dayIndex];
                        const backgroundColor =
                          assignedWorkout !== null && currentSchedulePlan.days[assignedWorkout]
                            ? currentSchedulePlan.days[assignedWorkout].color
                            : colors.surface;

                        const selectedWorkoutType =
                          selectedWorkoutTypes[currentSchedulePlan.id];
                        const isCurrentSelection =
                          selectedWorkoutType !== null &&
                          selectedWorkoutType !== undefined &&
                          assignedWorkout === selectedWorkoutType;

                        return (
                          <TouchableOpacity
                            key={dayIndex}
                            style={styles.assignmentCard}
                            onPress={() =>
                              handleScheduleAssignment(currentSchedulePlan.id, dayIndex)
                            }
                            activeOpacity={0.7}
                          >
                            <View
                              style={[
                                styles.dayCircleLarge,
                                { backgroundColor },
                                assignedWorkout === null && styles.dayCircleEmpty,
                                isCurrentSelection && styles.dayCircleHighlight,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.dayCircleText,
                                  assignedWorkout !== null && styles.dayCircleTextActive,
                                ]}
                              >
                                {dayIndex + 1}
                              </Text>
                            </View>
                            <Text style={styles.assignmentMetaLabel}>
                              {`Day ${dayIndex + 1}`}
                            </Text>
                            <Text style={styles.dayLabel} numberOfLines={2}>
                              {assignedWorkout !== null
                                ? currentSchedulePlan.days[assignedWorkout]?.dayName
                                : "Unassigned"}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                )}
              </View>

              </ScrollView>

              <View style={styles.scheduleFooter}>
                <TouchableOpacity
                  style={styles.scheduleFooterSecondary}
                  onPress={handleCloseScheduleModal}
                  activeOpacity={0.7}
                >
                  <Text style={styles.scheduleFooterSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.scheduleFooterPrimary}
                  onPress={handleSaveSchedule}
                  activeOpacity={0.8}
                >
                  <Text style={styles.scheduleFooterPrimaryText}>Save Schedule</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Info Modal */}
          <Modal
            visible={showInfoInScheduleModal}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={() => setShowInfoInScheduleModal(false)}
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Schedule Types</Text>
                <TouchableOpacity onPress={() => setShowInfoInScheduleModal(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                <View style={styles.infoSection}>
                  <View style={styles.infoSectionHeader}>
                    <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                    <Text style={styles.infoSectionTitle}>Weekly Schedule</Text>
                  </View>
                  <Text style={styles.infoSectionText}>
                    Assign workouts to specific days of the week (Monday, Tuesday, etc.).
                    Perfect for traditional weekly routines.
                  </Text>
                  <Text style={styles.infoExample}>
                    Example: Chest on Monday, Back on Wednesday, Legs on Friday
                  </Text>
                </View>

                <View style={styles.infoSection}>
                  <View style={styles.infoSectionHeader}>
                    <Ionicons name="refresh-outline" size={20} color={colors.textSecondary} />
                    <Text style={styles.infoSectionTitle}>Interval Schedule</Text>
                  </View>
                  <Text style={styles.infoSectionText}>
                    Create a repeating cycle that doesn't depend on specific weekdays.
                    Great for flexible schedules.
                  </Text>
                  <Text style={styles.infoExample}>
                    Example: 3-day cycle → Push, Pull, Legs, then repeat
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => setShowInfoInScheduleModal(false)}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.textSecondary} />
                  <Text style={styles.backButtonText}>Back to Schedule</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </Modal>
        </View>
      </Modal>

      {/* Template Browser */}
      {showTemplateBrowser && (
        <TemplateBrowser
          visible={showTemplateBrowser}
          onClose={() => setShowTemplateBrowser(false)}
          onSelectTemplate={handleTemplateSelected}
        />
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  // Base layout
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Enhanced Plans List Container
  plansListContainer: {
    flex: 1,
  },
  plansList: {
    padding: 20,
    paddingBottom: 100,
  },

  // Enhanced Empty State
  emptyStateScroll: {
    flexGrow: 1,
    paddingVertical: 24,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyStateIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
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
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  getStartedButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 28,
    gap: 10,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 32,
  },
  getStartedButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 28,
    gap: 10,
  },
  getStartedButtonText: {
    ...typography.titleMedium,
    color: "white",
  },
  browseTemplatesButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
    gap: 8,
    marginBottom: 32,
  },
  browseTemplatesButtonText: {
    ...typography.titleMedium,
    color: colors.primary,
    fontWeight: "600",
  },
  quickTips: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'stretch',
    marginHorizontal: 20,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  tipsTitle: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  tipText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    flex: 1,
  },

  // Enhanced Plan Cards
  planCardWrapper: {
    backgroundColor: "transparent",
    borderRadius: 22,
    padding: 0,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 25,
    elevation: 15,
  },
  selectedPlanCardWrapper: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 22,
    shadowColor: colors.primary,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 12,
  },
  planCardInner: {
    backgroundColor: colors.card,
    borderRadius: 22,
    overflow: "hidden",
  },
  planAccentBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 22,
    borderBottomLeftRadius: 22,
    zIndex: 2,
  },

  // Enhanced Plan Card Headers
  planCardHeader: {
    padding: 20,
    paddingBottom: 16,
  },
  planHeaderContent: {
    flex: 1,
  },
  planTitle: {
    ...typography.titleLarge,
    fontWeight: "700",
    color: "white",
    marginBottom: 4,
  },
  planSubtitle: {
    ...typography.bodyMedium,
    color: "rgba(255,255,255,0.9)",
  },
  activeIndicator: {
    position: "absolute",
    top: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  activeIndicatorText: {
    ...typography.labelSmall,
    color: "white",
    fontWeight: "800",
    letterSpacing: 0.8,
  },

  // Enhanced Plan Actions
  planActions: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scheduleButton: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  editButton: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  deleteButton: {
    flex: 0.3,
    borderWidth: 1,
    borderColor: colors.error + "40",
    backgroundColor: colors.error + "10",
  },
  actionButtonText: {
    ...typography.labelMedium,
    color: colors.primary,
  },
  scheduleButtonText: {
    color: colors.textSecondary,
  },
  editButtonText: {
    color: colors.textSecondary,
  },

  // Enhanced Days Container
  daysContainer: {
    gap: 8,
    paddingBottom: 12,
  },
  dayItemWrapper: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    marginBottom: 2,
    marginHorizontal: 12,
  },
  dayItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    marginHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  dayColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dayInfo: {
    flex: 1,
  },
  dayName: {
    ...typography.titleSmall,
    color: colors.text,
  },
  dayExercises: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  expandIcon: {
    marginLeft: "auto",
  },

  // Enhanced Exercise Lists
  exerciseList: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  exerciseRowMinimal: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
    opacity: 0.9,
  },
  exerciseNameMinimal: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  srBadge: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "center",
  },
  srBadgeText: {
    ...typography.labelMedium,
    color: colors.text,
    opacity: 0.85,
  },
  srBadgeEmpty: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  srBadgeEmptyText: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  noExercisesText: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: 8,
  },
  rowHairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider + "60",
    marginLeft: 20,
    marginVertical: 2,
  },

  // Enhanced FAB
  fabContainer: {
    position: "absolute",
    right: 20,
    bottom: Platform.OS === "ios" ? 104 : 92,
    alignItems: "flex-end",
    gap: 12,
  },
  secondaryFabGroup: {
    alignItems: "flex-end",
    gap: 8,
  },
  templatesToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  secondaryFab: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  secondaryFabContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  secondaryFabText: {
    ...typography.labelLarge,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  fab: {
    borderRadius: 28,
    width: 56,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
  },
  disabledFab: {
    opacity: 0.6,
  },

  // Enhanced Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  modalTitle: {
    ...typography.titleLarge,
    color: colors.text,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },

  // Schedule Modal Styles
  scheduleInstructions: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    backgroundColor: colors.primary + "20",
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  scheduleTypeSection: {
    marginBottom: 24,
  },
  scheduleHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  scheduleHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoButton: {
    padding: 4,
  },
  sectionLabel: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 8,
  },

  // Toggle Switch Styles
  toggleSwitchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleLabel: {
    ...typography.titleSmall,
    color: colors.textMuted,
    minWidth: 35,
    textAlign: "center",
  },
  activeLabelLeft: {
    color: colors.primary,
    fontWeight: "600",
  },
  activeLabelRight: {
    color: colors.primary,
    fontWeight: "600",
  },
  toggleTrack: {
    width: 48,
    height: 26,
    backgroundColor: colors.border,
    borderRadius: 13,
    padding: 2,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 22,
    height: 22,
    backgroundColor: colors.text,
    borderRadius: 11,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
    position: "absolute",
    left: 2,
  },
  toggleThumbActive: {
    backgroundColor: colors.primary,
  },

  // Interval Controls
  intervalControlsContainer: {
    alignItems: "center",
    marginTop: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  intervalControlRow: {
    marginBottom: 16,
    alignItems: "center",
  },
  intervalControlsLabel: {
    ...typography.bodyMedium,
    color: colors.text,
    marginBottom: 12,
  },
  intervalControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  intervalButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    minWidth: 36,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabledIntervalButton: {
    opacity: 0.5,
    backgroundColor: colors.background,
  },
  intervalDisplay: {
    ...typography.titleMedium,
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.card,
  },

  // Date Picker Controls
  startDateButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    minWidth: 160,
    justifyContent: "space-between",
  },
  startDateText: {
    ...typography.bodyMedium,
    color: colors.text,
    flex: 1,
    textAlign: "center",
  },
  quickStartDates: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
    justifyContent: "center",
  },
  quickStartButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedQuickStartButton: {
    backgroundColor: colors.primary + "20",
    borderColor: colors.primary,
  },
  quickStartButtonText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
  },
  selectedQuickStartButtonText: {
    color: colors.primary,
    fontWeight: "600",
  },

  // Date Picker Modal (iOS)
  datePickerOverlay: {
    flex: 1,
    backgroundColor: colors.modalOverlay,
    justifyContent: "flex-end",
  },
  datePickerContainer: {
    backgroundColor: colors.modalBackground,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 20,
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  datePickerTitle: {
    ...typography.titleMedium,
    color: colors.text,
  },
  datePickerCancel: {
    ...typography.titleMedium,
    color: colors.textMuted,
  },
  datePickerDone: {
    ...typography.titleMedium,
    color: colors.primary,
  },
  datePickerWrapper: {
    paddingVertical: 8,
  },
  datePickerStyle: {
    width: "100%",
  },

  // Schedule Display
  scheduleDisplaySection: {
    marginBottom: 24,
  },
  weeklyDayCirclesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "nowrap",
    paddingHorizontal: 16,
  },
  dayCirclesContainer: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    marginHorizontal: 16,
  },
  dayCircleWrapper: {
    marginHorizontal: 2,
  },
  scheduleCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  emptyScheduleCircle: {
    backgroundColor: colors.card,
  },
  scheduleDayText: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  scheduleDayTextActive: {
    color: colors.text,
  },
  highlightedDay: {
    transform: [{ scale: 1.1 }],
  },
  currentSelectionCircle: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    shadowOpacity: 0,
    elevation: 0,
  },

  // Workout Types Section
  workoutTypesSection: {
    marginBottom: 24,
  },
  workoutTypeOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  selectedWorkoutType: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primary + "20",
  },
  workoutTypeInfo: {
    flex: 1,
  },
  workoutTypeName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  workoutTypeExercises: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    marginTop: 2,
  },

  // Info Modal Styles
  infoSection: {
    marginBottom: 24,
  },
  infoSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  infoSectionTitle: {
    ...typography.titleMedium,
    color: colors.text,
  },
  infoSectionText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  infoExample: {
    ...typography.bodySmall,
    color: colors.primary,
    fontStyle: "italic",
    backgroundColor: colors.primary + "20",
    padding: 8,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 20,
    gap: 8,
  },
  backButtonText: {
    ...typography.titleMedium,
    color: colors.primary,
  },

  // NEW REDESIGNED STYLES
  modalHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  closeButton: {
    padding: 4,
  },
  modalContentNew: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  scheduleScrollContent: {
    paddingBottom: 8,
  },
  scheduleIntroCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  scheduleIntroText: {
    flex: 1,
    paddingRight: 12,
  },
  schedulePlanName: {
    ...typography.titleMedium,
    color: colors.text,
    marginBottom: 6,
  },
  schedulePlanMeta: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  scheduleCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  scheduleCardHeader: {
    marginBottom: 14,
  },
  scheduleCardTitle: {
    ...typography.titleSmall,
    color: colors.text,
    marginBottom: 4,
  },
  scheduleCardHint: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  toggleSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  infoButtonNew: {
    padding: 4,
  },

  // Interval Section Styles
  intervalSection: {
    gap: 16,
    marginBottom: 24,
  },
  cycleControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cycleButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cycleButtonDisabled: {
    opacity: 0.3,
  },
  cycleDaysDisplay: {
    alignItems: "center",
    minWidth: 80,
  },
  cycleDaysNumber: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.primary,
    lineHeight: 32,
  },
  cycleDaysLabel: {
    ...typography.titleSmall,
    color: colors.textMuted,
    marginTop: 4,
  },

  // Start Date Section
  startDateSection: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startDateLabel: {
    ...typography.titleSmall,
    color: colors.textSecondary,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  quickStartPills: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  quickPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
    borderWidth: 2,
    borderColor: colors.border,
  },
  quickPillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  quickPillText: {
    ...typography.labelMedium,
    color: colors.textSecondary,
  },
  quickPillTextSelected: {
    color: "white",
  },
  customDateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  customDateText: {
    ...typography.bodyMedium,
    color: colors.text,
  },

  // Step Section Styles
  stepSection: {
    marginBottom: 24,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  stepHint: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: 2,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: "white",
  },
  stepTitle: {
    ...typography.titleSmall,
    color: colors.text,
  },

  // Workout Chips (Horizontal Scroll)
  workoutChips: {
    paddingRight: 20,
    gap: 12,
  },
  workoutChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 10,
    borderWidth: 2,
    borderColor: colors.border,
    minWidth: 140,
  },
  workoutChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  workoutChipDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  workoutChipInfo: {
    flex: 1,
  },
  workoutChipName: {
    ...typography.titleSmall,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 2,
  },
  workoutChipNameSelected: {
    color: "white",
  },
  workoutChipCount: {
    ...typography.labelMedium,
    color: colors.textMuted,
  },
  workoutChipCountSelected: {
    color: "rgba(255,255,255,0.8)",
  },

  // Days Grid (Bigger Circles)
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "flex-start",
    paddingVertical: 8,
  },
  dayCircleContainer: {
    alignItems: "center",
    width: 58,
  },
  dayCircleLarge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: 4,
  },
  dayCircleEmpty: {
    backgroundColor: colors.surface,
    borderStyle: "dashed",
  },
  dayCircleHighlight: {
    borderColor: colors.primary,
    borderWidth: 3,
  },
  dayCircleText: {
    ...typography.labelMedium,
    fontWeight: "700",
    color: colors.textMuted,
  },
  dayCircleTextActive: {
    color: "white",
  },
  dayLabel: {
    ...typography.overline,
    color: colors.textSecondary,
    textAlign: "center",
    width: 78,
    minHeight: 32,
  },
  assignmentLegend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  assignmentLegendText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    flex: 1,
  },
  assignmentCard: {
    alignItems: "center",
    width: 78,
  },
  assignmentMetaLabel: {
    ...typography.labelSmall,
    color: colors.textMuted,
    marginTop: 2,
  },
  scheduleFooter: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  scheduleFooterPrimary: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  scheduleFooterPrimaryText: {
    ...typography.titleSmall,
    color: "white",
  },
  scheduleFooterSecondary: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  scheduleFooterSecondaryText: {
    ...typography.titleSmall,
    color: colors.text,
  },
});
