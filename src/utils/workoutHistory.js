// src/utils/workoutHistory.js
// Helpers to index workout history for fast per-exercise lookups.

import { compareSets, getBestSet } from "./progression.js";

export const buildExerciseHistoryIndex = (history, options = {}) => {
  const {
    excludeHistoryId = null,
    currentWeightUnit = "lbs",
    convertWeight = (value) => value,
  } = options;

  const index = new Map();

  (history || []).forEach((workout) => {
    if (excludeHistoryId && workout.id === excludeHistoryId) {
      return;
    }

    (workout.exercises || []).forEach((exercise) => {
      if (!exercise?.name) return;
      const bestSet = getBestSet(exercise.sets);
      if (!bestSet || !bestSet.weight || !bestSet.reps) return;

      let weight = parseFloat(bestSet.weight);
      const reps = parseInt(bestSet.reps, 10);
      if (Number.isNaN(weight) || Number.isNaN(reps)) return;

      const storedUnit = bestSet.weightUnit || workout.weightUnit || "lbs";
      if (storedUnit !== currentWeightUnit) {
        weight = parseFloat(convertWeight(weight.toString(), storedUnit, currentWeightUnit));
      }

      const entry = {
        weight: weight.toString(),
        reps: reps.toString(),
        date: workout.date,
      };

      const key = exercise.name.toLowerCase();
      if (!index.has(key)) {
        index.set(key, new Map());
      }

      const perDate = index.get(key);
      const existing = perDate.get(workout.date);
      if (!existing || compareSets(entry, existing) < 0) {
        perDate.set(workout.date, entry);
      }
    });
  });

  return index;
};

export const getExerciseHistoryFromIndex = (index, exerciseName, limit = 4) => {
  if (!index || !exerciseName) return [];
  const perDate = index.get(exerciseName.toLowerCase());
  if (!perDate) return [];

  return Array.from(perDate.values())
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);
};
