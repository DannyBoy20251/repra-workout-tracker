import assert from 'node:assert/strict';
import { buildExerciseHistoryIndex, getExerciseHistoryFromIndex } from '../src/utils/workoutHistory.js';

const history = [
  {
    id: '1',
    date: '2025-01-01',
    weightUnit: 'lbs',
    exercises: [
      { name: 'Bench', sets: [{ weight: '100', reps: '5', weightUnit: 'lbs' }] },
      { name: 'Squat', sets: [{ weight: '150', reps: '3', weightUnit: 'lbs' }] },
    ],
  },
  {
    id: '2',
    date: '2025-01-02',
    weightUnit: 'lbs',
    exercises: [
      { name: 'Bench', sets: [{ weight: '105', reps: '5', weightUnit: 'lbs' }] },
    ],
  },
];

{
  const index = buildExerciseHistoryIndex(history, {
    currentWeightUnit: 'lbs',
    convertWeight: (value) => value,
  });
  const bench = getExerciseHistoryFromIndex(index, 'Bench');
  assert.equal(bench.length, 2);
  assert.equal(bench[0].date, '2025-01-02');
}

{
  const index = buildExerciseHistoryIndex(history, {
    excludeHistoryId: '2',
    currentWeightUnit: 'lbs',
    convertWeight: (value) => value,
  });
  const bench = getExerciseHistoryFromIndex(index, 'Bench');
  assert.equal(bench.length, 1);
  assert.equal(bench[0].date, '2025-01-01');
}

console.log('✅ Workout history index tests passed');
