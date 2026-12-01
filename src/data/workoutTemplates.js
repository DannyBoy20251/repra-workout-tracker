// src/data/workoutTemplates.js
// Pre-made workout program templates for quick plan creation

const workoutTemplates = [
  // ===== BEGINNER PROGRAMS =====
  {
    id: 'full_body_beginner',
    name: 'Full Body Beginner',
    description: 'Perfect starting program for new lifters. 3 days per week hitting all major muscle groups with compound movements.',
    goal: 'Beginner',
    difficulty: 'Beginner',
    frequency: '3x per week',
    duration: '8-12 weeks',
    tags: ['beginner', 'full-body', 'strength'],
    days: [
      {
        dayName: 'Day A',
        exercises: [
          { name: 'Squat', sets: 3, reps: 8, notes: 'Focus on depth and form' },
          { name: 'Bench Press', sets: 3, reps: 8, notes: 'Control the descent' },
          { name: 'Barbell Row', sets: 3, reps: 8, notes: 'Pull to lower chest' },
          { name: 'Overhead Press', sets: 2, reps: 10, notes: 'Keep core tight' },
          { name: 'Plank', sets: 3, reps: 30, notes: 'Hold for time (seconds)' },
        ],
      },
      {
        dayName: 'Day B',
        exercises: [
          { name: 'Deadlift', sets: 3, reps: 5, notes: 'Maintain neutral spine' },
          { name: 'Incline Dumbbell Press', sets: 3, reps: 10, notes: '30-45 degree angle' },
          { name: 'Lat Pulldown', sets: 3, reps: 10, notes: 'Pull to upper chest' },
          { name: 'Dumbbell Lateral Raise', sets: 3, reps: 12, notes: 'Slight bend in elbow' },
          { name: 'Bicycle Crunch', sets: 3, reps: 15, notes: 'Each side' },
        ],
      },
      {
        dayName: 'Day C',
        exercises: [
          { name: 'Front Squat', sets: 3, reps: 8, notes: 'Elbows high' },
          { name: 'Dumbbell Bench Press', sets: 3, reps: 10, notes: 'Full range of motion' },
          { name: 'Cable Row', sets: 3, reps: 10, notes: 'Squeeze shoulder blades' },
          { name: 'Arnold Press', sets: 2, reps: 10, notes: 'Rotate at the top' },
          { name: 'Russian Twist', sets: 3, reps: 20, notes: 'Total reps (both sides)' },
        ],
      },
    ],
  },

  {
    id: 'starting_strength',
    name: 'Starting Strength',
    description: 'Classic linear progression program focused on building foundational strength with the big compound lifts.',
    goal: 'Strength',
    difficulty: 'Beginner',
    frequency: '3x per week',
    duration: '12-16 weeks',
    tags: ['beginner', 'strength', 'barbell'],
    days: [
      {
        dayName: 'Workout A',
        exercises: [
          { name: 'Squat', sets: 3, reps: 5, notes: 'Add 5 lbs each session' },
          { name: 'Bench Press', sets: 3, reps: 5, notes: 'Add 2.5-5 lbs each session' },
          { name: 'Deadlift', sets: 1, reps: 5, notes: 'Add 5-10 lbs each session' },
        ],
      },
      {
        dayName: 'Workout B',
        exercises: [
          { name: 'Squat', sets: 3, reps: 5, notes: 'Add 5 lbs each session' },
          { name: 'Overhead Press', sets: 3, reps: 5, notes: 'Add 2.5 lbs each session' },
          { name: 'Power Clean', sets: 5, reps: 3, notes: 'Add 2.5-5 lbs each session' },
        ],
      },
    ],
  },

  // ===== INTERMEDIATE PROGRAMS =====
  {
    id: 'ppl_intermediate',
    name: 'Push Pull Legs',
    description: 'Popular 6-day split focusing on pushing muscles, pulling muscles, and legs separately. Great for hypertrophy and strength.',
    goal: 'Hypertrophy',
    difficulty: 'Intermediate',
    frequency: '6x per week',
    duration: 'Ongoing',
    tags: ['intermediate', 'hypertrophy', 'split'],
    days: [
      {
        dayName: 'Push',
        exercises: [
          { name: 'Bench Press', sets: 4, reps: 6, notes: 'Heavy weight, compound focus' },
          { name: 'Overhead Press', sets: 3, reps: 8, notes: 'Strict form' },
          { name: 'Incline Dumbbell Press', sets: 3, reps: 10, notes: '30-45 degree incline' },
          { name: 'Cable Chest Fly', sets: 3, reps: 12, notes: 'Squeeze at peak contraction' },
          { name: 'Dumbbell Lateral Raise', sets: 4, reps: 12, notes: 'Light weight, control' },
          { name: 'Tricep Rope Pushdown', sets: 3, reps: 12, notes: 'Pull rope apart at bottom' },
          { name: 'Overhead Tricep Extension', sets: 3, reps: 12, notes: 'Stretch at the top' },
        ],
      },
      {
        dayName: 'Pull',
        exercises: [
          { name: 'Deadlift', sets: 3, reps: 5, notes: 'Focus on technique' },
          { name: 'Pull-Up', sets: 3, reps: 8, notes: 'Add weight if possible' },
          { name: 'Barbell Row', sets: 4, reps: 8, notes: 'Pull to lower chest' },
          { name: 'Lat Pulldown', sets: 3, reps: 10, notes: 'Wide grip variation' },
          { name: 'Face Pull', sets: 4, reps: 15, notes: 'Pull to forehead level' },
          { name: 'Barbell Curl', sets: 3, reps: 10, notes: 'No swinging' },
          { name: 'Hammer Curl', sets: 3, reps: 12, notes: 'Neutral grip' },
        ],
      },
      {
        dayName: 'Legs',
        exercises: [
          { name: 'Squat', sets: 4, reps: 6, notes: 'Parallel or below' },
          { name: 'Romanian Deadlift', sets: 3, reps: 8, notes: 'Feel hamstring stretch' },
          { name: 'Leg Press', sets: 3, reps: 12, notes: 'Full range of motion' },
          { name: 'Walking Lunge', sets: 3, reps: 10, notes: 'Each leg' },
          { name: 'Leg Curl', sets: 3, reps: 12, notes: 'Control the eccentric' },
          { name: 'Calf Raise', sets: 4, reps: 15, notes: 'Full stretch and contraction' },
          { name: 'Hanging Leg Raise', sets: 3, reps: 12, notes: 'Abs and hip flexors' },
        ],
      },
    ],
  },

  {
    id: 'upper_lower',
    name: 'Upper Lower Split',
    description: '4-day split alternating between upper and lower body. Efficient for building strength and muscle with adequate recovery.',
    goal: 'Hypertrophy',
    difficulty: 'Intermediate',
    frequency: '4x per week',
    duration: 'Ongoing',
    tags: ['intermediate', 'hypertrophy', 'split'],
    days: [
      {
        dayName: 'Upper A',
        exercises: [
          { name: 'Bench Press', sets: 4, reps: 6, notes: 'Heavy compound' },
          { name: 'Barbell Row', sets: 4, reps: 6, notes: 'Match bench press intensity' },
          { name: 'Overhead Press', sets: 3, reps: 8, notes: 'Vertical push' },
          { name: 'Pull-Up', sets: 3, reps: 8, notes: 'Add weight if needed' },
          { name: 'Dumbbell Curl', sets: 3, reps: 10, notes: 'Bicep isolation' },
          { name: 'Tricep Dip', sets: 3, reps: 10, notes: 'Tricep isolation' },
        ],
      },
      {
        dayName: 'Lower A',
        exercises: [
          { name: 'Squat', sets: 4, reps: 6, notes: 'Primary leg movement' },
          { name: 'Romanian Deadlift', sets: 3, reps: 8, notes: 'Hip hinge pattern' },
          { name: 'Leg Press', sets: 3, reps: 12, notes: 'Quad focus' },
          { name: 'Leg Curl', sets: 3, reps: 12, notes: 'Hamstring isolation' },
          { name: 'Calf Raise', sets: 4, reps: 15, notes: 'Standing variation' },
          { name: 'Plank', sets: 3, reps: 45, notes: 'Core stability' },
        ],
      },
      {
        dayName: 'Upper B',
        exercises: [
          { name: 'Incline Dumbbell Press', sets: 4, reps: 8, notes: 'Upper chest focus' },
          { name: 'Lat Pulldown', sets: 4, reps: 8, notes: 'Wide grip' },
          { name: 'Dumbbell Shoulder Press', sets: 3, reps: 10, notes: 'Full range' },
          { name: 'Cable Row', sets: 3, reps: 10, notes: 'Mid-back focus' },
          { name: 'Hammer Curl', sets: 3, reps: 12, notes: 'Brachialis focus' },
          { name: 'Tricep Rope Pushdown', sets: 3, reps: 12, notes: 'Lateral head focus' },
        ],
      },
      {
        dayName: 'Lower B',
        exercises: [
          { name: 'Deadlift', sets: 3, reps: 5, notes: 'Heavy hinge' },
          { name: 'Front Squat', sets: 3, reps: 8, notes: 'Quad emphasis' },
          { name: 'Walking Lunge', sets: 3, reps: 10, notes: 'Each leg' },
          { name: 'Leg Extension', sets: 3, reps: 15, notes: 'Quad isolation' },
          { name: 'Seated Calf Raise', sets: 4, reps: 20, notes: 'Soleus focus' },
          { name: 'Cable Crunch', sets: 3, reps: 15, notes: 'Abs under load' },
        ],
      },
    ],
  },

  {
    id: 'bro_split',
    name: 'Bro Split',
    description: 'Classic bodybuilding split training one major muscle group per day. 5 days per week with high volume per muscle.',
    goal: 'Hypertrophy',
    difficulty: 'Intermediate',
    frequency: '5x per week',
    duration: 'Ongoing',
    tags: ['intermediate', 'hypertrophy', 'bodybuilding'],
    days: [
      {
        dayName: 'Chest',
        exercises: [
          { name: 'Bench Press', sets: 4, reps: 8, notes: 'Compound strength' },
          { name: 'Incline Dumbbell Press', sets: 4, reps: 10, notes: 'Upper chest' },
          { name: 'Decline Bench Press', sets: 3, reps: 10, notes: 'Lower chest' },
          { name: 'Cable Chest Fly', sets: 3, reps: 12, notes: 'Inner chest squeeze' },
          { name: 'Dumbbell Pullover', sets: 3, reps: 12, notes: 'Stretch and contraction' },
        ],
      },
      {
        dayName: 'Back',
        exercises: [
          { name: 'Deadlift', sets: 4, reps: 6, notes: 'Overall back mass' },
          { name: 'Pull-Up', sets: 4, reps: 8, notes: 'Lat width' },
          { name: 'Barbell Row', sets: 4, reps: 8, notes: 'Mid-back thickness' },
          { name: 'Lat Pulldown', sets: 3, reps: 10, notes: 'Wide grip' },
          { name: 'Face Pull', sets: 3, reps: 15, notes: 'Rear delts and upper back' },
          { name: 'Dumbbell Shrug', sets: 3, reps: 12, notes: 'Trap development' },
        ],
      },
      {
        dayName: 'Shoulders',
        exercises: [
          { name: 'Overhead Press', sets: 4, reps: 6, notes: 'Compound shoulder strength' },
          { name: 'Dumbbell Lateral Raise', sets: 4, reps: 12, notes: 'Side delt focus' },
          { name: 'Arnold Press', sets: 3, reps: 10, notes: 'Front delt and rotation' },
          { name: 'Cable Lateral Raise', sets: 3, reps: 15, notes: 'Constant tension' },
          { name: 'Face Pull', sets: 4, reps: 15, notes: 'Rear delt and health' },
          { name: 'Dumbbell Shrug', sets: 3, reps: 12, notes: 'Trap development' },
        ],
      },
      {
        dayName: 'Arms',
        exercises: [
          { name: 'Barbell Curl', sets: 4, reps: 10, notes: 'Bicep mass' },
          { name: 'Tricep Dip', sets: 4, reps: 10, notes: 'Tricep mass' },
          { name: 'Hammer Curl', sets: 3, reps: 12, notes: 'Brachialis and forearms' },
          { name: 'Overhead Tricep Extension', sets: 3, reps: 12, notes: 'Long head focus' },
          { name: 'Preacher Curl', sets: 3, reps: 12, notes: 'Bicep isolation' },
          { name: 'Tricep Rope Pushdown', sets: 3, reps: 15, notes: 'Lateral head pump' },
          { name: 'Concentration Curl', sets: 3, reps: 15, notes: 'Peak contraction' },
        ],
      },
      {
        dayName: 'Legs',
        exercises: [
          { name: 'Squat', sets: 4, reps: 8, notes: 'Overall leg mass' },
          { name: 'Romanian Deadlift', sets: 4, reps: 8, notes: 'Hamstring and glute' },
          { name: 'Leg Press', sets: 4, reps: 12, notes: 'Quad focus' },
          { name: 'Walking Lunge', sets: 3, reps: 10, notes: 'Each leg' },
          { name: 'Leg Curl', sets: 3, reps: 12, notes: 'Hamstring isolation' },
          { name: 'Leg Extension', sets: 3, reps: 15, notes: 'Quad isolation' },
          { name: 'Calf Raise', sets: 5, reps: 15, notes: 'Standing and seated' },
        ],
      },
    ],
  },

  // ===== SPECIALIZED PROGRAMS =====
  {
    id: 'ppl_beginner',
    name: 'Push Pull Legs (Beginner)',
    description: 'Simplified 3-day PPL perfect for those transitioning from full body. Lower volume with focus on form and progression.',
    goal: 'Beginner',
    difficulty: 'Beginner',
    frequency: '3x per week',
    duration: '8-12 weeks',
    tags: ['beginner', 'split', 'progression'],
    days: [
      {
        dayName: 'Push',
        exercises: [
          { name: 'Bench Press', sets: 3, reps: 8, notes: 'Main chest movement' },
          { name: 'Overhead Press', sets: 3, reps: 8, notes: 'Main shoulder movement' },
          { name: 'Incline Dumbbell Press', sets: 3, reps: 10, notes: 'Upper chest focus' },
          { name: 'Dumbbell Lateral Raise', sets: 3, reps: 12, notes: 'Side delts' },
          { name: 'Tricep Rope Pushdown', sets: 3, reps: 12, notes: 'Tricep isolation' },
        ],
      },
      {
        dayName: 'Pull',
        exercises: [
          { name: 'Deadlift', sets: 3, reps: 5, notes: 'Focus on form' },
          { name: 'Barbell Row', sets: 3, reps: 8, notes: 'Main back movement' },
          { name: 'Lat Pulldown', sets: 3, reps: 10, notes: 'Lat width' },
          { name: 'Face Pull', sets: 3, reps: 15, notes: 'Rear delts and posture' },
          { name: 'Barbell Curl', sets: 3, reps: 10, notes: 'Bicep development' },
        ],
      },
      {
        dayName: 'Legs',
        exercises: [
          { name: 'Squat', sets: 3, reps: 8, notes: 'Main leg movement' },
          { name: 'Romanian Deadlift', sets: 3, reps: 8, notes: 'Hamstring focus' },
          { name: 'Leg Press', sets: 3, reps: 12, notes: 'Quad volume' },
          { name: 'Leg Curl', sets: 3, reps: 12, notes: 'Hamstring isolation' },
          { name: 'Calf Raise', sets: 4, reps: 15, notes: 'Calf development' },
        ],
      },
    ],
  },

  {
    id: 'strength_focused',
    name: 'Strength Builder',
    description: 'Advanced program for maximizing strength in the big three lifts. Lower rep ranges with emphasis on progressive overload.',
    goal: 'Strength',
    difficulty: 'Advanced',
    frequency: '4x per week',
    duration: '12-16 weeks',
    tags: ['advanced', 'strength', 'powerlifting'],
    days: [
      {
        dayName: 'Squat Focus',
        exercises: [
          { name: 'Squat', sets: 5, reps: 3, notes: 'Heavy, 85-90% 1RM' },
          { name: 'Front Squat', sets: 3, reps: 5, notes: 'Quad emphasis' },
          { name: 'Romanian Deadlift', sets: 3, reps: 6, notes: 'Posterior chain' },
          { name: 'Leg Press', sets: 3, reps: 10, notes: 'Volume work' },
          { name: 'Plank', sets: 3, reps: 60, notes: 'Core stability' },
        ],
      },
      {
        dayName: 'Bench Focus',
        exercises: [
          { name: 'Bench Press', sets: 5, reps: 3, notes: 'Heavy, 85-90% 1RM' },
          { name: 'Incline Bench Press', sets: 4, reps: 5, notes: 'Upper chest strength' },
          { name: 'Barbell Row', sets: 4, reps: 5, notes: 'Back strength for stability' },
          { name: 'Overhead Press', sets: 3, reps: 6, notes: 'Shoulder strength' },
          { name: 'Tricep Dip', sets: 3, reps: 8, notes: 'Lockout strength' },
        ],
      },
      {
        dayName: 'Deadlift Focus',
        exercises: [
          { name: 'Deadlift', sets: 5, reps: 3, notes: 'Heavy, 85-90% 1RM' },
          { name: 'Deficit Deadlift', sets: 3, reps: 5, notes: 'Off the floor strength' },
          { name: 'Pull-Up', sets: 4, reps: 6, notes: 'Weighted if possible' },
          { name: 'Barbell Row', sets: 3, reps: 8, notes: 'Back thickness' },
          { name: 'Face Pull', sets: 3, reps: 15, notes: 'Upper back health' },
        ],
      },
      {
        dayName: 'Volume Day',
        exercises: [
          { name: 'Squat', sets: 3, reps: 8, notes: '70-75% 1RM' },
          { name: 'Bench Press', sets: 3, reps: 8, notes: '70-75% 1RM' },
          { name: 'Romanian Deadlift', sets: 3, reps: 8, notes: 'Hip hinge volume' },
          { name: 'Overhead Press', sets: 3, reps: 8, notes: 'Shoulder volume' },
          { name: 'Barbell Curl', sets: 3, reps: 10, notes: 'Bicep work' },
        ],
      },
    ],
  },
];


// Helper function to get templates by goal
export const getTemplatesByGoal = (goal) => {
  if (goal === 'All') return workoutTemplates;
  return workoutTemplates.filter(template => template.goal === goal);
};

// Helper function to get templates by difficulty
export const getTemplatesByDifficulty = (difficulty) => {
  return workoutTemplates.filter(template => template.difficulty === difficulty);
};

// Helper function to get template by ID
export const getTemplateById = (id) => {
  return workoutTemplates.find(template => template.id === id);
};

export default workoutTemplates;
