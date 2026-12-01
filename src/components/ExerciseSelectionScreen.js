// src/components/ExerciseSelectionScreen.js
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  StyleSheet,
  Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme';
import { 
  MUSCLE_GROUPS, 
  searchExercises, 
  getMuscleGroups 
} from '../data/exerciseDatabase';

const CUSTOM_GROUP = 'Custom';
const CUSTOM_EXERCISES_KEY = '@custom_exercises';
const WORKOUT_PLANS_KEY = '@workout_plans';
const WORKOUT_HISTORY_KEY = '@workout_history';

const ExerciseSelectionScreen = ({ navigation, route }) => {
  const { currentExerciseName = '', onSelectExercise, hideBackButton = false, customExercises: initialCustomExercises = [] } = route?.params || {};
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState(null);
  const [customExercises, setCustomExercises] = useState(() => (
    Array.isArray(initialCustomExercises) ? initialCustomExercises : []
  ));
  const [editingCustomName, setEditingCustomName] = useState(null);
  const [editingCustomValue, setEditingCustomValue] = useState('');

  const normalize = (value = '') =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const isBuiltInExercise = (exerciseName) => {
    const normalized = normalize(exerciseName);
    if (!normalized) return false;
    return searchExercises(exerciseName).some(
      (exercise) => normalize(exercise.name) === normalized
    );
  };

  useEffect(() => {
    let isMounted = true;

    const loadCustomExercises = async () => {
      try {
        const stored = await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY);
        const fromStorage = stored ? JSON.parse(stored) : [];
        const customSet = new Set(
          Array.isArray(fromStorage) ? fromStorage.map((name) => name.trim()) : []
        );

        const storedPlans = await AsyncStorage.getItem(WORKOUT_PLANS_KEY);
        if (storedPlans) {
          const plans = JSON.parse(storedPlans);
          if (Array.isArray(plans)) {
            plans.forEach((plan) => {
              (plan?.days || []).forEach((day) => {
                (day?.exercises || []).forEach((exercise) => {
                  const name = typeof exercise === 'string' ? exercise : exercise?.name;
                  if (name && !isBuiltInExercise(name)) {
                    customSet.add(name.trim());
                  }
                });
              });
            });
          }
        }

        const storedHistory = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
        if (storedHistory) {
          const history = JSON.parse(storedHistory);
          if (Array.isArray(history)) {
            history.forEach((workout) => {
              (workout?.exercises || []).forEach((exercise) => {
                const name = exercise?.name;
                if (name && !isBuiltInExercise(name)) {
                  customSet.add(name.trim());
                }
              });
            });
          }
        }

        const merged = Array.from(customSet).filter(Boolean);
        if (isMounted) {
          setCustomExercises(merged);
        }

        await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(merged));
      } catch (error) {
        console.warn('Failed to load custom exercises:', error);
      }
    };

    loadCustomExercises();

    return () => {
      isMounted = false;
    };
  }, []);

  const persistCustomExercise = async (exerciseName) => {
    const trimmed = exerciseName.trim();
    if (!trimmed) return;
    if (isBuiltInExercise(trimmed)) return;

    const normalizedName = normalize(trimmed);
    const alreadySaved = customExercises.some(
      (name) => normalize(name) === normalizedName
    );

    if (alreadySaved) return;

    const updated = [...customExercises, trimmed];
    setCustomExercises(updated);

    try {
      await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.warn('Failed to save custom exercises:', error);
    }
  };

  const updateCustomExerciseName = async (currentName, nextName) => {
    const trimmedNext = nextName.trim();
    if (!trimmedNext) return;
    if (isBuiltInExercise(trimmedNext)) return;

    const normalizedCurrent = normalize(currentName);
    const normalizedNext = normalize(trimmedNext);

    if (normalizedCurrent === normalizedNext) {
      setEditingCustomName(null);
      setEditingCustomValue('');
      return;
    }

    const alreadyExists = customExercises.some(
      (name) => normalize(name) === normalizedNext
    );
    if (alreadyExists) return;

    const updated = customExercises.map((name) =>
      normalize(name) === normalizedCurrent ? trimmedNext : name
    );
    setCustomExercises(updated);

    try {
      await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.warn('Failed to update custom exercises:', error);
    }

    setEditingCustomName(null);
    setEditingCustomValue('');
  };

  // Get filtered exercises based on search and muscle group
  const filteredExercises = useMemo(() => {
    const isCustomSelected = selectedMuscleGroup === CUSTOM_GROUP;
    const builtInExercises = isCustomSelected
      ? []
      : searchExercises(searchQuery, selectedMuscleGroup);

    const normalizedQuery = normalize(searchQuery);
    const customMatches = customExercises.filter((name) => {
      if (!normalizedQuery) return true;
      return normalize(name).includes(normalizedQuery);
    });

    if (isCustomSelected) {
      return customMatches.map((name, index) => ({
        id: `custom_${normalize(name)}_${index}`,
        name,
        muscleGroup: CUSTOM_GROUP,
        equipment: [],
        isCustom: true,
      }));
    }

    if (!selectedMuscleGroup) {
      const customItems = customMatches.map((name, index) => ({
        id: `custom_${normalize(name)}_${index}`,
        name,
        muscleGroup: CUSTOM_GROUP,
        equipment: [],
        isCustom: true,
      }));
      return [...customItems, ...builtInExercises];
    }

    return builtInExercises;
  }, [searchQuery, selectedMuscleGroup, customExercises]);

  const handleSelectExercise = (exercise) => {
    if (exercise?.name && exercise.muscleGroup === CUSTOM_GROUP) {
      persistCustomExercise(exercise.name);
    }
    onSelectExercise(exercise.name);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedMuscleGroup(null);
  };

  const handleAddCustomExercise = () => {
    if (searchQuery.trim()) {
      const trimmed = searchQuery.trim();
      persistCustomExercise(trimmed);
      onSelectExercise(trimmed);
    }
  };

  const renderMuscleGroupTab = (muscleGroup) => {
    const isSelected = selectedMuscleGroup === muscleGroup;
    return (
      <TouchableOpacity
        key={muscleGroup}
        style={[
          styles.muscleGroupTab,
          isSelected && styles.selectedMuscleGroupTab
        ]}
        onPress={() => setSelectedMuscleGroup(isSelected ? null : muscleGroup)}
      >
        <Text style={[
          styles.muscleGroupTabText,
          isSelected && styles.selectedMuscleGroupTabText
        ]}>
          {muscleGroup}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderExercise = ({ item }) => {
    const isCurrentExercise = item.name === currentExerciseName;
    const isEditing = item.isCustom && editingCustomName === item.name;

    return (
      <TouchableOpacity
        style={[
          styles.exerciseItem,
          isCurrentExercise && styles.currentExerciseItem
        ]}
        onPress={() => !isEditing && handleSelectExercise(item)}
        activeOpacity={0.7}
      >
        <View style={styles.exerciseInfo}>
          {isEditing ? (
            <TextInput
              style={styles.customExerciseNameInput}
              value={editingCustomValue}
              onChangeText={setEditingCustomValue}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => updateCustomExerciseName(item.name, editingCustomValue)}
            />
          ) : (
            <Text style={[
              styles.exerciseName,
              isCurrentExercise && styles.currentExerciseName
            ]}>
              {item.name}
            </Text>
          )}
          <View style={styles.exerciseMetadata}>
            <Text style={styles.muscleGroupBadge}>
              {item.muscleGroup}
            </Text>
            {item.equipment && item.equipment.length > 0 && (
              <Text style={styles.equipmentText}>
                {item.equipment.join(', ')}
              </Text>
            )}
          </View>

        </View>
        {item.isCustom ? (
          <TouchableOpacity
            style={styles.customEditButton}
            onPress={() => {
              if (isEditing) {
                updateCustomExerciseName(item.name, editingCustomValue);
              } else {
                setEditingCustomName(item.name);
                setEditingCustomValue(item.name);
              }
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isEditing ? 'checkmark' : 'pencil'}
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ) : (
          isCurrentExercise && (
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={colors.textSecondary}
            />
          )
        )}
      </TouchableOpacity>
    );
  };

  const muscleGroups = useMemo(
    () => [CUSTOM_GROUP, ...getMuscleGroups()],
    []
  );

  const showCustomExerciseOption = searchQuery.trim() && 
    !filteredExercises.some(ex => normalize(ex.name) === normalize(searchQuery)) &&
    !customExercises.some(name => normalize(name) === normalize(searchQuery));

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {!hideBackButton && (
  <TouchableOpacity 
    onPress={() => {
      try {
        navigation.goBack();
      } catch (error) {
        console.log('Navigation error:', error);
        // Fallback - call the onSelectExercise with null to signal close
        if (route?.params?.onSelectExercise) {
          route.params.onSelectExercise(null);
        }
      }
    }} 
    style={styles.backButton}
  >
    <Ionicons name="arrow-back" size={24} color={colors.text} />
  </TouchableOpacity>
)}
        {hideBackButton && <View style={styles.placeholder} />}
        <Text style={styles.title}>Select Exercise</Text>
        {hideBackButton && (
          <TouchableOpacity 
            onPress={() => onSelectExercise && onSelectExercise(null)} // Signal close
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        )}
        {!hideBackButton && <View style={styles.placeholder} />}
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons 
            name="search" 
            size={20} 
            color={colors.textMuted} 
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery ? (
            <TouchableOpacity 
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchButton}
            >
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Custom Exercise Option */}
      {showCustomExerciseOption && (
        <View style={styles.customExerciseContainerInline}>
          <TouchableOpacity 
            style={styles.customExerciseButtonInline}
            onPress={handleAddCustomExercise}
          >
            <Ionicons name="add-circle-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.customExerciseTextInline}>
              Add "{searchQuery}" as custom exercise
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Muscle Group Tabs */}
      <View style={styles.muscleGroupContainer}>
        <FlatList
          data={muscleGroups}
          renderItem={({ item }) => renderMuscleGroupTab(item)}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.muscleGroupTabs}
        />
      </View>

      {/* Results Summary */}
      <View style={styles.resultsSummary}>
        <Text style={styles.resultsText}>
          {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          {selectedMuscleGroup && ` in ${selectedMuscleGroup}`}
          {searchQuery && ` matching "${searchQuery}"`}
        </Text>
      </View>

      {/* Exercise List */}
      <FlatList
        data={filteredExercises}
        renderItem={renderExercise}
        keyExtractor={(item) => item.id}
        style={styles.exerciseList}
        contentContainerStyle={styles.exerciseListContent}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => Keyboard.dismiss()}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons 
              name="fitness-outline" 
              size={48} 
              color={colors.textMuted} 
            />
            <Text style={styles.emptyStateText}>
              No exercises found
            </Text>
            {searchQuery && (
              <Text style={styles.emptyStateSubtext}>
                Try adjusting your search or filters
              </Text>
            )}
          </View>
        }
      />

      
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  
  // Header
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
  placeholder: {
    width: 32, // Same width as back button for centering
  },

  // Search
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.inputText,
    paddingVertical: 12,
  },
  clearSearchButton: {
    padding: 4,
  },

  // Muscle Group Tabs
  muscleGroupContainer: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  muscleGroupTabs: {
    gap: 8,
  },
  muscleGroupTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedMuscleGroupTab: {
    backgroundColor: colors.surfaceElevated, // Neutral instead of red
    borderColor: colors.borderStrong, // Visible border for selected state
    borderWidth: 2, // Slightly thicker to show selection
  },
  muscleGroupTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  selectedMuscleGroupTabText: {
    color: colors.text,
  },
  clearFiltersContainer: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    alignItems: 'center',
  },
  clearFiltersButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.primary + '20',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  clearFiltersText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },

  // Results
  resultsSummary: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  resultsText: {
    fontSize: 14,
    color: colors.textMuted,
    fontStyle: 'italic',
  },

  // Exercise List
  exerciseList: {
    flex: 1,
  },
  exerciseListContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currentExerciseItem: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  customExerciseNameInput: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary + '55',
    backgroundColor: 'transparent',
  },
  currentExerciseName: {
    color: colors.primary,
  },
  exerciseMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  muscleGroupBadge: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.primary,
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  equipmentText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  customEditButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary + '14',
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
  },

  // Custom Exercise
  customExerciseContainerInline: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  customExerciseButtonInline: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '10',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary + '30',
    gap: 8,
  },
  customExerciseTextInline: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    flex: 1,
  },
  customExerciseContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  customExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '10',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary + '30',
    gap: 8,
  },
  customExerciseText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
    flex: 1,
  },

});

export default ExerciseSelectionScreen;
