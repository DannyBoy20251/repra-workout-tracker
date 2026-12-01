import assert from 'node:assert/strict';
import { buildWorkoutSignature } from '../src/utils/workoutSignature.js';

{
  const signature = buildWorkoutSignature([
    { name: 'Bench' },
    { name: 'Squat' },
    { name: null },
  ]);
  assert.equal(signature, 'Bench|Squat|');
}

{
  const signature = buildWorkoutSignature();
  assert.equal(signature, '');
}

console.log('✅ Workout signature tests passed');
