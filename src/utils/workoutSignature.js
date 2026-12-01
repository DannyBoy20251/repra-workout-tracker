// src/utils/workoutSignature.js
// Lightweight signature for workout identity changes.

export const buildWorkoutSignature = (exercises = []) =>
  exercises.map((exercise) => exercise?.name || "").join("|");
