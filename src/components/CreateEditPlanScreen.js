// src/components/CreateEditPlanScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import colors from '../theme';

const LIMITS = {
  MAX_DAYS_PER_PLAN: 7,
  MAX_EXERCISES_PER_DAY: 15,
  MAX_PLAN_NAME_LENGTH: 50,
  MAX_DAY_NAME_LENGTH: 30,
  MAX_EXERCISE_NAME_LENGTH: 50,
};

const workoutColors = [
  "#e6194B", "#3cb44b", "#ffe119", "#4363d8", "#f58231",
  "#911eb4", "#42d4f4", "#f032e6", "#bfef45", "#fabed4",
  "#469990", "#dcbeff", "#9A6324", "#800000", "#aaffc3",
  "#808000", "#ffd8b1", "#000075", "#a9a9a9",
];

const CreateEditPlanScreen = ({ navigation, route }) => {
  const { 
    onClose, 
    planData, 
    isEditing = false,
    onSave,
  } = route?.params || {};

  const [planName, setPlanName] = useState('');
  const [days, setDays] = useState([]);
  const [collapsedDays, setCollapsedDays] = useState(new Set());

  useEffect(() => {
    if (planData) {
      setPlanName(planData.name);
      const planDays = (planData.days || []).map((d, index) => ({
        dayName: d.dayName || `Day ${index + 1}`,
        exercises: (d.exercises || []).map((ex) =>
          typeof ex === 'string' ? { name: ex, sets: '', reps: '' } : ex
        ),
        restDay: !d.exercises || d.exercises.length === 0,
        color: d.color || workoutColors[index % workoutColors.length],
      }));
      setDays(planDays);
      setCollapsedDays(new Set(planDays.map((_, index) => index)));
    }
  }, [planData]);

  const showAlert = (title, message) => {
    Alert.alert(title, message, [{ text: "OK", style: "default" }], {
      cancelable: true,
      userInterfaceStyle: "light",
    });
  };

  const getNextAvailableColor = (existingDays) => {
    const usedColors = existingDays.map((day) => day.color).filter(Boolean);
    for (let color of workoutColors) {
      if (!usedColors.includes(color)) {
        return color;
      }
    }
    return workoutColors[0];
  };

  const handleAddDay = () => {
    if (days.length >= LIMITS.MAX_DAYS_PER_PLAN) {
      showAlert("Limit Reached", "You've reached the maximum number of days for this plan.");
      return;
    }

    const nextColor = getNextAvailableColor(days);
    const newDayIndex = days.length;
    setDays([
      ...days,
      {
        dayName: `Day ${days.length + 1}`,
        exercises: [],
        restDay: false,
        color: nextColor,
      },
    ]);
    setCollapsedDays((prev) => new Set([...prev, newDayIndex]));
  };

  const handleRemoveDay = (index) => {
    const updated = [...days];
    updated.splice(index, 1);
    setDays(updated);
  };

  const handleDayNameChange = (text, index) => {
    if (text.length > LIMITS.MAX_DAY_NAME_LENGTH) return;
    const updated = [...days];
    updated[index].dayName = text;
    setDays(updated);
  };

  const handleToggleRestDay = (index, isRestDay) => {
    const updated = [...days];
    updated[index].restDay = isRestDay;
    if (isRestDay) {
      updated[index].exercises = [];
      updated[index].dayName = "Rest Day";
    }
    setDays(updated);
  };

  const handleAddExercise = (dayIndex) => {
    const currentExercises = days[dayIndex].exercises.length;
    if (currentExercises >= LIMITS.MAX_EXERCISES_PER_DAY) {
      showAlert("Limit Reached", "You've reached the maximum number of exercises for this day.");
      return;
    }

    // Instead of adding empty exercise, immediately open exercise selection
    navigation.navigate('ExerciseSelection', {
      currentExerciseName: '',
      onSelectExercise: (exerciseName) => {
        const updated = [...days];
        updated[dayIndex].exercises.push({ 
          name: exerciseName, 
          sets: "3", // Smart default
          reps: "10" // Smart default
        });
        setDays(updated);
        navigation.goBack();
      },
    });
  };

  const handleExerciseChange = (value, dayIndex, exIndex, field) => {
    if (field === "name" && value.length > LIMITS.MAX_EXERCISE_NAME_LENGTH) return;
    const updated = [...days];
    updated[dayIndex].exercises[exIndex][field] = value;
    setDays(updated);
  };

  const handleRemoveExercise = (dayIndex, exIndex) => {
    const updated = [...days];
    updated[dayIndex].exercises.splice(exIndex, 1);
    setDays(updated);
  };

  const handleOpenExerciseSelection = (dayIndex, exerciseIndex) => {
    navigation.navigate('ExerciseSelection', {
      currentExerciseName: days[dayIndex]?.exercises[exerciseIndex]?.name || '',
      onSelectExercise: (exerciseName) => {
        handleExerciseChange(exerciseName, dayIndex, exerciseIndex, 'name');
        navigation.goBack();
      },
    });
  };

  const toggleDayCollapse = (dayIndex) => {
    setCollapsedDays((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(dayIndex)) {
        newSet.delete(dayIndex);
      } else {
        newSet.add(dayIndex);
      }
      return newSet;
    });
  };

  const handleSavePlan = async () => {
    if (!planName.trim()) {
      showAlert("Invalid Input", "Plan name can't be empty.");
      return;
    }

    if (planName.trim().length > LIMITS.MAX_PLAN_NAME_LENGTH) {
      showAlert("Invalid Input", "Plan name is too long.");
      return;
    }

    if (days.length === 0) {
      showAlert("Invalid Input", "Please add at least one day to your plan.");
      return;
    }

    const nonRestDaysWithoutExercises = days.filter(
      (d) => !d.restDay && d.exercises.length === 0
    );
    if (nonRestDaysWithoutExercises.length > 0) {
      showAlert(
        "Invalid Input",
        "All workout days must have at least one exercise, or be marked as rest days."
      );
      return;
    }

    const formattedPlan = {
      name: planName.trim(),
      days: days.map((d, index) => ({
        dayName: d.restDay ? "Rest Day" : d.dayName.trim(),
        exercises: d.restDay ? [] : d.exercises.filter((e) => e.name.trim() !== ""),
        color: d.color || workoutColors[index % workoutColors.length],
      })),
    };

    await onSave(formattedPlan);
    onClose();
  };

  const handleRepsChange = (text, dayIndex, exerciseIndex) => {
    const cleanedText = text.replace(/[^0-9\-\s]/g, "");
    handleExerciseChange(cleanedText, dayIndex, exerciseIndex, "reps");
  };

  const handleSetsChange = (text, dayIndex, exerciseIndex) => {
    const cleanedText = text.replace(/[^0-9\-\s]/g, "");
    handleExerciseChange(cleanedText, dayIndex, exerciseIndex, "sets");
  };

  const moveDayUp = (dayIndex) => {
    if (dayIndex === 0) return;
    const newDays = [...days];
    [newDays[dayIndex - 1], newDays[dayIndex]] = [
      newDays[dayIndex],
      newDays[dayIndex - 1],
    ];
    setDays(newDays);
  };

  const moveDayDown = (dayIndex) => {
    if (dayIndex === days.length - 1) return;
    const newDays = [...days];
    [newDays[dayIndex], newDays[dayIndex + 1]] = [
      newDays[dayIndex + 1],
      newDays[dayIndex],
    ];
    setDays(newDays);
  };

  const moveExerciseUp = (dayIndex, exerciseIndex) => {
    if (exerciseIndex === 0) return;
    const newDays = [...days];
    const exercises = [...newDays[dayIndex].exercises];
    [exercises[exerciseIndex - 1], exercises[exerciseIndex]] = [
      exercises[exerciseIndex],
      exercises[exerciseIndex - 1],
    ];
    newDays[dayIndex] = { ...newDays[dayIndex], exercises };
    setDays(newDays);
  };

  const moveExerciseDown = (dayIndex, exerciseIndex) => {
    const exercises = days[dayIndex].exercises;
    if (exerciseIndex === exercises.length - 1) return;
    const newDays = [...days];
    const newExercises = [...exercises];
    [newExercises[exerciseIndex], newExercises[exerciseIndex + 1]] = [
      newExercises[exerciseIndex + 1],
      newExercises[exerciseIndex],
    ];
    newDays[dayIndex] = { ...newDays[dayIndex], exercises: newExercises };
    setDays(newDays);
  };

  const renderDayEditor = ({ item: day, index }) => {
    const isCollapsed = collapsedDays.has(index);

    return (
      <View style={styles.dayEditorCard}>
        <View style={styles.dayEditorHeader}>
          <View style={styles.dayMoveButtons}>
            <TouchableOpacity
              style={[
                styles.moveButton,
                index === 0 && styles.disabledMoveButton,
              ]}
              onPress={() => moveDayUp(index)}
              disabled={index === 0}
            >
              <Ionicons
                name="chevron-up"
                size={20}
                color={index === 0 ? colors.textMuted : colors.primary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.moveButton,
                index === days.length - 1 && styles.disabledMoveButton,
              ]}
              onPress={() => moveDayDown(index)}
              disabled={index === days.length - 1}
            >
              <Ionicons
                name="chevron-down"
                size={20}
                color={index === days.length - 1 ? colors.textMuted : colors.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={[styles.dayColorDot, { backgroundColor: day.color }]} />

          <TouchableOpacity
            style={styles.dayHeaderInfo}
            onPress={() => toggleDayCollapse(index)}
            activeOpacity={0.7}
          >
            <Text style={styles.dayHeaderName}>
              {day.restDay ? "Rest Day" : day.dayName}
            </Text>
            <Text style={styles.dayHeaderDetails}>
              {day.restDay
                ? "No exercises"
                : `${day.exercises.length} exercise${
                    day.exercises.length !== 1 ? "s" : ""
                  }`}
            </Text>
          </TouchableOpacity>

          <View style={styles.dayHeaderActions}>
            <TouchableOpacity
              style={styles.expandCollapseButton}
              onPress={() => toggleDayCollapse(index)}
            >
              <Ionicons
                name={isCollapsed ? "add-circle" : "remove-circle"}
                size={24}
                color={isCollapsed ? "#4CAF50" : colors.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.removeDayButton}
              onPress={() => handleRemoveDay(index)}
            >
              <Ionicons name="close" size={20} color="#ff4444" />
            </TouchableOpacity>
          </View>
        </View>

        {!isCollapsed && (
          <View style={styles.dayEditorContent}>
            <View style={styles.dayNameSection}>
              <Text style={styles.dayFieldLabel}>Day Name</Text>
              <TextInput
                style={[
                  styles.dayNameInput,
                  day.restDay && styles.disabledInput,
                ]}
                placeholder="e.g., Push Day, Leg Day"
                value={day.restDay ? "Rest Day" : day.dayName}
                onChangeText={(text) => handleDayNameChange(text, index)}
                editable={!day.restDay}
                maxLength={LIMITS.MAX_DAY_NAME_LENGTH}
              />
            </View>

            <View style={styles.restDaySection}>
              <Text style={styles.dayFieldLabel}>Day Type</Text>
              <View style={styles.restDayToggle}>
                <TouchableOpacity
                  onPress={() => handleToggleRestDay(index, false)}
                  style={[
                    styles.toggleButton,
                    !day.restDay && styles.activeToggleButton,
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleButtonText,
                      !day.restDay && styles.activeToggleButtonText,
                    ]}
                  >
                    Workout Day
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleToggleRestDay(index, true)}
                  style={[
                    styles.toggleButton,
                    day.restDay && styles.activeToggleButton,
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleButtonText,
                      day.restDay && styles.activeToggleButtonText,
                    ]}
                  >
                    Rest Day
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {!day.restDay && (
              <View style={styles.exercisesSection}>
                <View style={styles.exercisesHeader}>
                  <Text style={styles.dayFieldLabel}>Exercises</Text>
                  <TouchableOpacity
                    style={[
                      styles.addExerciseButton,
                      day.exercises.length >= LIMITS.MAX_EXERCISES_PER_DAY &&
                        styles.disabledButton,
                    ]}
                    onPress={() => handleAddExercise(index)}
                    disabled={day.exercises.length >= LIMITS.MAX_EXERCISES_PER_DAY}
                  >
                    <Ionicons name="add" size={16} color="white" />
                    <Text style={styles.addExerciseText}>Add Exercise</Text>
                  </TouchableOpacity>
                </View>

                {day.exercises.length === 0 ? (
                  <View style={styles.noExercisesState}>
                    <Text style={styles.noExercisesText}>
                      No exercises added yet
                    </Text>
                  </View>
                ) : (
                  <View style={styles.exercisesList}>
                    {day.exercises.map((exercise, exIndex) => (
                      <View key={exIndex} style={styles.exerciseRow}>
                        <View style={styles.exerciseRowContent}>
                          {/* Exercise Header with drag handle and remove button */}
                          <View style={styles.exerciseRowHeader}>
                            <View style={styles.exerciseReorderHandle}>
                              <TouchableOpacity
                                onPress={() => moveExerciseUp(index, exIndex)}
                                disabled={exIndex === 0}
                                style={{ opacity: exIndex === 0 ? 0.3 : 1 }}
                              >
                                <Ionicons
                                  name="chevron-up"
                                  size={14}
                                  color={colors.textMuted}
                                />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => moveExerciseDown(index, exIndex)}
                                disabled={exIndex === day.exercises.length - 1}
                                style={{ opacity: exIndex === day.exercises.length - 1 ? 0.3 : 1 }}
                              >
                                <Ionicons
                                  name="chevron-down"
                                  size={14}
                                  color={colors.textMuted}
                                />
                              </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                              style={styles.removeExerciseButton}
                              onPress={() => handleRemoveExercise(index, exIndex)}
                            >
                              <Ionicons name="close" size={20} color="#ff4444" />
                            </TouchableOpacity>
                          </View>

                          <View style={styles.exerciseMainContent}>
                            {/* IMPROVED: Exercise Selection Cell */}
                            <TouchableOpacity
                              style={[
                                styles.exerciseSelector,
                                !exercise.name && styles.exerciseSelectorEmpty
                              ]}
                              onPress={() => handleOpenExerciseSelection(index, exIndex)}
                              activeOpacity={0.7}
                            >
                              <View style={styles.exerciseSelectorContent}>
                                <View style={styles.exerciseSelectorIcon}>
                                  <Ionicons 
                                    name="barbell-outline" 
                                    size={16} 
                                    color={exercise.name ? colors.primary : colors.textMuted} 
                                  />
                                </View>
                                <View style={styles.exerciseSelectorText}>
                                  <Text style={styles.exerciseSelectorLabel}>Exercise</Text>
                                  <Text style={[
                                    styles.exerciseSelectorValue,
                                    !exercise.name && styles.exerciseSelectorPlaceholder
                                  ]}>
                                    {exercise.name || "Select exercise…"}
                                  </Text>
                                  {exercise.name && (
                                    <Text style={styles.exerciseMuscleHint}>Tap to change</Text>
                                  )}
                                </View>
                                <Ionicons 
                                  name="chevron-forward" 
                                  size={18} 
                                  color={colors.primary}
                                />
                              </View>
                            </TouchableOpacity>

                            {/* Sets and Reps Inputs */}
                            <View style={styles.exerciseInputsRow}>
                              <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Sets</Text>
                                <TextInput
                                  style={styles.exerciseInput}
                                  placeholder="3"
                                  placeholderTextColor={colors.textMuted}
                                  value={exercise.sets}
                                  onChangeText={(text) =>
                                    handleSetsChange(text, index, exIndex)
                                  }
                                  keyboardType="numbers-and-punctuation"
                                  maxLength={7}
                                  autoCorrect={false}
                                  autoCapitalize="none"
                                />
                              </View>

                              <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Reps</Text>
                                <TextInput
                                  style={styles.exerciseInput}
                                  placeholder="10"
                                  placeholderTextColor={colors.textMuted}
                                  value={exercise.reps}
                                  onChangeText={(text) =>
                                    handleRepsChange(text, index, exIndex)
                                  }
                                  keyboardType="numbers-and-punctuation"
                                  maxLength={7}
                                  autoCorrect={false}
                                  autoCapitalize="none"
                                />
                              </View>
                            </View>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {isEditing ? 'Edit Plan' : 'Create New Plan'}
        </Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        style={styles.content}
        enableOnAndroid={true}
        extraScrollHeight={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.planNameSection}>
          <Text style={styles.sectionLabel}>Plan Name</Text>
          <TextInput
            style={styles.planNameInput}
            placeholder="e.g., Push Pull Legs, Upper Lower"
            value={planName}
            onChangeText={setPlanName}
            maxLength={LIMITS.MAX_PLAN_NAME_LENGTH}
          />
        </View>

        <View style={styles.daysSection}>
          <View style={styles.daysSectionHeader}>
            <Text style={styles.sectionLabel}>Workout Days</Text>
            <TouchableOpacity
              style={[
                styles.addDayButton,
                days.length >= LIMITS.MAX_DAYS_PER_PLAN && styles.disabledButton,
              ]}
              onPress={handleAddDay}
              disabled={days.length >= LIMITS.MAX_DAYS_PER_PLAN}
            >
              <Ionicons name="add" size={16} color="white" />
              <Text style={styles.addDayText}>Add Day</Text>
            </TouchableOpacity>
          </View>

          {days.length === 0 ? (
            <View style={styles.noDaysState}>
              <Text style={styles.noDaysText}>No workout days added yet</Text>
              <Text style={styles.noDaysSubtext}>Start by adding your first day</Text>
            </View>
          ) : (
            <FlatList
              data={days}
              renderItem={renderDayEditor}
              keyExtractor={(item, index) => index.toString()}
              scrollEnabled={false}
            />
          )}
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSavePlan}>
          <Text style={styles.saveButtonText}>
            {isEditing ? 'Update Plan' : 'Create Plan'}
          </Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  planNameSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  planNameInput: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.inputText,
    minHeight: 48,
  },
  daysSection: {
    marginBottom: 24,
  },
  daysSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addDayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated, // Neutral gray instead of overwhelming red
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border, // Subtle border for definition
  },
  addDayText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: colors.border,
  },
  noDaysState: {
    backgroundColor: colors.surface,
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  noDaysText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  noDaysSubtext: {
    fontSize: 14,
    color: colors.textMuted,
  },
  dayEditorCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayEditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
    marginBottom: 8,
  },
  dayHeaderInfo: {
    flex: 1,
  },
  dayHeaderName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  dayHeaderDetails: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  dayHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandCollapseButton: {
    padding: 4,
  },
  dayEditorContent: {
    padding: 8,
  },
  dayColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dayMoveButtons: {
    flexDirection: 'column',
    gap: 2,
  },
  moveButton: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 1,
  },
  disabledMoveButton: {
    backgroundColor: colors.background,
    shadowOpacity: 0,
    elevation: 0,
    opacity: 0.3,
  },
  removeDayButton: {
    padding: 4,
  },
  dayNameSection: {
    marginBottom: 16,
  },
  dayFieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  dayNameInput: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: colors.inputText,
    height: 44,
  },
  disabledInput: {
    backgroundColor: colors.border,
    color: colors.textMuted,
  },
  restDaySection: {
    marginBottom: 16,
  },
  restDayToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  activeToggleButton: {
    backgroundColor: colors.surfaceElevated, // Neutral instead of red
    borderWidth: 2,
    borderColor: colors.border, // Subtle border to show active state
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  activeToggleButtonText: {
    color: colors.text,
  },
  exercisesSection: {
    marginTop: 0,
  },
  exercisesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 16,
  },
  addExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  addExerciseText: {
    color: colors.text,
    fontWeight: '500',
    fontSize: 12,
  },
  noExercisesState: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  noExercisesText: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 8,
  },
  exercisesList: {
    gap: 12,
  },
  exerciseRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  exerciseRowContent: {
    padding: 12,
    gap: 12,
  },
  exerciseRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  exerciseReorderHandle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: colors.background + '80',
  },
  exerciseMainContent: {
    gap: 12,
  },
  
  // NEW: Improved Exercise Selector Styles
  exerciseSelector: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary + '40',
    borderRadius: 10,
    overflow: 'hidden',
  },
  exerciseSelectorEmpty: {
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  exerciseSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  exerciseSelectorIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseSelectorText: {
    flex: 1,
  },
  exerciseSelectorLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  exerciseSelectorValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 18,
  },
  exerciseSelectorPlaceholder: {
    color: colors.textMuted,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  exerciseMuscleHint: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
  },

  exerciseInputsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  exerciseInput: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    textAlign: 'center',
    color: colors.inputText,
    fontWeight: '500',
    minHeight: 44,
  },
  removeExerciseButton: {
    padding: 4,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  saveButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
export default CreateEditPlanScreen;