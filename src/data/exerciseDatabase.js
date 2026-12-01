// /data/exerciseDatabase.js

export const MUSCLE_GROUPS = {
  CHEST: 'Chest',
  BACK: 'Back', 
  SHOULDERS: 'Shoulders',
  ARMS: 'Arms',
  LEGS: 'Legs',
  CORE: 'Core',
  FULL_BODY: 'Full Body',
  // CARDIO: 'Cardio', // Commented out - will be added later
};

// Cardio Metrics Configuration
export const CARDIO_METRICS = {
  duration: { label: "Duration", unit: "min", type: "decimal", max: 999 },
  distance: { label: "Distance", unit: "dynamic", type: "decimal", max: 999 }, // km/miles
  speed: { label: "Speed", unit: "dynamic", type: "decimal", max: 50 }, // km/h or mph
  pace: { label: "Pace", unit: "dynamic", type: "time", max: 1800 }, // min/km or min/mile (in seconds)
  calories: { label: "Calories", unit: "cal", type: "integer", max: 9999 },
  heartRate: { label: "Heart Rate", unit: "bpm", type: "integer", max: 220 },
  intensity: { label: "RPE", unit: "RPE", type: "integer", max: 10 },
  incline: { label: "Incline", unit: "%", type: "decimal", max: 30 },
  resistance: { label: "Resistance", unit: "level", type: "integer", max: 25 },
  steps: { label: "Steps", unit: "steps", type: "integer", max: 99999 },
  floors: { label: "Floors", unit: "floors", type: "integer", max: 999 },
  power: { label: "Power", unit: "watts", type: "integer", max: 9999 },
  rounds: { label: "Rounds", unit: "rounds", type: "integer", max: 50 },
  strokes: { label: "Strokes", unit: "strokes", type: "integer", max: 9999 }, // rowing
  spm: { label: "SPM", unit: "spm", type: "integer", max: 50 }, // strokes per minute
  elevation: { label: "Elevation", unit: "dynamic", type: "integer", max: 9999 }, // ft/m
};

export const EXERCISE_DATABASE = [
  /* =========================
     CHEST
     ========================= */
  // original
  { id: 'bench_press', name: 'Bench Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Barbell', 'Bench'], keywords: ['bench', 'press', 'chest', 'barbell'] },
  { id: 'incline_bench_press', name: 'Incline Bench Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Barbell', 'Bench'], keywords: ['incline', 'bench', 'press', 'chest', 'barbell'] },
  { id: 'dumbbell_bench_press', name: 'Dumbbell Bench Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dumbbells', 'Bench'], keywords: ['dumbbell', 'bench', 'press', 'chest'] },
  { id: 'push_ups', name: 'Push-ups', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Bodyweight'], keywords: ['push', 'ups', 'pushups', 'chest', 'bodyweight'] },
  { id: 'dumbbell_flyes', name: 'Dumbbell Flyes', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dumbbells', 'Bench'], keywords: ['dumbbell', 'flyes', 'fly', 'chest'] },
  { id: 'chest_dips', name: 'Chest Dips', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dip Station'], keywords: ['chest', 'dips', 'dip', 'parallel', 'bars'] },

  // additions
  { id: 'decline_bench_press', name: 'Decline Bench Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Barbell', 'Bench'], keywords: ['decline', 'bench', 'press', 'lower', 'chest'] },
  { id: 'dumbbell_incline_press', name: 'Dumbbell Incline Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dumbbells', 'Bench'], keywords: ['incline', 'dumbbell', 'press', 'upper', 'chest'] },
  { id: 'dumbbell_decline_press', name: 'Dumbbell Decline Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dumbbells', 'Bench'], keywords: ['decline', 'dumbbell', 'press', 'lower', 'chest'] },
  { id: 'cable_crossover_high_to_low', name: 'Cable Crossover (High to Low)', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Cable Machine'], keywords: ['cable', 'crossover', 'high', 'to', 'low', 'chest'] },
  { id: 'cable_crossover_low_to_high', name: 'Cable Crossover (Low to High)', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Cable Machine'], keywords: ['cable', 'crossover', 'low', 'to', 'high', 'upper', 'chest'] },
  { id: 'cable_fly', name: 'Cable Fly', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Cable Machine'], keywords: ['cable', 'fly', 'flyes', 'chest'] },
  { id: 'machine_chest_press', name: 'Machine Chest Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Machine'], keywords: ['machine', 'chest', 'press'] },
  { id: 'smith_machine_chest_press', name: 'Smith Machine Chest Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Smith Machine', 'Bench'], keywords: ['smith', 'machine', 'chest', 'press'] },
  { id: 'seated_chest_press_machine', name: 'Seated Chest Press (Machine)', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Machine'], keywords: ['seated', 'machine', 'chest', 'press'] },
  { id: 'pec_deck', name: 'Pec Deck', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Machine'], keywords: ['pec', 'deck', 'machine', 'fly'] },
  { id: 'incline_push_up', name: 'Incline Push-up', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Bodyweight', 'Bench'], keywords: ['incline', 'push', 'up', 'chest', 'bodyweight'] },
  { id: 'decline_push_up', name: 'Decline Push-up', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Bodyweight', 'Bench'], keywords: ['decline', 'push', 'up', 'lower', 'chest'] },
  { id: 'diamond_push_up', name: 'Diamond Push-up', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Bodyweight'], keywords: ['diamond', 'push', 'up', 'triceps', 'inner', 'chest'] },
  { id: 'svend_press', name: 'Svend Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Weight Plate'], keywords: ['svend', 'plate', 'press', 'chest'] },
  { id: 'dumbbell_pullover', name: 'Dumbbell Pullover', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Dumbbells', 'Bench'], keywords: ['pullover', 'dumbbell', 'chest', 'lats'] },
  { id: 'single_arm_cable_press', name: 'Single-Arm Cable Chest Press', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Cable Machine'], keywords: ['single', 'arm', 'cable', 'chest', 'press'] },
  { id: 'wide_grip_push_up', name: 'Wide-Grip Push-up', muscleGroup: MUSCLE_GROUPS.CHEST, equipment: ['Bodyweight'], keywords: ['wide', 'push', 'up', 'chest'] },

  /* =========================
     BACK
     ========================= */
  // original
  { id: 'deadlift', name: 'Deadlift', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell'], keywords: ['deadlift', 'dead', 'lift', 'back', 'barbell'] },
  { id: 'pull_ups', name: 'Pull-ups', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Pull-up Bar'], keywords: ['pull', 'ups', 'pullups', 'back', 'bar'] },
  { id: 'chin_ups', name: 'Chin-ups', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Pull-up Bar'], keywords: ['chin', 'ups', 'chinups', 'back', 'bar'] },
  { id: 'bent_over_row', name: 'Bent-over Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell'], keywords: ['bent', 'over', 'row', 'back', 'barbell'] },
  { id: 'dumbbell_row', name: 'Dumbbell Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Dumbbells'], keywords: ['dumbbell', 'row', 'back', 'single', 'arm'] },
  { id: 'lat_pulldown', name: 'Lat Pulldown', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['lat', 'pulldown', 'pull', 'down', 'back', 'cable'] },
  { id: 't_bar_row', name: 'T-Bar Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['T-Bar'], keywords: ['t', 'bar', 'row', 'back'] },

  // additions
  { id: 'pendlay_row', name: 'Pendlay Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell'], keywords: ['pendlay', 'row', 'back', 'barbell'] },
  { id: 'yates_row', name: 'Yates Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell'], keywords: ['yates', 'row', 'underhand', 'back'] },
  { id: 'seated_cable_row', name: 'Seated Cable Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['seated', 'cable', 'row', 'back'] },
  { id: 'chest_supported_row', name: 'Chest-Supported Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Dumbbells', 'Bench'], keywords: ['chest', 'supported', 'row', 'back'] },
  { id: 'machine_high_row', name: 'Machine High Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Machine'], keywords: ['high', 'row', 'machine', 'back'] },
  { id: 'single_arm_cable_row', name: 'Single-Arm Cable Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['single', 'arm', 'cable', 'row', 'back'] },
  { id: 'meadows_row', name: 'Meadows Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell', 'Landmine'], keywords: ['meadows', 'landmine', 'row', 'back'] },
  { id: 'landmine_row', name: 'Landmine Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell', 'Landmine'], keywords: ['landmine', 'row', 'back'] },
  { id: 'inverted_row', name: 'Inverted Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Bodyweight', 'Bar'], keywords: ['inverted', 'row', 'bodyweight', 'back'] },
  { id: 'one_arm_lat_pulldown', name: 'One-Arm Lat Pulldown', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['single', 'arm', 'lat', 'pulldown', 'back'] },
  { id: 'close_grip_pulldown', name: 'Close-Grip Lat Pulldown', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['close', 'grip', 'lat', 'pulldown', 'back'] },
  { id: 'wide_grip_pulldown', name: 'Wide-Grip Lat Pulldown', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['wide', 'grip', 'lat', 'pulldown', 'back'] },
  { id: 'straight_arm_pulldown', name: 'Straight-Arm Pulldown', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['straight', 'arm', 'pulldown', 'lats'] },
  { id: 'cable_pullover', name: 'Cable Pullover', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Cable Machine'], keywords: ['cable', 'pullover', 'lats', 'back'] },
  { id: 'rack_pull', name: 'Rack Pull', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell', 'Rack'], keywords: ['rack', 'pull', 'partial', 'deadlift', 'back'] },
  { id: 'seal_row', name: 'Seal Row', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell', 'Bench'], keywords: ['seal', 'row', 'back', 'barbell'] },
  { id: 'barbell_shrug', name: 'Barbell Shrug', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Barbell'], keywords: ['barbell', 'shrug', 'traps', 'back'] },
  { id: 'dumbbell_shrug', name: 'Dumbbell Shrug', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Dumbbells'], keywords: ['dumbbell', 'shrug', 'traps', 'back'] },
  { id: 'back_extension', name: 'Back Extension (Hyperextension)', muscleGroup: MUSCLE_GROUPS.BACK, equipment: ['Back Extension Bench'], keywords: ['hyperextension', 'back', 'spinal', 'erectors'] },

  /* =========================
     SHOULDERS
     ========================= */
  // original
  { id: 'overhead_press', name: 'Overhead Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell'], keywords: ['overhead', 'press', 'shoulder', 'military', 'barbell'] },
  { id: 'dumbbell_shoulder_press', name: 'Dumbbell Shoulder Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['dumbbell', 'shoulder', 'press', 'overhead'] },
  { id: 'lateral_raises', name: 'Lateral Raises', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['lateral', 'raises', 'raise', 'side', 'shoulder', 'dumbbell'] },
  { id: 'rear_delt_flyes', name: 'Rear Delt Flyes', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['rear', 'delt', 'flyes', 'fly', 'shoulder', 'dumbbell'] },
  { id: 'face_pulls', name: 'Face Pulls', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Cable Machine'], keywords: ['face', 'pulls', 'pull', 'rear', 'delt', 'cable'] },
  { id: 'arnold_press', name: 'Arnold Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['arnold', 'press', 'shoulder', 'dumbbell', 'rotation'] },

  // additions
  { id: 'seated_barbell_press', name: 'Seated Barbell Shoulder Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell', 'Bench'], keywords: ['seated', 'barbell', 'shoulder', 'press'] },
  { id: 'machine_shoulder_press', name: 'Machine Shoulder Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Machine'], keywords: ['machine', 'shoulder', 'press'] },
  { id: 'smith_machine_shoulder_press', name: 'Smith Machine Shoulder Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Smith Machine', 'Bench'], keywords: ['smith', 'machine', 'shoulder', 'press'] },
  { id: 'landmine_press', name: 'Landmine Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell', 'Landmine'], keywords: ['landmine', 'press', 'shoulder'] },
  { id: 'cable_lateral_raise', name: 'Cable Lateral Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Cable Machine'], keywords: ['cable', 'lateral', 'raise', 'shoulder'] },
  { id: 'machine_lateral_raise', name: 'Machine Lateral Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Machine'], keywords: ['machine', 'lateral', 'raise', 'shoulder'] },
  { id: 'front_raise_barbell', name: 'Barbell Front Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell'], keywords: ['front', 'raise', 'barbell', 'shoulder'] },
  { id: 'front_raise_dumbbell', name: 'Dumbbell Front Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['front', 'raise', 'dumbbell', 'shoulder'] },
  { id: 'plate_raise', name: 'Plate Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Weight Plate'], keywords: ['plate', 'raise', 'front', 'delts'] },
  { id: 'upright_row_barbell', name: 'Barbell Upright Row', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell'], keywords: ['upright', 'row', 'barbell', 'shoulder', 'traps'] },
  { id: 'upright_row_dumbbell', name: 'Dumbbell Upright Row', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['upright', 'row', 'dumbbell', 'shoulder'] },
  { id: 'cable_upright_row', name: 'Cable Upright Row', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Cable Machine'], keywords: ['cable', 'upright', 'row', 'shoulder'] },
  { id: 'reverse_pec_deck', name: 'Reverse Pec Deck', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Machine'], keywords: ['reverse', 'pec', 'deck', 'rear', 'delts'] },
  { id: 'rear_delt_cable_fly', name: 'Rear Delt Cable Fly', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Cable Machine'], keywords: ['rear', 'delt', 'cable', 'fly'] },
  { id: 'y_raise', name: 'Y-Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells', 'Bench'], keywords: ['y', 'raise', 'rear', 'delts', 'trap', 'lower'] },
  { id: 'scaption_raise', name: 'Scaption Raise', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['scaption', 'raise', 'shoulder', 'rotator'] },
  { id: 'cuban_press', name: 'Cuban Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Dumbbells'], keywords: ['cuban', 'press', 'rotator', 'cuff', 'shoulder'] },
  { id: 'push_press', name: 'Push Press', muscleGroup: MUSCLE_GROUPS.SHOULDERS, equipment: ['Barbell'], keywords: ['push', 'press', 'barbell', 'shoulder', 'power'] },

  /* =========================
     ARMS
     ========================= */
  // original
  { id: 'bicep_curls', name: 'Bicep Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['bicep', 'curls', 'curl', 'arms', 'dumbbell'] },
  { id: 'barbell_curls', name: 'Barbell Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Barbell'], keywords: ['barbell', 'curls', 'curl', 'bicep', 'arms'] },
  { id: 'hammer_curls', name: 'Hammer Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['hammer', 'curls', 'curl', 'bicep', 'arms', 'dumbbell'] },
  { id: 'tricep_dips', name: 'Tricep Dips', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dip Station'], keywords: ['tricep', 'dips', 'dip', 'arms'] },
  { id: 'close_grip_bench_press', name: 'Close Grip Bench Press', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Barbell', 'Bench'], keywords: ['close', 'grip', 'bench', 'press', 'tricep', 'arms'] },
  { id: 'tricep_pushdown', name: 'Tricep Pushdown', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['tricep', 'pushdown', 'push', 'down', 'cable', 'arms'] },
  { id: 'preacher_curls', name: 'Preacher Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Preacher Bench', 'Barbell'], keywords: ['preacher', 'curls', 'curl', 'bicep', 'arms'] },

  // additions (biceps)
  { id: 'ez_bar_curl', name: 'EZ-Bar Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['EZ-Bar'], keywords: ['ez', 'bar', 'curl', 'biceps'] },
  { id: 'alternating_dumbbell_curl', name: 'Alternating Dumbbell Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['alternating', 'dumbbell', 'curl', 'biceps'] },
  { id: 'incline_dumbbell_curl', name: 'Incline Dumbbell Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells', 'Bench'], keywords: ['incline', 'dumbbell', 'curl', 'biceps'] },
  { id: 'concentration_curl', name: 'Concentration Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['concentration', 'curl', 'biceps'] },
  { id: 'spider_curl', name: 'Spider Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['EZ-Bar', 'Bench'], keywords: ['spider', 'curl', 'biceps'] },
  { id: 'cable_curl', name: 'Cable Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['cable', 'curl', 'biceps'] },
  { id: 'rope_hammer_curl', name: 'Rope Hammer Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['rope', 'hammer', 'curl', 'brachialis'] },
  { id: 'zottman_curl', name: 'Zottman Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['zottman', 'curl', 'forearms', 'biceps'] },
  { id: 'reverse_curl_ez', name: 'Reverse EZ-Bar Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['EZ-Bar'], keywords: ['reverse', 'curl', 'ez', 'bar', 'forearms'] },
  { id: 'drag_curl', name: 'Drag Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Barbell'], keywords: ['drag', 'curl', 'biceps'] },
  { id: 'bayesian_curl', name: 'Bayesian Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['cable'], keywords: ['bayesian', 'curl', 'biceps', 'cable'] },

  // additions (triceps)
  { id: 'skull_crushers', name: 'Skull Crushers (Lying Triceps Extension)', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['EZ-Bar', 'Bench'], keywords: ['skull', 'crushers', 'lying', 'triceps', 'extension'] },
  { id: 'overhead_triceps_extension_dumbbell', name: 'Overhead Triceps Extension (Dumbbell)', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['overhead', 'triceps', 'extension', 'dumbbell'] },
  { id: 'overhead_triceps_extension_cable', name: 'Overhead Triceps Extension (Cable)', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['overhead', 'triceps', 'extension', 'cable'] },
  { id: 'cable_triceps_kickback', name: 'Cable Triceps Kickback', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['triceps', 'kickback', 'cable'] },
  { id: 'dumbbell_triceps_kickback', name: 'Dumbbell Triceps Kickback', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['triceps', 'kickback', 'dumbbell'] },
  { id: 'bench_dips', name: 'Bench Dips', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Bench', 'Bodyweight'], keywords: ['bench', 'dips', 'triceps'] },
  { id: 'reverse_grip_pushdown', name: 'Reverse-Grip Pushdown', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Cable Machine'], keywords: ['reverse', 'grip', 'pushdown', 'triceps'] },

  // additions (forearms)
  { id: 'wrist_curls', name: 'Wrist Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Barbell', 'Bench'], keywords: ['wrist', 'curls', 'forearms', 'flexors'] },
  { id: 'reverse_wrist_curls', name: 'Reverse Wrist Curls', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Barbell', 'Bench'], keywords: ['reverse', 'wrist', 'curls', 'forearms', 'extensors'] },
  { id: 'cross_body_hammer_curl', name: 'Cross-Body Hammer Curl', muscleGroup: MUSCLE_GROUPS.ARMS, equipment: ['Dumbbells'], keywords: ['cross', 'body', 'hammer', 'curl'] },

  /* =========================
     LEGS
     ========================= */
  // original
  { id: 'squat', name: 'Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['squat', 'legs', 'quads', 'barbell'] },
  { id: 'front_squat', name: 'Front Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['front', 'squat', 'legs', 'quads', 'barbell'] },
  { id: 'leg_press', name: 'Leg Press', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Press Machine'], keywords: ['leg', 'press', 'legs', 'quads', 'machine'] },
  { id: 'romanian_deadlift', name: 'Romanian Deadlift', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['romanian', 'deadlift', 'rdl', 'hamstrings', 'legs'] },
  { id: 'lunges', name: 'Lunges', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight'], keywords: ['lunges', 'lunge', 'legs', 'quads', 'bodyweight'] },
  { id: 'leg_curls', name: 'Leg Curls', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Curl Machine'], keywords: ['leg', 'curls', 'curl', 'hamstrings', 'machine'] },
  { id: 'leg_extensions', name: 'Leg Extensions', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Extension Machine'], keywords: ['leg', 'extensions', 'extension', 'quads', 'machine'] },
  { id: 'calf_raises', name: 'Calf Raises', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight'], keywords: ['calf', 'raises', 'raise', 'calves', 'legs'] },
  { id: 'bulgarian_split_squat', name: 'Bulgarian Split Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight', 'Bench'], keywords: ['bulgarian', 'split', 'squat', 'legs', 'single', 'leg'] },

  // additions
  { id: 'back_squat', name: 'Back Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['back', 'squat', 'barbell', 'quads', 'glutes'] },
  { id: 'high_bar_back_squat', name: 'High-Bar Back Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['high', 'bar', 'back', 'squat', 'quads'] },
  { id: 'low_bar_back_squat', name: 'Low-Bar Back Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['low', 'bar', 'back', 'squat', 'posterior'] },
  { id: 'hack_squat', name: 'Hack Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Hack Squat Machine'], keywords: ['hack', 'squat', 'machine', 'quads'] },
  { id: 'smith_machine_squat', name: 'Smith Machine Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Smith Machine'], keywords: ['smith', 'machine', 'squat', 'quads'] },
  { id: 'goblet_squat', name: 'Goblet Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells' ], keywords: ['goblet', 'squat', 'dumbbell', 'quads'] },
  { id: 'zercher_squat', name: 'Zercher Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['zercher', 'squat', 'barbell'] },
  { id: 'box_squat', name: 'Box Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell', 'Box'], keywords: ['box', 'squat', 'barbell'] },
  { id: 'pistol_squat', name: 'Pistol Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight'], keywords: ['pistol', 'squat', 'single', 'leg'] },
  { id: 'step_ups', name: 'Step-ups', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells', 'Box'], keywords: ['step', 'ups', 'stepups', 'legs', 'glutes'] },
  { id: 'walking_lunges', name: 'Walking Lunges', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells'], keywords: ['walking', 'lunges', 'legs', 'glutes'] },
  { id: 'reverse_lunges', name: 'Reverse Lunges', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells'], keywords: ['reverse', 'lunges', 'legs', 'glutes'] },
  { id: 'curtsy_lunges', name: 'Curtsy Lunges', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells'], keywords: ['curtsy', 'lunges', 'glutes', 'legs'] },
  { id: 'cossack_squat', name: 'Cossack Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight'], keywords: ['cossack', 'squat', 'adductors', 'mobility'] },
  { id: 'split_squat', name: 'Split Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Dumbbells'], keywords: ['split', 'squat', 'static', 'legs'] },
  { id: 'sissy_squat', name: 'Sissy Squat', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight', 'Sissy Squat Bench'], keywords: ['sissy', 'squat', 'quads'] },
  { id: 'seated_leg_curl', name: 'Seated Leg Curl', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Curl Machine'], keywords: ['seated', 'leg', 'curl', 'hamstrings'] },
  { id: 'lying_leg_curl', name: 'Lying Leg Curl', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Curl Machine'], keywords: ['lying', 'leg', 'curl', 'hamstrings'] },
  { id: 'nordic_hamstring_curl', name: 'Nordic Hamstring Curl', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight', 'Partner/Anchor'], keywords: ['nordic', 'hamstring', 'curl', 'eccentric'] },
  { id: 'glute_ham_raise', name: 'Glute-Ham Raise', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['GHD Machine'], keywords: ['glute', 'ham', 'raise', 'ghr'] },
  { id: 'hip_thrust_barbell', name: 'Barbell Hip Thrust', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell', 'Bench'], keywords: ['hip', 'thrust', 'barbell', 'glutes'] },
  { id: 'glute_bridge', name: 'Glute Bridge', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight'], keywords: ['glute', 'bridge', 'hips'] },
  { id: 'cable_pull_through', name: 'Cable Pull-Through', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Cable Machine'], keywords: ['cable', 'pull', 'through', 'glutes', 'hamstrings'] },
  { id: 'hip_abduction_machine', name: 'Hip Abduction (Machine)', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine'], keywords: ['hip', 'abduction', 'machine', 'glute', 'medius'] },
  { id: 'hip_adduction_machine', name: 'Hip Adduction (Machine)', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine'], keywords: ['hip', 'adduction', 'machine', 'adductors'] },
  { id: 'good_mornings', name: 'Good Mornings', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['good', 'mornings', 'hamstrings', 'glutes', 'lower', 'back'] },
  { id: 'stiff_leg_deadlift', name: 'Stiff-Leg Deadlift', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['stiff', 'leg', 'deadlift', 'hamstrings'] },
  { id: 'sumo_deadlift', name: 'Sumo Deadlift', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Barbell'], keywords: ['sumo', 'deadlift', 'hips', 'glutes'] },
  { id: 'trap_bar_deadlift', name: 'Trap Bar Deadlift', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Trap Bar'], keywords: ['trap', 'bar', 'deadlift', 'legs', 'glutes'] },
  { id: 'standing_calf_raise_machine', name: 'Standing Calf Raise (Machine)', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine'], keywords: ['standing', 'calf', 'raise', 'machine'] },
  { id: 'seated_calf_raise', name: 'Seated Calf Raise', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine'], keywords: ['seated', 'calf', 'raise', 'soleus'] },
  { id: 'donkey_calf_raise', name: 'Donkey Calf Raise', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine', 'Bodyweight'], keywords: ['donkey', 'calf', 'raise'] },
  { id: 'tibialis_raise', name: 'Tibialis Raise', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Bodyweight', 'Tib Bar'], keywords: ['tibialis', 'raise', 'anterior', 'shin'] },
  { id: 'leg_press_calf_raise', name: 'Leg Press Calf Raise', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Leg Press Machine'], keywords: ['leg', 'press', 'calf', 'raise'] },
  { id: 'hip_thrust_machine', name: 'Hip Thrust (Machine)', muscleGroup: MUSCLE_GROUPS.LEGS, equipment: ['Machine'], keywords: ['hip', 'thrust', 'machine', 'glutes'] },

  /* =========================
     CORE
     ========================= */
  // original
  { id: 'plank', name: 'Plank', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['plank', 'core', 'abs', 'bodyweight'] },
  { id: 'crunches', name: 'Crunches', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['crunches', 'crunch', 'abs', 'core', 'bodyweight'] },
  { id: 'russian_twists', name: 'Russian Twists', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['russian', 'twists', 'twist', 'core', 'abs', 'obliques'] },
  { id: 'mountain_climbers', name: 'Mountain Climbers', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['mountain', 'climbers', 'climber', 'core', 'cardio'] },
  { id: 'bicycle_crunches', name: 'Bicycle Crunches', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['bicycle', 'crunches', 'crunch', 'abs', 'core'] },
  { id: 'hanging_leg_raises', name: 'Hanging Leg Raises', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Pull-up Bar'], keywords: ['hanging', 'leg', 'raises', 'raise', 'abs', 'core'] },

  // additions
  { id: 'side_plank', name: 'Side Plank', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['side', 'plank', 'obliques', 'core'] },
  { id: 'hollow_body_hold', name: 'Hollow Body Hold', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['hollow', 'body', 'hold', 'core'] },
  { id: 'dead_bug', name: 'Dead Bug', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['dead', 'bug', 'core', 'stability'] },
  { id: 'bird_dog', name: 'Bird Dog', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['bird', 'dog', 'core', 'stability', 'back'] },
  { id: 'captains_chair_leg_raise', name: "Captain's Chair Leg Raise", muscleGroup: MUSCLE_GROUPS.CORE, equipment: ["Captain's Chair"], keywords: ['captain', 'chair', 'leg', 'raise', 'abs'] },
  { id: 'hanging_knee_raises', name: 'Hanging Knee Raises', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Pull-up Bar'], keywords: ['hanging', 'knee', 'raises', 'abs'] },
  { id: 'toes_to_bar', name: 'Toes-to-Bar', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Pull-up Bar'], keywords: ['toes', 'to', 'bar', 'abs', 'core'] },
  { id: 'ab_wheel_rollout', name: 'Ab Wheel Rollout', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Ab Wheel'], keywords: ['ab', 'wheel', 'rollout', 'core'] },
  { id: 'cable_crunch', name: 'Cable Crunch', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Cable Machine'], keywords: ['cable', 'crunch', 'abs', 'kneeling'] },
  { id: 'decline_sit_ups', name: 'Decline Sit-ups', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bench'], keywords: ['decline', 'sit', 'ups', 'abs'] },
  { id: 'reverse_crunch', name: 'Reverse Crunch', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['reverse', 'crunch', 'lower', 'abs'] },
  { id: 'v_ups', name: 'V-Ups', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['v', 'ups', 'abs', 'core'] },
  { id: 'jackknife_sit_ups', name: 'Jackknife Sit-ups', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['jackknife', 'sit', 'ups', 'abs'] },
  { id: 'pallof_press', name: 'Pallof Press', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Cable Machine'], keywords: ['pallof', 'press', 'anti', 'rotation', 'core'] },
  { id: 'cable_woodchoppers', name: 'Cable Woodchoppers', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Cable Machine'], keywords: ['cable', 'woodchoppers', 'obliques'] },
  { id: 'db_side_bends', name: 'Dumbbell Side Bends', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Dumbbells'], keywords: ['side', 'bends', 'obliques', 'dumbbell'] },
  { id: 'suitcase_carry', name: 'Suitcase Carry', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Dumbbells', 'Kettlebell'], keywords: ['suitcase', 'carry', 'anti', 'lateral', 'core'] },
  { id: 'plank_shoulder_taps', name: 'Plank with Shoulder Taps', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Bodyweight'], keywords: ['plank', 'shoulder', 'taps', 'core', 'stability'] },
  { id: 'stir_the_pot', name: 'Stir-the-Pot', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Swiss Ball'], keywords: ['stir', 'the', 'pot', 'ball', 'core'] },
  { id: 'weighted_plank', name: 'Weighted Plank', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Weight Plate'], keywords: ['weighted', 'plank', 'core'] },
  { id: 'windshield_wipers', name: 'Hanging Windshield Wipers', muscleGroup: MUSCLE_GROUPS.CORE, equipment: ['Pull-up Bar'], keywords: ['windshield', 'wipers', 'abs', 'obliques'] },

  /* =========================
     FULL BODY / CONDITIONING
     ========================= */
  // original
  { id: 'burpees', name: 'Burpees', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Bodyweight'], keywords: ['burpees', 'burpee', 'full', 'body', 'cardio', 'bodyweight'] },
  { id: 'thrusters', name: 'Thrusters', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Dumbbells'], keywords: ['thrusters', 'thruster', 'full', 'body', 'squat', 'press'] },
  { id: 'kettlebell_swings', name: 'Kettlebell Swings', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Kettlebell'], keywords: ['kettlebell', 'swings', 'swing', 'full', 'body'] },
  { id: 'man_makers', name: 'Man Makers', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Dumbbells'], keywords: ['man', 'makers', 'maker', 'full', 'body', 'burpee', 'row'] },

  // additions
  { id: 'clean_and_press', name: 'Clean and Press', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Barbell'], keywords: ['clean', 'press', 'full', 'body', 'barbell'] },
  { id: 'power_clean', name: 'Power Clean', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Barbell'], keywords: ['power', 'clean', 'barbell', 'full', 'body'] },
  { id: 'clean_and_jerk', name: 'Clean and Jerk', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Barbell'], keywords: ['clean', 'jerk', 'weightlifting', 'full', 'body'] },
  { id: 'snatch', name: 'Snatch', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Barbell'], keywords: ['snatch', 'weightlifting', 'full', 'body'] },
  { id: 'kettlebell_clean_and_press', name: 'Kettlebell Clean and Press', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Kettlebell'], keywords: ['kettlebell', 'clean', 'press', 'full', 'body'] },
  { id: 'turkish_get_up', name: 'Turkish Get-up', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Kettlebell'], keywords: ['turkish', 'get', 'up', 'full', 'body', 'stability'] },
  { id: 'devils_press', name: "Devil's Press", muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Dumbbells'], keywords: ['devil', 'press', 'burpee', 'snatch', 'full', 'body'] },
  { id: 'farmer_carry', name: 'Farmer Carry', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Dumbbells', 'Kettlebells', 'Trap Bar'], keywords: ['farmer', 'carry', 'loaded', 'carry', 'grip'] },
  { id: 'medicine_ball_slams', name: 'Medicine Ball Slams', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Medicine Ball'], keywords: ['medicine', 'ball', 'slams', 'conditioning'] },
  { id: 'wall_balls', name: 'Wall Balls', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Medicine Ball'], keywords: ['wall', 'balls', 'squat', 'throw', 'conditioning'] },
  { id: 'bear_crawl', name: 'Bear Crawl', muscleGroup: MUSCLE_GROUPS.FULL_BODY, equipment: ['Bodyweight'], keywords: ['bear', 'crawl', 'conditioning', 'core', 'full', 'body'] },

  /* =========================
     CARDIO  (NEW)
     ========================= */
  { id: 'treadmill_run', name: 'Treadmill Run', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Treadmill'], keywords: ['treadmill', 'run', 'running', 'cardio', 'jog'],
    defaultMetrics: ["duration", "distance", "speed"],
    availableMetrics: ["duration", "distance", "speed", "pace", "incline", "calories", "heartRate", "intensity"] },
  { id: 'treadmill_walk', name: 'Treadmill Walk', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Treadmill'], keywords: ['treadmill', 'walk', 'incline', 'cardio'],
    defaultMetrics: ["duration", "incline", "speed"],
    availableMetrics: ["duration", "distance", "speed", "incline", "calories", "heartRate", "intensity"] },
  { id: 'incline_walk', name: 'Incline Walking', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Treadmill'], keywords: ['incline', 'walk', 'liss', 'cardio'],
    defaultMetrics: ["duration", "incline", "intensity"],
    availableMetrics: ["duration", "distance", "speed", "incline", "calories", "heartRate", "intensity"] },
  { id: 'outdoor_run', name: 'Outdoor Run', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Outdoor', 'Track'], keywords: ['run', 'running', 'road', 'trail', 'jog'],
    defaultMetrics: ["duration", "distance", "pace"],
    availableMetrics: ["duration", "distance", "pace", "elevation", "calories", "heartRate", "intensity"] },
  { id: 'outdoor_walk', name: 'Outdoor Walk', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Outdoor'], keywords: ['walk', 'steps', 'liss', 'cardio'],
    defaultMetrics: ["duration", "steps", "distance"],
    availableMetrics: ["duration", "distance", "steps", "elevation", "calories", "heartRate", "intensity"] },
  { id: 'elliptical', name: 'Elliptical', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Elliptical'], keywords: ['elliptical', 'cross', 'trainer', 'cardio'],
    defaultMetrics: ["duration", "calories", "resistance"],
    availableMetrics: ["duration", "calories", "resistance", "incline", "heartRate", "intensity"] },
  { id: 'stair_climber', name: 'Stair Climber', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Stair Climber'], keywords: ['stairs', 'stairmaster', 'climb', 'cardio'],
    defaultMetrics: ["duration", "floors", "intensity"],
    availableMetrics: ["duration", "floors", "steps", "calories", "heartRate", "intensity", "resistance"] },
  { id: 'stationary_bike', name: 'Stationary Bike', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Stationary Bike', 'Spin Bike'], keywords: ['bike', 'cycling', 'spin', 'cardio'],
    defaultMetrics: ["duration", "distance", "resistance"],
    availableMetrics: ["duration", "distance", "resistance", "calories", "heartRate", "power", "intensity"] },
  { id: 'spin_bike_intervals', name: 'Spin Bike Intervals', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Spin Bike'], keywords: ['bike', 'intervals', 'hiit', 'cycling'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "resistance", "calories", "heartRate", "power", "intensity"] },
  { id: 'ski_erg', name: 'SkiErg', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['SkiErg'], keywords: ['ski', 'erg', 'concept2', 'cardio'],
    defaultMetrics: ["duration", "distance", "calories"],
    availableMetrics: ["duration", "distance", "calories", "power", "heartRate", "intensity"] },
  { id: 'versa_climber', name: 'VersaClimber', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['VersaClimber'], keywords: ['versa', 'climber', 'vertical', 'cardio'],
    defaultMetrics: ["duration", "floors", "calories"],
    availableMetrics: ["duration", "floors", "calories", "heartRate", "intensity"] },
  { id: 'jump_rope', name: 'Jump Rope', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Jump Rope'], keywords: ['jump', 'rope', 'skipping', 'double', 'unders'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'jumping_jacks', name: 'Jumping Jacks', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Bodyweight'], keywords: ['jumping', 'jacks', 'warmup', 'cardio'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'high_knees', name: 'High Knees', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Bodyweight'], keywords: ['high', 'knees', 'cardio'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'butt_kicks', name: 'Butt Kicks', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Bodyweight'], keywords: ['butt', 'kicks', 'cardio'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'shadow_boxing', name: 'Shadow Boxing', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Bodyweight'], keywords: ['boxing', 'shadow', 'cardio'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'heavy_bag_boxing', name: 'Heavy Bag Boxing', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Heavy Bag'], keywords: ['boxing', 'bag', 'rounds', 'cardio'],
    defaultMetrics: ["duration", "rounds", "intensity"],
    availableMetrics: ["duration", "rounds", "calories", "heartRate", "intensity"] },
  { id: 'stair_runs', name: 'Stair Runs', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Stairs'], keywords: ['stairs', 'runs', 'sprints', 'cardio'],
    defaultMetrics: ["duration", "rounds", "floors"],
    availableMetrics: ["duration", "rounds", "floors", "calories", "heartRate", "intensity"] },
  { id: 'rower_sprints', name: 'Rowing Machine Sprints', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Rowing Machine'], keywords: ['row', 'erg', 'sprint', 'cardio'],
    defaultMetrics: ["duration", "distance", "rounds"],
    availableMetrics: ["duration", "distance", "rounds", "strokes", "power", "calories", "heartRate", "intensity"] },
  { id: 'air_bike_sprints', name: 'Air Bike Sprints', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Air Bike'], keywords: ['air', 'bike', 'assault', 'sprint', 'cardio'],
    defaultMetrics: ["duration", "rounds", "calories"],
    availableMetrics: ["duration", "rounds", "calories", "power", "heartRate", "intensity"] },
  { id: 'swimming', name: 'Swimming (Laps)', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Pool'], keywords: ['swim', 'laps', 'freestyle', 'cardio'],
    defaultMetrics: ["duration", "distance", "intensity"],
    availableMetrics: ["duration", "distance", "calories", "heartRate", "intensity"] },
  { id: 'hiking', name: 'Hiking', muscleGroup: MUSCLE_GROUPS.CARDIO, equipment: ['Outdoor'], keywords: ['hike', 'trail', 'cardio'],
    defaultMetrics: ["duration", "distance", "elevation"],
    availableMetrics: ["duration", "distance", "elevation", "calories", "heartRate", "intensity"] },
];

// ---------- Helpers ----------
const normalize = (s = '') =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9]+/g, ' ')     // collapse punctuation/hyphens
    .trim();

const scoreMatch = (haystack, nameNorm, queryNorm) => {
  if (!queryNorm) return 0;
  const tokens = queryNorm.split(' ').filter(Boolean);
  let score = 0;

  // whole-phrase boost
  if (haystack.includes(queryNorm)) score += 4;

  // token coverage
  for (const t of tokens) {
    if (haystack.includes(t)) score += 2;
  }

  // name-specific boosts
  if (nameNorm.startsWith(queryNorm)) score += 4;
  if (nameNorm === queryNorm) score += 8;

  return score;
};

// ---------- Exports your modal expects ----------
export const searchExercises = (query = '', muscleGroup = null) => {
  const q = normalize(query);
  return EXERCISE_DATABASE
    .filter(ex => !muscleGroup || ex.muscleGroup === muscleGroup)
    .map(ex => {
      const nameNorm = normalize(ex.name);
      const haystack = normalize(
        [
          ex.name,
          ex.id,
          ex.muscleGroup,
          ...(ex.keywords || []),
          ...(ex.equipment || [])
        ].join(' ')
      );
      const score = q ? scoreMatch(haystack, nameNorm, q) : 1; // show all if no query
      return { ...ex, _score: score };
    })
    .filter(ex => ex._score > 0)
    .sort((a, b) => b._score - a._score || a.name.localeCompare(b.name))
    .map(({ _score, ...ex }) => ex);
};

export const getExercisesByMuscleGroup = (muscleGroup) => {
  if (!muscleGroup) return [...EXERCISE_DATABASE].sort((a, b) => a.name.localeCompare(b.name));
  return EXERCISE_DATABASE
    .filter(ex => ex.muscleGroup === muscleGroup)
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const getExerciseById = (id) => {
  return EXERCISE_DATABASE.find(ex => ex.id === id) || null;
};

export const getMuscleGroups = () => {
  return Object.values(MUSCLE_GROUPS);
};

// Helper function to get exercise data including metrics
export const getExerciseData = (exerciseName) => {
  return EXERCISE_DATABASE.find(exercise => exercise.name === exerciseName);
};

// Helper function to check if exercise is cardio
export const isCardioExercise = (exerciseName) => {
  const exercise = getExerciseData(exerciseName);
  return exercise && exercise.muscleGroup === MUSCLE_GROUPS.CARDIO;
};

// Helper function to get default metrics for an exercise
export const getDefaultMetricsForExercise = (exerciseName) => {
  const exercise = getExerciseData(exerciseName);
  if (!exercise || exercise.muscleGroup !== MUSCLE_GROUPS.CARDIO) {
    return [];
  }
  return exercise.defaultMetrics || ['duration', 'intensity'];
};

// Helper function to get available metrics for an exercise
export const getAvailableMetricsForExercise = (exerciseName) => {
  const exercise = getExerciseData(exerciseName);
  if (!exercise || exercise.muscleGroup !== MUSCLE_GROUPS.CARDIO) {
    return [];
  }
  return exercise.availableMetrics || ['duration', 'intensity'];
};