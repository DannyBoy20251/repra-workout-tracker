// src/components/GlobalTimerBanner.js - REDESIGNED WITH PROPER BUTTON HIERARCHY
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTimer } from '../contexts/TimerContext';
import { useSettings } from '../contexts/SettingsContext';
import { useTheme } from '../contexts/ThemeContext';
import * as Animatable from 'react-native-animatable';

export default function GlobalTimerBanner() {
  const { colors } = useTheme();
  const {
    isRestTimerActive,
    restTimer,
    formatTime,
    stopRestTimer,
    adjustRestTimer,
    isWorkoutStarted,
    workoutElapsedTime,
    isWorkoutPaused,
    formatWorkoutTime,
    pauseWorkout,
    resumeWorkout,
    stopWorkout,
  } = useTimer();

  const { shouldTrackWorkoutTime } = useSettings();

  // Determine what timers are active
  const hasRestTimer = isRestTimerActive;
  const hasWorkoutTimer = shouldTrackWorkoutTime() && isWorkoutStarted;
  
  // Don't show banner if no timers are active
  if (!hasRestTimer && !hasWorkoutTimer) return null;

  const handleStopWorkout = () => {
    Alert.alert(
      "Stop Workout Timer?",
      "This will stop tracking your workout time. You can restart it anytime.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Stop", style: "destructive", onPress: stopWorkout },
      ]
    );
  };

  const styles = makeStyles(colors);

  return (
    <Animatable.View
      animation="slideInDown"
      duration={300}
      style={styles.container}
    >
      <View style={styles.bannerWrapper}>
        <LinearGradient
          colors={colors.gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.banner}
        >
          <View style={styles.innerBorder}>
            
            {/* SCENARIO 1: Only Rest Timer */}
            {hasRestTimer && !hasWorkoutTimer && (
              <View style={styles.singleTimerLayout}>
                <View style={styles.iconChip}>
                  <View style={styles.restIcon}>
                    <Ionicons name="hourglass-outline" size={20} color="white" />
                  </View>
                </View>
                
                <View style={styles.timerInfo}>
                  <Text style={styles.label}>Rest Timer</Text>
                  <Text style={styles.time}>{formatTime(restTimer)}</Text>
                </View>
                
                <View style={styles.controls}>
                  <TouchableOpacity 
                    style={styles.adjustBtn} 
                    onPress={() => adjustRestTimer(-30)}
                  >
                    <Text style={styles.adjustText}>-30s</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.adjustBtn} 
                    onPress={() => adjustRestTimer(30)}
                  >
                    <Text style={styles.adjustText}>+30s</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.stopBtn} 
                    onPress={stopRestTimer}
                  >
                    <Ionicons name="close" size={16} color="white" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* SCENARIO 2: Only Workout Timer - REDESIGNED HIERARCHY */}
            {!hasRestTimer && hasWorkoutTimer && (
              <View style={styles.singleTimerLayout}>
                <View style={styles.iconChip}>
                  <View style={styles.workoutIcon}>
                    <Ionicons name="fitness-outline" size={20} color="white" />
                    {isWorkoutPaused && (
                      <View style={styles.pauseBadge}>
                        <Ionicons name="pause" size={10} color={colors.warning} />
                      </View>
                    )}
                  </View>
                </View>
                
                <View style={styles.timerInfo}>
                  <Text style={styles.label}>
                    {isWorkoutPaused ? 'Workout (Paused)' : 'Workout Timer'}
                  </Text>
                  <Text style={styles.time}>{formatWorkoutTime(workoutElapsedTime)}</Text>
                </View>
                
                <View style={styles.controls}>
                  {/* PRIMARY ACTION: Large Pause/Resume Button */}
                  <TouchableOpacity 
                    style={styles.primaryWorkoutBtn} 
                    onPress={isWorkoutPaused ? resumeWorkout : pauseWorkout}
                  >
                    <Ionicons name={isWorkoutPaused ? "play" : "pause"} size={18} color="white" />
                    <Text style={styles.primaryBtnText}>
                      {isWorkoutPaused ? 'Resume' : 'Pause'}
                    </Text>
                  </TouchableOpacity>
                  
                  {/* SECONDARY ACTION: Small Stop Button */}
                  <TouchableOpacity 
                    style={styles.secondaryStopBtn} 
                    onPress={handleStopWorkout}
                  >
                    <Ionicons name="stop" size={12} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* SCENARIO 3: Both Timers - REDESIGNED DUAL LAYOUT */}
            {hasRestTimer && hasWorkoutTimer && (
              <View style={styles.dualTimerLayout}>
                {/* Rest Timer Side */}
                <View style={styles.leftTimer}>
                  <View style={styles.smallIconChip}>
                    <View style={styles.smallRestIcon}>
                      <Ionicons name="hourglass-outline" size={14} color="white" />
                    </View>
                  </View>
                  <View style={styles.smallInfo}>
                    <Text style={styles.smallLabel}>Rest</Text>
                    <Text style={styles.smallTime}>{formatTime(restTimer)}</Text>
                  </View>
                  <View style={styles.smallControls}>
                    <TouchableOpacity 
                      style={styles.smallBtn} 
                      onPress={() => adjustRestTimer(-30)}
                    >
                      <Ionicons name="remove" size={10} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.smallBtn} 
                      onPress={() => adjustRestTimer(30)}
                    >
                      <Ionicons name="add" size={10} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.smallStopBtn} 
                      onPress={stopRestTimer}
                    >
                      <Ionicons name="close" size={12} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Professional Divider */}
                <View style={styles.professionalDivider} />

                {/* Workout Timer Side - REDESIGNED HIERARCHY */}
                <View style={styles.rightTimer}>
                  <View style={styles.smallIconChip}>
                    <View style={styles.smallWorkoutIcon}>
                      <Ionicons name="fitness-outline" size={14} color="white" />
                      {isWorkoutPaused && (
                        <View style={styles.smallPauseBadge}>
                          <Ionicons name="pause" size={8} color={colors.warning} />
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.smallInfo}>
                    <Text style={styles.smallLabel}>
                      {isWorkoutPaused ? 'Paused' : 'Workout'}
                    </Text>
                    <Text style={styles.smallTime}>{formatWorkoutTime(workoutElapsedTime)}</Text>
                  </View>
                  
                  {/* PRIMARY: Pause/Resume Button */}
                  <TouchableOpacity 
                    style={styles.primarySmallBtn} 
                    onPress={isWorkoutPaused ? resumeWorkout : pauseWorkout}
                  >
                    <Ionicons name={isWorkoutPaused ? "play" : "pause"} size={12} color="white" />
                  </TouchableOpacity>
                  
                  {/* SECONDARY: Small Stop Button */}
                  <TouchableOpacity 
                    style={styles.verySmallStopBtn} 
                    onPress={handleStopWorkout}
                  >
                    <Ionicons name="stop" size={10} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

          </View>
        </LinearGradient>
      </View>
    </Animatable.View>
  );
}

// Chip/button backgrounds are rgba overlays since they always sit on the red gradient.
// Using rgba instead of opaque hex values gives a premium glass-like quality on any gradient.
const CHIP_BG = 'rgba(0,0,0,0.28)';
const CHIP_BORDER = 'rgba(255,255,255,0.18)';
const CHIP_BORDER_STRONG = 'rgba(255,255,255,0.26)';
const TEXT_ON_GRADIENT_MUTED = 'rgba(255,255,255,0.7)';

const makeStyles = (colors) => StyleSheet.create({
  container: {
    zIndex: 1000,
  },

  bannerWrapper: {},

  banner: {
    minHeight: 72,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 12,
    position: 'relative',
  },

  innerBorder: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.15)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
    position: 'relative',
  },

  singleTimerLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  iconChip: {},

  restIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CHIP_BG,
    borderWidth: 1.5,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  workoutIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CHIP_BG,
    borderWidth: 1.5,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  pauseBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.warning,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },

  timerInfo: {
    flex: 1,
  },

  label: {
    color: TEXT_ON_GRADIENT_MUTED,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
    letterSpacing: 0.3,
  },

  time: {
    color: 'white',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.8,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  adjustBtn: {
    backgroundColor: CHIP_BG,
    borderWidth: 1.5,
    borderColor: CHIP_BORDER,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minWidth: 55,
    alignItems: 'center',
  },

  adjustText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  stopBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CHIP_BG,
    borderWidth: 1.5,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  primaryWorkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CHIP_BG,
    borderWidth: 2,
    borderColor: CHIP_BORDER_STRONG,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },

  primaryBtnText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  secondaryStopBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.7,
  },

  dualTimerLayout: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  leftTimer: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  professionalDivider: {
    width: 1,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 14,
    borderRadius: 1,
  },

  rightTimer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  smallIconChip: {},

  smallRestIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CHIP_BG,
    borderWidth: 1,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  smallWorkoutIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CHIP_BG,
    borderWidth: 1,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  smallPauseBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.warning,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  smallInfo: {
    flex: 1,
    minWidth: 50,
  },

  smallLabel: {
    color: TEXT_ON_GRADIENT_MUTED,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 1,
    letterSpacing: 0.2,
  },

  smallTime: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },

  smallControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  smallBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: CHIP_BG,
    borderWidth: 1,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  smallStopBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: CHIP_BG,
    borderWidth: 1,
    borderColor: CHIP_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  primarySmallBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: CHIP_BG,
    borderWidth: 1.5,
    borderColor: CHIP_BORDER_STRONG,
    justifyContent: 'center',
    alignItems: 'center',
  },

  verySmallStopBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.6,
  },
});