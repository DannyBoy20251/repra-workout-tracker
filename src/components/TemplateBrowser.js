// src/components/TemplateBrowser.js
// Template browser for discovering and importing pre-made workout programs

import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../contexts/ThemeContext';
import workoutTemplates from '../data/workoutTemplates';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const TemplateBrowser = ({ visible, onClose, onSelectTemplate }) => {
  const { colors: currentColors, typography, isDark } = useTheme();

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Animate modal entrance
  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      setShowPreview(false);
      setPreviewTemplate(null);
        Animated.parallel([
          Animated.timing(slideAnim, {
            toValue: SCREEN_HEIGHT,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
    }
  }, [visible]);

  const filters = ['All', 'Beginner', 'Strength', 'Hypertrophy'];
  const templates = Array.isArray(workoutTemplates)
    ? workoutTemplates.filter((template) => template && typeof template === 'object')
    : [];

  const filteredTemplates = useMemo(() => {
    if (!Array.isArray(templates)) return [];
    if (selectedFilter === 'All') return templates;
    return templates.filter((template) => template.goal === selectedFilter);
  }, [selectedFilter, templates]);

  const handleFilterPress = (filter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedFilter(filter);
  };

  const handleTemplatePress = (template) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPreviewTemplate(template);
    setShowPreview(true);
  };

  const handleUseTemplate = () => {
    if (!previewTemplate) return;
    const templateToUse = previewTemplate;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowPreview(false);
    setPreviewTemplate(null);
    onClose?.();
    setTimeout(() => {
      onSelectTemplate?.(templateToUse);
    }, 0);
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose?.();
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Beginner':
        return currentColors.success;
      case 'Intermediate':
        return currentColors.warning;
      case 'Advanced':
        return currentColors.error;
      default:
        return currentColors.textSecondary;
    }
  };

  const getSafeGradient = (preferred) => {
    if (Array.isArray(preferred)) return preferred;
    if (Array.isArray(currentColors?.gradients?.primary)) return currentColors.gradients.primary;
    return [currentColors.primary, currentColors.primaryDark || currentColors.primary];
  };

  const getGradientForTemplate = (template) => {
    if (template.goal === 'Strength') return getSafeGradient(currentColors?.gradients?.primary);
    if (template.goal === 'Hypertrophy') return getSafeGradient(currentColors?.gradients?.neutral);
    if (template.goal === 'Beginner') return getSafeGradient(currentColors?.gradients?.success);
    return getSafeGradient(currentColors?.gradients?.primary);
  };

  const renderTemplateCard = (template) => {
    if (!template) return null;
    const days = Array.isArray(template.days) ? template.days : [];
    const dayNames = days.map((day) => day?.dayName).filter(Boolean);
    const visibleDays = Array.isArray(dayNames) ? dayNames.slice(0, 3) : [];
    const extraDays = dayNames.length - visibleDays.length;

    return (
      <TouchableOpacity
        key={template.id}
        onPress={() => handleTemplatePress(template)}
        activeOpacity={0.9}
      >
        <View style={[styles.templateCard, { backgroundColor: currentColors.card, borderColor: currentColors.border }]}
        >
          <LinearGradient
            colors={getGradientForTemplate(template)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.cardAccent}
          />

          <View style={styles.cardBody}>
            <View style={styles.cardTopRow}>
              <Text style={[styles.templateName, { color: currentColors.text }, typography.titleLarge]}>
                {template.name}
              </Text>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, { backgroundColor: currentColors.selectedBackground }]}
                >
                  <Text style={[styles.badgeText, { color: currentColors.primary }, typography.labelSmall]}>
                    {template.goal}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: getDifficultyColor(template.difficulty) + '1F' },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: getDifficultyColor(template.difficulty) },
                      typography.labelSmall,
                    ]}
                  >
                    {template.difficulty}
                  </Text>
                </View>
              </View>
            </View>

            <Text
              style={[styles.templateDescription, { color: currentColors.textSecondary }, typography.bodyMedium]}
              numberOfLines={2}
            >
              {template.description}
            </Text>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={16} color={currentColors.primary} />
                <Text style={[styles.metaText, { color: currentColors.textMuted }, typography.labelMedium]}>
                  {template.frequency}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="fitness-outline" size={16} color={currentColors.primary} />
                <Text style={[styles.metaText, { color: currentColors.textMuted }, typography.labelMedium]}>
                  {(template.days || []).length} days
                </Text>
              </View>
            </View>

            <View style={styles.dayPreview}>
              {visibleDays.map((day, index) => (
                <View key={`${template.id || "template"}-${index}`} style={[styles.dayChip, { backgroundColor: currentColors.surface }]}
                >
                  <Text style={[styles.dayChipText, { color: currentColors.textSecondary }, typography.labelSmall]}>
                    {day}
                  </Text>
                </View>
              ))}
              {extraDays > 0 && (
                <View style={[styles.dayChip, { backgroundColor: currentColors.surface }]}>
                  <Text style={[styles.dayChipText, { color: currentColors.textSecondary }, typography.labelSmall]}>
                    +{extraDays}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.viewDetailsRow}>
              <Text style={[styles.viewDetailsText, { color: currentColors.primary }, typography.labelLarge]}>
                View details
              </Text>
              <Ionicons name="arrow-forward" size={16} color={currentColors.primary} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={[styles.modalOverlay, { backgroundColor: currentColors.overlay }]}>
        <Animated.View
          style={[
            styles.modalContent,
            { backgroundColor: currentColors.background },
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <LinearGradient
            colors={getSafeGradient(currentColors?.gradients?.primary)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.hero}
          >
            <View style={styles.heroText}>
              <Text style={[styles.heroTitle, typography.headlineMedium]}>Workout Templates</Text>
              <Text style={[styles.heroSubtitle, typography.bodyMedium]}>
                Pick a proven plan and import it in seconds.
              </Text>
              <View style={styles.heroMeta}>
                <View style={styles.heroMetaItem}>
                  <Ionicons name="grid" size={16} color="#fff" />
                  <Text style={[styles.heroMetaText, typography.labelMedium]}>
                    {filteredTemplates.length} templates
                  </Text>
                </View>
                <View style={styles.heroMetaItem}>
                  <Ionicons name="sparkles" size={16} color="#fff" />
                  <Text style={[styles.heroMetaText, typography.labelMedium]}>
                    {selectedFilter}
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.heroClose}>
              <Ionicons name="close" size={26} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>

          <View style={styles.filterSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterContent}
            >
              {filters.map((filter) => {
                const isSelected = filter === selectedFilter;
                return (
                  <TouchableOpacity
                    key={filter}
                    onPress={() => handleFilterPress(filter)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isSelected
                            ? currentColors.primary
                            : currentColors.surface,
                          borderColor: isSelected
                            ? currentColors.primary
                            : currentColors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          { color: isSelected ? '#fff' : currentColors.textSecondary },
                          typography.labelLarge,
                        ]}
                      >
                        {filter}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            style={styles.templatesContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.templatesContent}
          >
            {(Array.isArray(filteredTemplates) ? filteredTemplates : []).map(renderTemplateCard)}

            {filteredTemplates.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="search" size={60} color={currentColors.textMuted} />
                <Text style={[styles.emptyText, { color: currentColors.textMuted }, typography.bodyLarge]}>
                  No templates match this filter.
                </Text>
              </View>
            )}
          </ScrollView>
        </Animated.View>

        <Modal
          visible={showPreview && visible}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPreview(false)}
        >
          <View style={[styles.previewOverlay, { backgroundColor: currentColors.overlay }]}>
            <View style={[styles.previewContent, { backgroundColor: currentColors.card, borderColor: currentColors.border }]}
            >
              {previewTemplate && (
                <>
                  <View style={styles.previewHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.previewTitle, { color: currentColors.text }, typography.headlineSmall]}>
                        {previewTemplate.name}
                      </Text>
                      <Text style={[styles.previewSubtitle, { color: currentColors.textSecondary }, typography.labelMedium]}>
                        {previewTemplate.goal} plan · {previewTemplate.difficulty}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setShowPreview(false);
                      }}
                      style={styles.closeButton}
                    >
                      <Ionicons name="close" size={24} color={currentColors.text} />
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.previewDescription, { color: currentColors.textSecondary }, typography.bodyMedium]}>
                    {previewTemplate.description}
                  </Text>

                  <View style={styles.previewMeta}>
                    <View style={styles.previewMetaItem}>
                      <Ionicons name="calendar" size={18} color={currentColors.primary} />
                      <Text style={[styles.previewMetaText, { color: currentColors.text }, typography.labelLarge]}>
                        {previewTemplate.frequency}
                      </Text>
                    </View>
                  </View>

                  <ScrollView style={styles.daysPreview} showsVerticalScrollIndicator={false}>
                    {(previewTemplate.days || []).map((day, dayIndex) => (
                      <View
                        key={dayIndex}
                        style={[styles.dayCard, { backgroundColor: currentColors.surface }]}
                      >
                        <Text style={[styles.dayName, { color: currentColors.text }, typography.titleMedium]}>
                          {day.dayName}
                        </Text>
                        {(day.exercises || []).map((exercise, exIndex) => (
                          <View key={exIndex} style={styles.exerciseRow}>
                            <View
                              style={[styles.exerciseDot, { backgroundColor: currentColors.primary }]}
                            />
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[styles.exerciseName, { color: currentColors.text }, typography.bodyMedium]}
                              >
                                {exercise.name}
                              </Text>
                              {exercise.notes && (
                                <Text
                                  style={[styles.exerciseNotes, { color: currentColors.textMuted }, typography.labelSmall]}
                                >
                                  {exercise.notes}
                                </Text>
                              )}
                            </View>
                            <Text
                              style={[styles.exerciseSets, { color: currentColors.textSecondary }, typography.labelLarge]}
                            >
                              {exercise.sets} x {exercise.reps}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                  </ScrollView>

                  <TouchableOpacity onPress={handleUseTemplate} activeOpacity={0.85}>
                    <LinearGradient
                      colors={currentColors.gradients.primary}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.useButton}
                    >
                      <Ionicons name="add-circle" size={22} color="#fff" />
                      <Text style={[styles.useButtonText, typography.labelLarge]}>
                        Use this template
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: SCREEN_HEIGHT * 0.92,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroText: {
    flex: 1,
    paddingRight: 12,
  },
  heroTitle: {
    color: '#fff',
  },
  heroSubtitle: {
    color: '#fff',
    opacity: 0.9,
    marginTop: 6,
  },
  heroMeta: {
    flexDirection: 'row',
    marginTop: 12,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  heroMetaText: {
    color: '#fff',
    marginLeft: 6,
  },
  heroClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterSection: {
    paddingVertical: 12,
  },
  filterContent: {
    paddingHorizontal: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
  },
  filterText: {
    fontWeight: '600',
  },
  templatesContainer: {
    flex: 1,
  },
  templatesContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  templateCard: {
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardAccent: {
    height: 6,
    width: '100%',
  },
  cardBody: {
    padding: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  templateName: {
    flex: 1,
    marginRight: 8,
  },
  badgeRow: {
    alignItems: 'flex-end',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 6,
  },
  badgeText: {
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  templateDescription: {
    marginBottom: 12,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 6,
  },
  metaText: {
    marginLeft: 6,
  },
  dayPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  dayChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  dayChipText: {
    fontWeight: '600',
  },
  viewDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewDetailsText: {
    fontWeight: '600',
    marginRight: 6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
  },
  previewOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  previewContent: {
    maxHeight: SCREEN_HEIGHT * 0.85,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  previewTitle: {
    marginBottom: 4,
  },
  previewSubtitle: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewDescription: {
    marginBottom: 16,
    lineHeight: 22,
  },
  previewMeta: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  previewMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  previewMetaText: {
    fontWeight: '600',
    marginLeft: 6,
  },
  daysPreview: {
    flex: 1,
    marginBottom: 16,
  },
  dayCard: {
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },
  dayName: {
    marginBottom: 10,
    fontWeight: '600',
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  exerciseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: 10,
  },
  exerciseName: {
    fontWeight: '600',
    marginBottom: 2,
  },
  exerciseNotes: {
    opacity: 0.8,
    fontStyle: 'italic',
  },
  exerciseSets: {
    fontWeight: '600',
    marginLeft: 8,
  },
  useButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  useButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
});

export default TemplateBrowser;
