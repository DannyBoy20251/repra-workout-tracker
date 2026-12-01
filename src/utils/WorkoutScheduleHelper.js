// src/utils/WorkoutScheduleHelper.js
// Centralized workout schedule logic to ensure consistency across all screens

// Exported formatter so other modules can safely import without relying on static class shape
export const formatDate = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeDate = (d) => {
  const nd = new Date(d);
  nd.setHours(0, 0, 0, 0);
  return nd;
};

const schedulesMatch = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

const parseShiftDate = (value) => {
  if (!value) return null;
  if (typeof value === 'string' && value.length === 10) {
    return new Date(`${value}T00:00:00`);
  }
  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) return null;
  return parsed;
};

const getShiftHistory = (plan) => {
  if (!plan || !Array.isArray(plan.scheduleShiftHistory)) {
    return [];
  }
  return plan.scheduleShiftHistory
    .map((entry) => {
      const dateValue = entry?.date ?? entry?.appliedAt ?? entry?.timestamp ?? entry?.at;
      const parsedDate = parseShiftDate(dateValue);
      const offset = Number(entry?.offset ?? entry?.delta ?? 0) || 0;
      if (!parsedDate || offset === 0) return null;
      return { date: normalizeDate(parsedDate), offset };
    })
    .filter(Boolean);
};

const getEffectiveOffsetForDate = (plan, targetDate) => {
  const normalizedTarget = normalizeDate(targetDate);
  const shiftHistory = getShiftHistory(plan);
  let appliedOffset = 0;

  if (shiftHistory.length > 0) {
    shiftHistory.forEach((shift) => {
      if (normalizedTarget >= shift.date) {
        appliedOffset += shift.offset;
      }
    });
  } else if (plan?.lastScheduleShiftAppliedAt) {
    const shiftAppliedDate = normalizeDate(new Date(plan.lastScheduleShiftAppliedAt));
    if (normalizedTarget >= shiftAppliedDate) {
      appliedOffset = Number(plan.appliedScheduleOffset ?? 0) || 0;
    }
  }

  const pendingOffset = Number(plan?.scheduleOffset ?? 0) || 0;
  if (pendingOffset !== 0) {
    const pendingStart = normalizeDate(new Date());
    if (normalizedTarget >= pendingStart) {
      appliedOffset += pendingOffset;
    }
  }

  return appliedOffset;
};

export class WorkoutScheduleHelper {
  /**
   * Get the scheduled workout for a specific date
   * This is the single source of truth for workout scheduling
   */
  static getScheduledWorkoutForDate(date, plan) {
    if (!plan || !plan.days || !Array.isArray(plan.days)) {
      console.log('❌ Invalid plan structure');
      return null;
    }

    const scheduleType = plan.scheduleType || "weekly";

    if (scheduleType === "weekly") {
      return this.getWeeklyScheduledWorkout(date, plan);
    } else if (scheduleType === "interval") {
      return this.getIntervalScheduledWorkout(date, plan);
    }

    return null;
  }

  /**
   * Get workout for weekly schedule
   */
  static getWeeklyScheduledWorkout(date, plan) {
    if (!plan.weeklySchedule || !Array.isArray(plan.weeklySchedule)) {
      console.log('❌ Weekly plan missing weeklySchedule array');
      return null;
    }

    // Convert JavaScript day (0=Sunday, 1=Monday, ..., 6=Saturday)
    // to plan day index (0=Monday, 1=Tuesday, ..., 6=Sunday)
    const offsetToApply = getEffectiveOffsetForDate(plan, date);
    const weeklySchedule = plan.weeklySchedule;
    const originalWeeklySchedule = plan.originalWeeklySchedule;
    const scheduleToUse =
      Array.isArray(originalWeeklySchedule) &&
      schedulesMatch(weeklySchedule, originalWeeklySchedule)
        ? originalWeeklySchedule
        : weeklySchedule;

    const jsDay = date.getDay();
    const plansDayIndex = jsDay === 0 ? 6 : jsDay - 1; // Sunday (0) -> 6, Mon-Sat (1-6) -> 0-5
    const normalizedOffset = ((offsetToApply % 7) + 7) % 7;
    const shiftedIndex = (plansDayIndex - normalizedOffset + 7) % 7;

    const paddedSchedule = [...scheduleToUse];
    while (paddedSchedule.length < 7) {
      paddedSchedule.push(null);
    }

    const workoutIndex = paddedSchedule[shiftedIndex];

    if (workoutIndex !== null && workoutIndex !== undefined && plan.days[workoutIndex]) {
      return {
        ...plan.days[workoutIndex],
        workoutIndex, // Include the index for consistency
        scheduleType: 'weekly',
        scheduledDay: shiftedIndex
      };
    }

    return null;
  }

  /**
   * Get workout for interval schedule
   */
  static getIntervalScheduledWorkout(date, plan) {
    if (!plan.intervalSchedule || !Array.isArray(plan.intervalSchedule)) {
      console.log('❌ Interval plan missing intervalSchedule array');
      return null;
    }

    // Use plan's start date, fallback to today if not set or invalid
    let planStartDate = parseShiftDate(plan.startDate) || new Date();
    if (isNaN(planStartDate.getTime())) {
      planStartDate = new Date();
    }

    const targetDate = normalizeDate(date);
    const originalStart = plan.originalStartDate || plan.startDate;
    const parsedOriginalStart = parseShiftDate(originalStart) || planStartDate;
    let referenceDate = normalizeDate(parsedOriginalStart);
    if (isNaN(referenceDate.getTime())) {
      referenceDate = normalizeDate(planStartDate);
    }
    const offsetToApply = getEffectiveOffsetForDate(plan, date);

    // Apply the offset to the reference date
    if (offsetToApply !== 0) {
      referenceDate.setDate(referenceDate.getDate() + offsetToApply);
    }

    // Calculate days difference
    const daysDifference = Math.floor(
      (targetDate - referenceDate) / (1000 * 60 * 60 * 24)
    );

    // Only show workouts for dates on or after the plan start date
    if (daysDifference < 0) {
      return null;
    }

    const intervalLength = plan.intervalDays || Math.max(2, plan.days.length);
    const intervalDayIndex = daysDifference % intervalLength;
    const workoutIndex = plan.intervalSchedule[intervalDayIndex];

    if (workoutIndex !== null && workoutIndex !== undefined && plan.days[workoutIndex]) {
      return {
        ...plan.days[workoutIndex],
        workoutIndex, // Include the index for consistency
        scheduleType: 'interval',
        scheduledDay: intervalDayIndex,
        daysDifference
      };
    }

    return null;
  }

  /**
   * Get today's workout for the current plan
   */
  static getTodaysWorkout(plan) {
    if (!plan) return null;
    const today = new Date();
    return this.getScheduledWorkoutForDate(today, plan);
  }

  /**
   * Get the workout legend with consistent colors
   * Returns array of { name, color, index, isScheduled }
   */
  static getWorkoutLegend(plan, currentDate = new Date()) {
    if (!plan || !plan.days) return [];

    const legend = plan.days.map((day, index) => ({
      name: day.dayName,
      color: day.color,
      index: index,
      isScheduled: false, // Will be updated below
    }));

    // Track scheduled workouts in the order they appear in the plan schedule
    const scheduledIndexes = new Set();
    const orderedIndexes = [];

    if (plan.scheduleType === 'interval' && Array.isArray(plan.intervalSchedule)) {
      plan.intervalSchedule.forEach((workoutIndex) => {
        if (workoutIndex !== null && workoutIndex !== undefined) {
          scheduledIndexes.add(workoutIndex);
          if (!orderedIndexes.includes(workoutIndex)) {
            orderedIndexes.push(workoutIndex);
          }
        }
      });
    } else if (Array.isArray(plan.weeklySchedule)) {
      const paddedSchedule = [...plan.weeklySchedule];
      while (paddedSchedule.length < 7) {
        paddedSchedule.push(null);
      }
      paddedSchedule.forEach((workoutIndex) => {
        if (workoutIndex !== null && workoutIndex !== undefined) {
          scheduledIndexes.add(workoutIndex);
          if (!orderedIndexes.includes(workoutIndex)) {
            orderedIndexes.push(workoutIndex);
          }
        }
      });
    }

    // Order legend by schedule order, then append the rest
    const orderedLegend = [
      ...orderedIndexes.map((index) => legend.find((item) => item.index === index)),
      ...legend.filter((item) => !orderedIndexes.includes(item.index)),
    ].filter(Boolean);

    return orderedLegend.map((item) => ({
      ...item,
      isScheduled: scheduledIndexes.has(item.index),
    }));
  }

  /**
   * Validate plan schedule configuration
   */
  static validatePlanSchedule(plan) {
    if (!plan || !plan.days || !Array.isArray(plan.days)) {
      return { isValid: false, error: 'Invalid plan structure' };
    }

    const scheduleType = plan.scheduleType || "weekly";

    if (scheduleType === "weekly") {
      if (!plan.weeklySchedule || !Array.isArray(plan.weeklySchedule) || plan.weeklySchedule.length !== 7) {
        return { isValid: false, error: 'Weekly schedule must be an array of 7 elements' };
      }
    } else if (scheduleType === "interval") {
      if (!plan.intervalSchedule || !Array.isArray(plan.intervalSchedule)) {
        return { isValid: false, error: 'Interval schedule must be an array' };
      }
      if (!plan.intervalDays || plan.intervalDays < 2) {
        return { isValid: false, error: 'Interval days must be at least 2' };
      }
      if (plan.intervalSchedule.length !== plan.intervalDays) {
        return { isValid: false, error: 'Interval schedule length must match interval days' };
      }
    }

    return { isValid: true };
  }

  /**
   * Get the day names for display
   */
  static getDayNames() {
    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  }

  /**
   * Format date for consistent storage/retrieval
   */
  static formatDate(date) {
    return formatDate(date);
  }

  /**
   * Debug function to log schedule information
   */
  static debugSchedule(plan, date = new Date()) {
    console.log('=== SCHEDULE DEBUG ===');
    console.log('Plan:', plan.name);
    console.log('Schedule Type:', plan.scheduleType);
    console.log('Date:', date.toDateString());
    
    if (plan.scheduleType === 'weekly') {
      console.log('Weekly Schedule:', plan.weeklySchedule);
      const jsDay = date.getDay();
      const plansDayIndex = jsDay === 0 ? 6 : jsDay - 1;
      console.log(`JS Day: ${jsDay}, Plans Day Index: ${plansDayIndex}`);
      console.log('Workout Index:', plan.weeklySchedule[plansDayIndex]);
    } else if (plan.scheduleType === 'interval') {
      console.log('Interval Schedule:', plan.intervalSchedule);
      console.log('Interval Days:', plan.intervalDays);
      console.log('Start Date:', plan.startDate);
      
      const planStartDate = new Date(plan.startDate || Date.now());
      const daysDiff = Math.floor((date - planStartDate) / (1000 * 60 * 60 * 24));
      const intervalIndex = daysDiff % plan.intervalDays;
      console.log(`Days Difference: ${daysDiff}, Interval Index: ${intervalIndex}`);
      console.log('Workout Index:', plan.intervalSchedule[intervalIndex]);
    }
    
    const scheduledWorkout = this.getScheduledWorkoutForDate(date, plan);
    console.log('Scheduled Workout:', scheduledWorkout?.dayName || 'None');
    console.log('=====================');
  }
}
