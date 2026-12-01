import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import colors from "../theme";

const WORKOUT_HISTORY_KEY = "@workout_history";
const SCREEN_WIDTH = Dimensions.get("window").width;

// Week starts on Monday
function getWeekStart(d) {
  const date = new Date(d);
  const day = date.getDay();                   // 0=Sun ... 6=Sat
  const diff = (day === 0 ? -6 : 1) - day;     // shift to Monday
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}
function getWeekEnd(d) {
  const start = getWeekStart(d);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}
function isSameWeek(a, b) {
  return getWeekStart(a).getTime() === getWeekStart(b).getTime();
}
function fmtRange(start, end) {
  const s = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const e = end.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${s} – ${e}`;
}

export default function RestDaySummary() {
  const [stats, setStats] = useState({ workouts: 0, sets: 0, minutes: 0 });
  const today = new Date();
  const weekStart = getWeekStart(today);
  const weekEnd = getWeekEnd(today);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);
        if (!raw) return;

        const list = JSON.parse(raw);
        let workouts = 0;
        let sets = 0;
        let minutes = 0;

        for (const w of list) {
          // dates stored as "YYYY-MM-DD"
          const d = new Date((w.date || "").trim() + "T00:00:00");
          if (!isNaN(d) && isSameWeek(d, today)) {
            workouts += 1;
            minutes += Number(w.duration || 0);
            if (Array.isArray(w.exercises)) {
              for (const ex of w.exercises) {
                if (Array.isArray(ex.sets)) sets += ex.sets.length;
              }
            }
          }
        }
        setStats({ workouts, sets, minutes });
      } catch (e) {
        // silent fail
      }
    })();
  }, []);

  return (
    <View style={styles.summaryContainer}>
      {/* Header with achievement badge */}
      <View style={styles.headerSection}>
        <View style={styles.achievementBadge}>
          <Ionicons name="analytics-outline" size={20} color={colors.primary} />
          <Text style={styles.headerTitle}>Weekly Training Summary</Text>
        </View>
        <View style={styles.dateRange}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.rangeText}>{fmtRange(weekStart, weekEnd)}</Text>
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard 
          icon="fitness-outline" 
          label="Workouts" 
          value={stats.workouts}
        />
        <StatCard 
          icon="barbell-outline" 
          label="Total Sets" 
          value={stats.sets}
        />
        <StatCard 
          icon="time-outline" 
          label="Active Time" 
          value={stats.minutes}
          suffix="min"
        />
      </View>
    </View>
  );
}

function StatCard({ icon, label, value, suffix }) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {suffix && (
        <Text style={styles.statSuffix}>{suffix}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summaryContainer: {
    width: "100%",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  headerSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  achievementBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginLeft: 8,
    letterSpacing: 0.3,
  },
  dateRange: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rangeText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 100,
    justifyContent: "space-between",
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border + "40",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  statSuffix: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: "400",
    marginTop: 2,
    textAlign: "center",
  },
  motivationSection: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  motivationText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 20,
    letterSpacing: 0.1,
  },
});