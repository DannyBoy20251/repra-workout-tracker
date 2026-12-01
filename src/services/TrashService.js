// src/services/TrashService.js
import AsyncStorage from "@react-native-async-storage/async-storage";

const DELETED_PLANS_KEY = "@deleted_plans";
const DELETED_WORKOUTS_KEY = "@deleted_workouts";
const PLANS_KEY = "@workout_plans";
const CURRENT_PLAN_KEY = "@current_plan_id";
const WORKOUT_HISTORY_KEY = "@workout_history";

// 30 days in milliseconds
const TRASH_RETENTION_DAYS = 30;
const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export class TrashService {
  // Delete a plan (move to trash)
  static async deletePlan(plan) {
    try {
      const deletedItem = {
        id: plan.id,
        data: plan,
        deletedAt: new Date().toISOString(),
        type: "plan",
        name: plan.name,
      };

      // Get existing deleted plans
      const existingTrash = await AsyncStorage.getItem(DELETED_PLANS_KEY);
      const deletedPlans = existingTrash ? JSON.parse(existingTrash) : [];

      // Add to trash
      deletedPlans.push(deletedItem);
      await AsyncStorage.setItem(DELETED_PLANS_KEY, JSON.stringify(deletedPlans));

      // Remove from active plans
      const activePlansData = await AsyncStorage.getItem(PLANS_KEY);
      if (activePlansData) {
        const activePlans = JSON.parse(activePlansData);
        const updatedPlans = activePlans.filter(p => p.id !== plan.id);
        await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(updatedPlans));
      }

      // Clear current plan if it's the deleted one
      const currentPlanId = await AsyncStorage.getItem(CURRENT_PLAN_KEY);
      if (currentPlanId === plan.id) {
        await AsyncStorage.removeItem(CURRENT_PLAN_KEY);
      }

      return true;
    } catch (error) {
      console.error("Error deleting plan:", error);
      return false;
    }
  }

  // Delete a workout (move to trash)
  static async deleteWorkout(workout) {
    try {
      const deletedItem = {
        id: workout.id,
        data: workout,
        deletedAt: new Date().toISOString(),
        type: "workout",
        name: `${workout.workoutName} - ${new Date(workout.date + "T00:00:00").toLocaleDateString()}`,
      };

      // Get existing deleted workouts
      const existingTrash = await AsyncStorage.getItem(DELETED_WORKOUTS_KEY);
      const deletedWorkouts = existingTrash ? JSON.parse(existingTrash) : [];

      // Add to trash
      deletedWorkouts.push(deletedItem);
      await AsyncStorage.setItem(DELETED_WORKOUTS_KEY, JSON.stringify(deletedWorkouts));

      // Remove from active history
      const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      if (historyData) {
        const history = JSON.parse(historyData);
        const updatedHistory = history.filter(w => w.id !== workout.id);
        await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(updatedHistory));
      }

      return true;
    } catch (error) {
      console.error("Error deleting workout:", error);
      return false;
    }
  }

  // Get all deleted items
  static async getAllDeletedItems() {
    try {
      const [deletedPlansData, deletedWorkoutsData] = await Promise.all([
        AsyncStorage.getItem(DELETED_PLANS_KEY),
        AsyncStorage.getItem(DELETED_WORKOUTS_KEY),
      ]);

      const deletedPlans = deletedPlansData ? JSON.parse(deletedPlansData) : [];
      const deletedWorkouts = deletedWorkoutsData ? JSON.parse(deletedWorkoutsData) : [];

      // Clean up expired items automatically
      await this.cleanupExpiredItems();

      return {
        plans: deletedPlans.filter(item => !this.isExpired(item)),
        workouts: deletedWorkouts.filter(item => !this.isExpired(item)),
      };
    } catch (error) {
      console.error("Error getting deleted items:", error);
      return { plans: [], workouts: [] };
    }
  }

  // Restore a plan
  static async restorePlan(deletedPlanId) {
    try {
      const deletedPlansData = await AsyncStorage.getItem(DELETED_PLANS_KEY);
      if (!deletedPlansData) return false;

      const deletedPlans = JSON.parse(deletedPlansData);
      const planToRestore = deletedPlans.find(p => p.id === deletedPlanId);
      
      if (!planToRestore) return false;

      // Add back to active plans
      const activePlansData = await AsyncStorage.getItem(PLANS_KEY);
      const activePlans = activePlansData ? JSON.parse(activePlansData) : [];
      activePlans.push(planToRestore.data);
      await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(activePlans));

      // Remove from trash
      const updatedDeletedPlans = deletedPlans.filter(p => p.id !== deletedPlanId);
      await AsyncStorage.setItem(DELETED_PLANS_KEY, JSON.stringify(updatedDeletedPlans));

      return true;
    } catch (error) {
      console.error("Error restoring plan:", error);
      return false;
    }
  }

  // Restore a workout
  static async restoreWorkout(deletedWorkoutId) {
    try {
      const deletedWorkoutsData = await AsyncStorage.getItem(DELETED_WORKOUTS_KEY);
      if (!deletedWorkoutsData) return false;

      const deletedWorkouts = JSON.parse(deletedWorkoutsData);
      const workoutToRestore = deletedWorkouts.find(w => w.id === deletedWorkoutId);
      
      if (!workoutToRestore) return false;

      // Add back to history
      const historyData = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
      const history = historyData ? JSON.parse(historyData) : [];
      history.push(workoutToRestore.data);
      
      // Sort by date
      history.sort((a, b) => new Date(b.date + "T00:00:00") - new Date(a.date + "T00:00:00"));
      await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(history));

      // Remove from trash
      const updatedDeletedWorkouts = deletedWorkouts.filter(w => w.id !== deletedWorkoutId);
      await AsyncStorage.setItem(DELETED_WORKOUTS_KEY, JSON.stringify(updatedDeletedWorkouts));

      return true;
    } catch (error) {
      console.error("Error restoring workout:", error);
      return false;
    }
  }

  // Permanently delete a plan
  static async permanentlyDeletePlan(deletedPlanId) {
    try {
      const deletedPlansData = await AsyncStorage.getItem(DELETED_PLANS_KEY);
      if (!deletedPlansData) return false;

      const deletedPlans = JSON.parse(deletedPlansData);
      const updatedDeletedPlans = deletedPlans.filter(p => p.id !== deletedPlanId);
      await AsyncStorage.setItem(DELETED_PLANS_KEY, JSON.stringify(updatedDeletedPlans));

      return true;
    } catch (error) {
      console.error("Error permanently deleting plan:", error);
      return false;
    }
  }

  // Permanently delete a workout
  static async permanentlyDeleteWorkout(deletedWorkoutId) {
    try {
      const deletedWorkoutsData = await AsyncStorage.getItem(DELETED_WORKOUTS_KEY);
      if (!deletedWorkoutsData) return false;

      const deletedWorkouts = JSON.parse(deletedWorkoutsData);
      const updatedDeletedWorkouts = deletedWorkouts.filter(w => w.id !== deletedWorkoutId);
      await AsyncStorage.setItem(DELETED_WORKOUTS_KEY, JSON.stringify(updatedDeletedWorkouts));

      return true;
    } catch (error) {
      console.error("Error permanently deleting workout:", error);
      return false;
    }
  }

  // Clear all trash
  static async clearAllTrash() {
    try {
      await Promise.all([
        AsyncStorage.removeItem(DELETED_PLANS_KEY),
        AsyncStorage.removeItem(DELETED_WORKOUTS_KEY),
      ]);
      return true;
    } catch (error) {
      console.error("Error clearing trash:", error);
      return false;
    }
  }

  // Check if item is expired
  static isExpired(deletedItem) {
    const deletedAt = new Date(deletedItem.deletedAt);
    const now = new Date();
    return (now - deletedAt) > TRASH_RETENTION_MS;
  }

  // Get days remaining until permanent deletion
  static getDaysRemaining(deletedItem) {
    const deletedAt = new Date(deletedItem.deletedAt);
    const expiryDate = new Date(deletedAt.getTime() + TRASH_RETENTION_MS);
    const now = new Date();
    const msRemaining = expiryDate - now;
    const daysRemaining = Math.ceil(msRemaining / (24 * 60 * 60 * 1000));
    return Math.max(0, daysRemaining);
  }

  // Clean up expired items automatically
  static async cleanupExpiredItems() {
    try {
      // Clean up expired plans
      const deletedPlansData = await AsyncStorage.getItem(DELETED_PLANS_KEY);
      if (deletedPlansData) {
        const deletedPlans = JSON.parse(deletedPlansData);
        const validPlans = deletedPlans.filter(item => !this.isExpired(item));
        if (validPlans.length !== deletedPlans.length) {
          await AsyncStorage.setItem(DELETED_PLANS_KEY, JSON.stringify(validPlans));
        }
      }

      // Clean up expired workouts
      const deletedWorkoutsData = await AsyncStorage.getItem(DELETED_WORKOUTS_KEY);
      if (deletedWorkoutsData) {
        const deletedWorkouts = JSON.parse(deletedWorkoutsData);
        const validWorkouts = deletedWorkouts.filter(item => !this.isExpired(item));
        if (validWorkouts.length !== deletedWorkouts.length) {
          await AsyncStorage.setItem(DELETED_WORKOUTS_KEY, JSON.stringify(validWorkouts));
        }
      }

      return true;
    } catch (error) {
      console.error("Error cleaning up expired items:", error);
      return false;
    }
  }

  // Get trash count for display
  static async getTrashCount() {
    try {
      const deletedItems = await this.getAllDeletedItems();
      return {
        plans: deletedItems.plans.length,
        workouts: deletedItems.workouts.length,
        total: deletedItems.plans.length + deletedItems.workouts.length,
      };
    } catch (error) {
      console.error("Error getting trash count:", error);
      return { plans: 0, workouts: 0, total: 0 };
    }
  }
}