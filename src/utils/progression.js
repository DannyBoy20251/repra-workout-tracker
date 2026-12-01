// src/utils/progression.js
// Progressive overload utilities for workout tracking

/**
 * Lexicographic comparison for sets: weight first, then reps, then volume
 * Returns negative if a > b, positive if b > a, 0 if equal
 */
export const compareSets = (a, b) => {
  const weightA = parseFloat(a.weight) || 0;
  const weightB = parseFloat(b.weight) || 0;
  const repsA = parseInt(a.reps) || 0;
  const repsB = parseInt(b.reps) || 0;

  // Weight is king
  if (weightA !== weightB) return weightB - weightA;
  
  // Then reps
  if (repsA !== repsB) return repsB - repsA;
  
  // Then volume as tiebreaker
  const volumeA = weightA * repsA;
  const volumeB = weightB * repsB;
  return volumeB - volumeA;
};

/**
 * Get the best set from an array of sets
 */
export const getBestSet = (sets) => {
  const validSets = sets
    .map(set => ({
      weight: parseFloat(set.weight) || 0,
      reps: parseInt(set.reps) || 0,
      original: set
    }))
    .filter(set => set.weight > 0 && set.reps > 0);

  if (validSets.length === 0) return null;

  return validSets.sort(compareSets)[0].original;
};
