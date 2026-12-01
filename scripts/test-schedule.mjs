import assert from 'node:assert/strict';
import { WorkoutScheduleHelper } from '../src/utils/WorkoutScheduleHelper.js';

const makeDays = () =>
  Array.from({ length: 7 }, (_, i) => ({
    dayName: `D${i}`,
    color: '#000000',
  }));

const makeWeeklyPlan = (overrides = {}) => ({
  name: 'Weekly Plan',
  scheduleType: 'weekly',
  days: makeDays(),
  weeklySchedule: [0, 1, 2, 3, 4, 5, 6],
  scheduleOffset: 0,
  scheduleShiftHistory: [],
  ...overrides,
});

const makeIntervalPlan = (overrides = {}) => ({
  name: 'Interval Plan',
  scheduleType: 'interval',
  days: makeDays(),
  intervalDays: 3,
  intervalSchedule: [0, 1, 2],
  startDate: '2025-01-01T12:00:00',
  scheduleOffset: 0,
  scheduleShiftHistory: [],
  ...overrides,
});

const getName = (date, plan) => {
  const workout = WorkoutScheduleHelper.getScheduledWorkoutForDate(date, plan);
  return workout ? workout.dayName : null;
};

const formatLocalDate = (d) => {
  const date = new Date(d);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const withMutedConsole = (fn) => {
  const original = console.log;
  console.log = () => {};
  try {
    fn();
  } finally {
    console.log = original;
  }
};

// Basic guardrails and helpers.
{
  withMutedConsole(() => {
    assert.equal(WorkoutScheduleHelper.getScheduledWorkoutForDate(new Date(), null), null);
    assert.equal(WorkoutScheduleHelper.getScheduledWorkoutForDate(new Date(), { days: [] }), null);
  });
  assert.equal(
    WorkoutScheduleHelper.getScheduledWorkoutForDate(new Date(), { days: [], scheduleType: 'unknown' }),
    null
  );
  assert.equal(WorkoutScheduleHelper.getTodaysWorkout(null), null);
  assert.deepEqual(WorkoutScheduleHelper.getWorkoutLegend(null), []);
  assert.deepEqual(WorkoutScheduleHelper.getWorkoutLegend({}), []);
  assert.ok(WorkoutScheduleHelper.getTodaysWorkout(makeWeeklyPlan()), 'getTodaysWorkout should return a workout');
  const formatProbe = new Date('2025-01-02T12:00:00');
  assert.equal(WorkoutScheduleHelper.formatDate(formatProbe), formatLocalDate(formatProbe));
  assert.deepEqual(WorkoutScheduleHelper.getDayNames(), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
}

// Weekly: shift applies only on/after shift date.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [{ date: '2025-01-03', offset: 2 }],
  });
  const beforeShift = new Date('2025-01-02T12:00:00');
  const onShift = new Date('2025-01-03T12:00:00');

  assert.equal(getName(beforeShift, plan), 'D3', 'Weekly before shift should be Thursday (D3)');
  assert.equal(getName(onShift, plan), 'D2', 'Weekly on shift should reflect +2 offset (D2)');
}

// Weekly: time-of-day should not change "today" schedule resolution.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [{ date: '2025-01-03', offset: 1 }],
  });
  const midnight = new Date('2025-01-03T00:00:00');
  const lateNight = new Date('2025-01-03T23:59:59');
  assert.equal(
    getName(midnight, plan),
    getName(lateNight, plan),
    'Weekly schedule should resolve consistently across the same local date'
  );
}

// Weekly: multiple shifts accumulate by date.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [
      { date: '2025-01-03', offset: 2 },
      { date: '2025-01-05', offset: -1 },
    ],
  });
  const afterSecondShift = new Date('2025-01-06T12:00:00');
  assert.equal(getName(afterSecondShift, plan), 'D6', 'Weekly after second shift should use net +1 offset (D6)');
}

// Weekly: negative offsets rotate correctly.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [{ date: '2025-01-03', offset: -2 }],
  });
  const onShift = new Date('2025-01-03T12:00:00');
  assert.equal(getName(onShift, plan), 'D6', 'Weekly negative offset should rotate backward (D6)');
}

// Weekly: large offsets wrap modulo 7.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [{ date: '2025-01-03', offset: 9 }],
  });
  const onShift = new Date('2025-01-03T12:00:00');
  assert.equal(getName(onShift, plan), 'D2', 'Weekly offset 9 should wrap to +2 (D2)');
}

// Weekly: null schedule entries stay empty.
{
  const plan = makeWeeklyPlan({
    weeklySchedule: [0, null, 2, null, 4, null, 6],
  });
  const tuesday = new Date('2025-01-07T12:00:00'); // Tue
  assert.equal(getName(tuesday, plan), null, 'Weekly null entries should return null');
}

// Weekly: short schedules are padded to length 7.
{
  const plan = makeWeeklyPlan({
    weeklySchedule: [0, 1, 2],
  });
  const friday = new Date('2025-01-10T12:00:00'); // Fri
  assert.equal(getName(friday, plan), null, 'Weekly padding should fill missing days with null');
}

// Weekly: originalWeeklySchedule is only used when it matches weeklySchedule.
{
  const plan = makeWeeklyPlan({
    scheduleType: undefined,
    originalWeeklySchedule: [6, 5, 4, 3, 2, 1, 0],
  });
  const monday = new Date('2025-01-06T12:00:00');
  assert.equal(
    getName(monday, plan),
    'D0',
    'Weekly should prefer weeklySchedule when it differs from originalWeeklySchedule'
  );
}

// Weekly: edits to weeklySchedule should win over stale originalWeeklySchedule.
{
  const plan = makeWeeklyPlan({
    weeklySchedule: [0, 1, 2, 3, 4, 5, 6],
    originalWeeklySchedule: [6, 5, 4, 3, 2, 1, 0],
  });
  const monday = new Date('2025-01-06T12:00:00');
  assert.equal(
    getName(monday, plan),
    'D0',
    'Weekly should prefer updated weeklySchedule when it differs from originalWeeklySchedule'
  );
}

// Weekly: pending offset applies from today forward.
{
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const plan = makeWeeklyPlan({
    scheduleOffset: 1,
  });
  const basePlan = makeWeeklyPlan();

  assert.equal(
    getName(yesterday, plan),
    getName(yesterday, basePlan),
    'Weekly pending offset should not affect past dates'
  );
  assert.equal(
    getName(today, plan),
    getName(yesterday, basePlan),
    'Weekly pending offset should affect today and future dates'
  );
}

// Weekly: pending offset stacks with applied shift history from today forward.
{
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [{ date: formatLocalDate(today), offset: 1 }],
    scheduleOffset: 2,
  });
  const expected = getName(today, makeWeeklyPlan({
    scheduleShiftHistory: [{ date: formatLocalDate(today), offset: 3 }],
  }));
  assert.equal(
    getName(today, plan),
    expected,
    'Weekly pending offset should add to applied shift history'
  );
}

// Weekly: legacy applied offset still works when no shift history exists.
{
  const plan = makeWeeklyPlan({
    appliedScheduleOffset: 1,
    lastScheduleShiftAppliedAt: '2025-01-03T12:00:00',
  });
  const beforeShift = new Date('2025-01-02T12:00:00');
  const afterShift = new Date('2025-01-03T12:00:00');
  assert.equal(getName(beforeShift, plan), 'D3', 'Legacy applied offset should not affect past dates');
  assert.equal(getName(afterShift, plan), 'D3', 'Legacy applied offset should affect on/after shift date');
}

// Weekly: non-array shift history falls back to legacy applied offset.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: 'bad',
    appliedScheduleOffset: 1,
    lastScheduleShiftAppliedAt: '2025-01-03T12:00:00',
  });
  const afterShift = new Date('2025-01-03T12:00:00');
  assert.equal(getName(afterShift, plan), 'D3', 'Weekly should ignore invalid shift history types');
}

// Weekly: legacy applied offset does not affect dates before shift date.
{
  const plan = makeWeeklyPlan({
    appliedScheduleOffset: 2,
    lastScheduleShiftAppliedAt: '2025-01-05T12:00:00',
  });
  const beforeShift = new Date('2025-01-04T12:00:00');
  assert.equal(getName(beforeShift, plan), 'D5', 'Legacy applied offset should not affect dates before shift');
}

// Weekly: invalid shift history entries are ignored.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [
      { date: 'bad-date', offset: 3 },
      { date: '2025-01-03', offset: 0 },
      { appliedAt: '2025-01-03T12:00:00', delta: 2 },
    ],
  });
  const onShift = new Date('2025-01-03T12:00:00');
  assert.equal(getName(onShift, plan), 'D2', 'Weekly should ignore invalid or zero shift entries');
}

// Weekly: shift history uses alternate timestamp fields.
{
  const plan = makeWeeklyPlan({
    scheduleShiftHistory: [
      { timestamp: '2025-01-03T12:00:00', offset: 1 },
      { at: '2025-01-04T12:00:00', delta: 1 },
    ],
  });
  const afterSecond = new Date('2025-01-04T12:00:00');
  assert.equal(getName(afterSecond, plan), 'D3', 'Weekly should parse timestamp/at fields');
}

// Weekly: workout legend marks scheduled days in month.
{
  const plan = makeWeeklyPlan();
  const legend = WorkoutScheduleHelper.getWorkoutLegend(plan, new Date('2025-02-01T12:00:00'));
  assert.equal(legend.length, 7);
  assert.ok(legend.some((entry) => entry.isScheduled), 'Legend should mark scheduled days');
}

// Interval: shift applies from date forward based on start date.
{
  const plan = makeIntervalPlan({
    scheduleShiftHistory: [{ date: '2025-01-03', offset: 1 }],
  });
  const beforeShift = new Date('2025-01-02T12:00:00');
  const afterShift = new Date('2025-01-04T12:00:00');

  assert.equal(getName(beforeShift, plan), 'D1', 'Interval before shift should be D1');
  assert.equal(getName(afterShift, plan), 'D2', 'Interval after shift should be D2');
}

// Interval: missing schedule returns null.
{
  const plan = makeIntervalPlan({
    intervalSchedule: null,
  });
  withMutedConsole(() => {
    assert.equal(getName(new Date('2025-01-02T12:00:00'), plan), null);
  });
}

// Interval: before start date returns null.
{
  const plan = makeIntervalPlan({
    startDate: '2025-01-05T12:00:00',
  });
  const beforeStart = new Date('2025-01-04T12:00:00');
  assert.equal(getName(beforeStart, plan), null, 'Interval before start should be null');
}

// Interval: pending offset applies from today forward.
{
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const plan = makeIntervalPlan({
    startDate: formatLocalDate(yesterday),
    scheduleOffset: 1,
  });
  const basePlan = makeIntervalPlan({
    startDate: formatLocalDate(yesterday),
  });

  assert.equal(
    getName(yesterday, plan),
    getName(yesterday, basePlan),
    'Interval pending offset should not affect past dates'
  );
  assert.equal(
    getName(today, plan),
    getName(yesterday, basePlan),
    'Interval pending offset should affect today and future dates'
  );
}

// Interval: time-of-day should not change "today" schedule resolution.
{
  const plan = makeIntervalPlan({
    startDate: '2025-01-01',
    intervalDays: 3,
    intervalSchedule: [0, 1, 2],
    scheduleShiftHistory: [{ date: '2025-01-03', offset: 1 }],
  });
  const midnight = new Date('2025-01-03T00:00:00');
  const lateNight = new Date('2025-01-03T23:59:59');
  assert.equal(
    getName(midnight, plan),
    getName(lateNight, plan),
    'Interval schedule should resolve consistently across the same local date'
  );
}

// Interval: multiple shifts accumulate by date.
{
  const plan = makeIntervalPlan({
    scheduleShiftHistory: [
      { date: '2025-01-03', offset: 2 },
      { date: '2025-01-06', offset: -1 },
    ],
  });
  const afterSecondShift = new Date('2025-01-06T12:00:00');
  assert.equal(getName(afterSecondShift, plan), 'D1', 'Interval should use net +1 offset after second shift');
}

// Interval: invalid start date falls back safely.
{
  const plan = makeIntervalPlan({
    startDate: 'invalid-date',
  });
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  assert.ok(getName(today, plan) !== undefined, 'Interval should not crash on invalid start date');
}

// Interval: start date with bad originalStartDate falls back.
{
  const plan = makeIntervalPlan({
    originalStartDate: 'invalid-date',
  });
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  assert.ok(getName(today, plan) !== undefined, 'Interval should handle invalid originalStartDate');
}

// Interval: date-only startDate should be treated as local midnight.
{
  const plan = makeIntervalPlan({
    startDate: '2025-01-01',
    intervalDays: 3,
    intervalSchedule: [0, 1, 2],
  });
  const jan2 = new Date('2025-01-02T12:00:00');
  assert.equal(getName(jan2, plan), 'D1', 'Interval date-only startDate should be parsed as local time');
}

// Interval: date-only originalStartDate should be treated as local midnight.
{
  const plan = makeIntervalPlan({
    startDate: '2025-01-01T12:00:00',
    originalStartDate: '2025-01-01',
    intervalDays: 3,
    intervalSchedule: [0, 1, 2],
  });
  const jan2 = new Date('2025-01-02T12:00:00');
  assert.equal(getName(jan2, plan), 'D1', 'Interval date-only originalStartDate should be parsed as local time');
}

// Interval: missing workout index returns null.
{
  const plan = makeIntervalPlan({
    intervalSchedule: [null, null, null],
  });
  const day = new Date('2025-01-02T12:00:00');
  assert.equal(getName(day, plan), null, 'Interval null entries should return null');
}

// Interval: intervalDays fallback uses plan.days length.
{
  const plan = makeIntervalPlan({
    intervalDays: undefined,
  });
  const day = new Date('2025-01-03T12:00:00');
  assert.equal(getName(day, plan), 'D2', 'Interval should fall back to plan.days length');
}

// Validation checks.
{
  const invalidPlan = WorkoutScheduleHelper.validatePlanSchedule(null);
  assert.equal(invalidPlan.isValid, false);

  const weeklyInvalid = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'weekly',
    weeklySchedule: [0, 1, 2],
  });
  assert.equal(weeklyInvalid.isValid, false);

  const intervalMissingSchedule = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'interval',
  });
  assert.equal(intervalMissingSchedule.isValid, false);

  const intervalInvalid = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'interval',
    intervalDays: 1,
    intervalSchedule: [0],
  });
  assert.equal(intervalInvalid.isValid, false);

  const intervalMismatch = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'interval',
    intervalDays: 3,
    intervalSchedule: [0, 1],
  });
  assert.equal(intervalMismatch.isValid, false);

  const weeklyValid = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'weekly',
    weeklySchedule: [0, 1, 2, 3, 4, 5, 6],
  });
  assert.equal(weeklyValid.isValid, true);

  const intervalValid = WorkoutScheduleHelper.validatePlanSchedule({
    days: makeDays(),
    scheduleType: 'interval',
    intervalDays: 3,
    intervalSchedule: [0, 1, 2],
  });
  assert.equal(intervalValid.isValid, true);
}

// Debug logging paths.
{
  withMutedConsole(() => {
    WorkoutScheduleHelper.debugSchedule(makeWeeklyPlan(), new Date('2025-01-06T12:00:00'));
    WorkoutScheduleHelper.debugSchedule(makeIntervalPlan(), new Date('2025-01-06T12:00:00'));
  });
}

console.log('✅ Schedule shift tests passed');
