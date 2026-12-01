import AsyncStorage from "@react-native-async-storage/async-storage";
import { WorkoutScheduleHelper, formatDate } from "./WorkoutScheduleHelper";

const SCHEDULE_HISTORY_KEY = "@schedule_history";
const WORKOUT_HISTORY_KEY = "@workout_history";

const normalizeDate = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatNormalizedDate = (value) => formatDate(normalizeDate(value));

const getTodayKey = () => formatNormalizedDate(new Date());

const getYesterdayKey = () => {
  const yesterday = normalizeDate(new Date());
  yesterday.setDate(yesterday.getDate() - 1);
  return formatDate(yesterday);
};

const compareDateKeys = (left, right) => {
  if (left === right) return 0;
  return left < right ? -1 : 1;
};

const clonePlanSnapshot = (plan) => {
  if (!plan) return null;

  return JSON.parse(JSON.stringify({
    id: plan.id,
    name: plan.name,
    days: Array.isArray(plan.days) ? plan.days : [],
    scheduleType: plan.scheduleType || "weekly",
    weeklySchedule: Array.isArray(plan.weeklySchedule) ? plan.weeklySchedule : null,
    intervalSchedule: Array.isArray(plan.intervalSchedule) ? plan.intervalSchedule : null,
    intervalDays: plan.intervalDays ?? null,
    startDate: plan.startDate ?? null,
    scheduleOffset: plan.scheduleOffset ?? 0,
    appliedScheduleOffset: plan.appliedScheduleOffset ?? 0,
    lastScheduleShiftAppliedAt: plan.lastScheduleShiftAppliedAt ?? null,
    scheduleShiftHistory: Array.isArray(plan.scheduleShiftHistory) ? plan.scheduleShiftHistory : [],
    originalStartDate: plan.originalStartDate ?? null,
    originalWeeklySchedule: Array.isArray(plan.originalWeeklySchedule)
      ? plan.originalWeeklySchedule
      : null,
  }));
};

const pickBootstrapStartKey = async (plan) => {
  const candidates = [getTodayKey()];

  if (plan?.startDate) {
    const startDate = new Date(plan.startDate);
    if (!isNaN(startDate.getTime())) {
      candidates.push(formatNormalizedDate(startDate));
    }
  }

  try {
    const workoutHistoryData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
    if (workoutHistoryData) {
      const workoutHistory = JSON.parse(workoutHistoryData);
      if (Array.isArray(workoutHistory) && workoutHistory.length > 0) {
        const sortedDates = workoutHistory
          .map((entry) => entry?.date)
          .filter((value) => typeof value === "string" && value.length === 10)
          .sort();

        if (sortedDates.length > 0) {
          candidates.push(sortedDates[0]);
        }
      }
    }
  } catch (error) {
    console.error("Failed to load workout history for schedule bootstrap:", error);
  }

  return candidates.sort()[0] || getTodayKey();
};

const sortEntries = (entries = []) =>
  [...entries].sort((a, b) => {
    const startCompare = compareDateKeys(a.startDate, b.startDate);
    if (startCompare !== 0) return startCompare;
    const endA = a.endDate || "9999-12-31";
    const endB = b.endDate || "9999-12-31";
    return compareDateKeys(endA, endB);
  });

const closePlanEntry = async (entries, plan) => {
  if (!plan?.id) return entries;

  const todayKey = getTodayKey();
  const yesterdayKey = getYesterdayKey();
  const nextEntries = [...entries];
  const openEntryIndex = nextEntries.findIndex((entry) => entry.planId === plan.id && !entry.endDate);

  if (openEntryIndex >= 0) {
    const openEntry = nextEntries[openEntryIndex];
    if (compareDateKeys(openEntry.startDate, todayKey) >= 0) {
      nextEntries.splice(openEntryIndex, 1);
      return sortEntries(nextEntries);
    }

    nextEntries[openEntryIndex] = {
      ...openEntry,
      endDate: yesterdayKey,
    };
    return sortEntries(nextEntries);
  }

  const bootstrapStartKey = await pickBootstrapStartKey(plan);
  if (compareDateKeys(bootstrapStartKey, yesterdayKey) > 0) {
    return sortEntries(nextEntries);
  }

  nextEntries.push({
    id: `${plan.id}-${bootstrapStartKey}-${yesterdayKey}`,
    planId: plan.id,
    startDate: bootstrapStartKey,
    endDate: yesterdayKey,
    snapshot: clonePlanSnapshot(plan),
  });

  return sortEntries(nextEntries);
};

const activatePlanEntry = (entries, plan) => {
  if (!plan?.id) return sortEntries(entries);

  const todayKey = getTodayKey();
  const nextEntries = entries.filter((entry) => !!entry.endDate);

  nextEntries.push({
    id: `${plan.id}-${todayKey}-active`,
    planId: plan.id,
    startDate: todayKey,
    endDate: null,
    snapshot: clonePlanSnapshot(plan),
  });

  return sortEntries(nextEntries);
};

const scheduleFingerprint = (plan) => JSON.stringify({
  days: Array.isArray(plan?.days) ? plan.days : [],
  scheduleType: plan?.scheduleType || "weekly",
  weeklySchedule: Array.isArray(plan?.weeklySchedule) ? plan.weeklySchedule : [],
  intervalSchedule: Array.isArray(plan?.intervalSchedule) ? plan.intervalSchedule : [],
  intervalDays: plan?.intervalDays ?? null,
  startDate: plan?.startDate ?? null,
  scheduleOffset: plan?.scheduleOffset ?? 0,
  appliedScheduleOffset: plan?.appliedScheduleOffset ?? 0,
  lastScheduleShiftAppliedAt: plan?.lastScheduleShiftAppliedAt ?? null,
  scheduleShiftHistory: Array.isArray(plan?.scheduleShiftHistory) ? plan.scheduleShiftHistory : [],
  originalStartDate: plan?.originalStartDate ?? null,
  originalWeeklySchedule: Array.isArray(plan?.originalWeeklySchedule) ? plan.originalWeeklySchedule : [],
});

export const didPlanScheduleChange = (previousPlan, nextPlan) =>
  scheduleFingerprint(previousPlan) !== scheduleFingerprint(nextPlan);

export const loadScheduleHistory = async () => {
  try {
    const raw = await AsyncStorage.getItem(SCHEDULE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sortEntries(parsed) : [];
  } catch (error) {
    console.error("Failed to load schedule history:", error);
    return [];
  }
};

export const saveScheduleHistory = async (entries) => {
  await AsyncStorage.setItem(SCHEDULE_HISTORY_KEY, JSON.stringify(sortEntries(entries)));
};

export const recordPlanSelectionChange = async (previousPlan, nextPlan) => {
  let entries = await loadScheduleHistory();

  if (previousPlan) {
    entries = await closePlanEntry(entries, previousPlan);
  }

  if (nextPlan) {
    entries = activatePlanEntry(entries, nextPlan);
  }

  await saveScheduleHistory(entries);
  return entries;
};

export const recordActivePlanMutation = async (previousPlan, nextPlan) => {
  if (!previousPlan?.id || !nextPlan?.id || previousPlan.id !== nextPlan.id) {
    return loadScheduleHistory();
  }

  if (!didPlanScheduleChange(previousPlan, nextPlan)) {
    return loadScheduleHistory();
  }

  let entries = await loadScheduleHistory();
  entries = await closePlanEntry(entries, previousPlan);
  entries = activatePlanEntry(entries, nextPlan);
  await saveScheduleHistory(entries);
  return entries;
};

export const getScheduledWorkoutForDateWithHistory = (date, currentPlan, scheduleHistory = []) => {
  const targetKey = formatNormalizedDate(date);
  const todayKey = getTodayKey();

  if (compareDateKeys(targetKey, todayKey) >= 0) {
    return currentPlan ? WorkoutScheduleHelper.getScheduledWorkoutForDate(date, currentPlan) : null;
  }

  const matchingEntry = sortEntries(scheduleHistory)
    .find((entry) =>
      compareDateKeys(entry.startDate, targetKey) <= 0 &&
      (!entry.endDate || compareDateKeys(targetKey, entry.endDate) <= 0)
    );

  if (matchingEntry?.snapshot) {
    return WorkoutScheduleHelper.getScheduledWorkoutForDate(date, matchingEntry.snapshot);
  }

  return currentPlan ? WorkoutScheduleHelper.getScheduledWorkoutForDate(date, currentPlan) : null;
};
